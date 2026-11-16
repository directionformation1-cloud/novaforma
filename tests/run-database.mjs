// Runs the migrations and RLS/business checks using installed PostgreSQL, without TCP.
// Usage: node tests/run-database.mjs <existing-empty-test-cluster> [postgres.exe]
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const [cluster, binary = 'C:/Program Files/PostgreSQL/18/bin/postgres.exe'] = process.argv.slice(2)
if (!cluster || !path.basename(cluster).startsWith('novaforma-db-') || !fs.existsSync(path.join(cluster, 'PG_VERSION'))) throw new Error('An initialized disposable novaforma-db-* test cluster is required.')

function statements(source) {
  source = source.replace(/^\s*--[^\n]*$/gm, '')
  const result = []
  let start = 0, quote = null, dollar = null
  for (let i = 0; i < source.length; i++) {
    if (dollar) { if (source.startsWith(dollar, i)) { i += dollar.length - 1; dollar = null } continue }
    if (quote) { if (source[i] === quote) { if (source[i + 1] === quote) i++; else quote = null } continue }
    if (source[i] === "'" || source[i] === '"') { quote = source[i]; continue }
    const match = source.slice(i).match(/^\$(?:[a-zA-Z_][a-zA-Z_0-9]*)?\$/)
    if (match) { dollar = match[0]; i += dollar.length - 1; continue }
    if (source[i] === ';') { result.push(source.slice(start, i + 1).replace(/\r?\n/g, ' ')); start = i + 1 }
  }
  if (source.slice(start).trim()) result.push(source.slice(start).replace(/\r?\n/g, ' '))
  return result.filter(s => s.trim())
}

let checks = fs.readFileSync('tests/database.sql', 'utf8').replace(/^\\set[^\n]*\n/gm, '')
checks = checks.replace(/select organization_id as org([12]) from ([^\n]+) \\gset/g, (_, n, tail) => `select set_config('test.org${n}',organization_id::text,false) from ${tail};`)
checks = checks.replace(/^select set_config\('test.org1', :'org1'[^\n]*\n/gm, '')
checks = checks.replace(/:'org([12])'/g, (_, n) => `current_setting('test.org${n}')::uuid`)
const migrations = fs.readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()
const sql = [fs.readFileSync('tests/supabase-stubs.sql', 'utf8'), ...migrations.map(f => fs.readFileSync(`supabase/migrations/${f}`, 'utf8')), checks]
const input = sql.flatMap(statements).join('\n') + '\n'
const run = spawnSync(binary, ['--single', '-D', path.resolve(cluster), 'postgres'], { input, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, windowsHide: true })
const output = `${run.stdout || ''}\n${run.stderr || ''}`
const errors = output.split(/\r?\n/).filter(line => /ERROR:|FATAL:|PANIC:/.test(line))
if (run.error || run.status !== 0 || errors.length || !output.includes('Database business and RLS checks passed')) {
  process.stderr.write(errors.length ? errors.join('\n') + '\n' : output)
  if (run.error) process.stderr.write(run.error.message)
  process.exit(1)
}
console.log(`Applied ${migrations.length} migrations to disposable PostgreSQL. Business and RLS checks passed.`)
