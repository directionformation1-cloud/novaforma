import test from 'node:test'
import assert from 'node:assert/strict'
import {
  businessSlots, invoiceTotals, programCompletion, PROGRAM_REQUIREMENTS, csvCell, safeHttpUrl,
  parseCsv, mapCsvRows, buildFecRows, computeDashboardMetrics, findDuplicates,
  QUALIOPI_INDICATORS, FUNDER_REQUIRED_DOCS,
} from '../src/business.js'

test('planning: weekend and an explicitly excluded day produce no sessions', () => {
  const slots = businessSlots('2026-11-13', '2026-11-17', ['2026-11-16'])
  assert.deepEqual(slots.map(s => `${s.date} ${s.period}`), ['2026-11-13 Matin', '2026-11-13 Après-midi', '2026-11-17 Matin', '2026-11-17 Après-midi'])
  assert.equal(slots[0].start_time, '09:00')
  assert.equal(slots[1].end_time, '17:00')
})

test('planning: rejects invalid dates, reversed ranges and accidental huge exports', () => {
  for (const dates of [['2026-02-30', '2026-03-02'], ['2026-12-02', '2026-12-01'], ['', '2026-12-01'], ['2026-01-01', '2030-01-01']]) assert.throws(() => businessSlots(...dates))
})

test('finance: amounts round at line level before VAT', () => {
  assert.deepEqual(invoiceTotals([{ description: 'Formation', quantity: 3, unit_price: 19.99 }, { description: 'Support', quantity: 1, unit_price: 0.1 }], 20), { subtotal: 60.07, tax: 12.01, total: 72.08 })
  assert.deepEqual(invoiceTotals([{ description: 'Session', quantity: 1, unit_price: 0 }], 0), { subtotal: 0, tax: 0, total: 0 })
})

test('finance: invalid invoice lines cannot be saved', () => {
  for (const lines of [[], [{ description: '', quantity: 1, unit_price: 10 }], [{ description: 'Test', quantity: -1, unit_price: 10 }], [{ description: 'Test', quantity: 1, unit_price: Infinity }]]) assert.throws(() => invoiceTotals(lines))
  assert.throws(() => invoiceTotals([{ description: 'Test', quantity: 1, unit_price: 10 }], 101))
})

test('program completeness requires real text and a positive duration', () => {
  const program = Object.fromEntries(PROGRAM_REQUIREMENTS.map(([key]) => [key, key === 'duration' ? 7 : 'Renseigné']))
  assert.equal(programCompletion(program).percent, 100)
  program.accessibility = '  '
  assert.deepEqual(programCompletion(program).missing.map(([key]) => key), ['accessibility'])
  program.duration = 0
  assert.equal(programCompletion(program).missing.length, 2)
})

test('exports and resource links reject spreadsheet formulas and script URLs', () => {
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"')
  assert.equal(csvCell('Nom;prénom'), '"Nom;prénom"')
  assert.equal(safeHttpUrl('javascript:alert(1)'), null)
  assert.equal(safeHttpUrl('https://example.org/resource'), 'https://example.org/resource')
})

test('csv import detects delimiter, validates required keys, deduplicates and strips formula guard', () => {
  const parsed = parseCsv("Nom;Email\nAlice;alice@example.fr\nAlice Dup;ALICE@example.fr\n;missing@example.fr\n'=Bob;bob@example.fr")
  assert.equal(parsed.delimiter, ';')
  const mapped = mapCsvRows(parsed, { name: 'Nom', email: 'Email' }, {
    requiredKeys: ['name'],
    dedupKey: 'email',
    existingValues: [],
  })
  assert.equal(mapped.valid.length, 2)
  assert.equal(mapped.valid[1].name, '=Bob')
  assert.equal(mapped.skipped.length, 1)
  assert.equal(mapped.errors.length, 1)
})

test('FEC accounting export produces balanced debit and credit entries', () => {
  const invoices = [{ id: 'i1', reference: 'FA-2026-0001', customer: 'Client A', type: 'Facture', status: 'Payée', amount: 1200, tax_rate: 20, issued_at: '2026-05-10T10:00:00Z' }]
  const payments = [{ id: 'p1', invoice_id: 'i1', amount: 1200, method: 'Virement', reference: 'VIR-1', paid_at: '2026-05-15T10:00:00Z' }]
  const rows = buildFecRows(invoices, payments)
  const toNum = v => Number(String(v).replace(',', '.'))
  const totalDebit = rows.reduce((s, r) => s + toNum(r.Debit), 0)
  const totalCredit = rows.reduce((s, r) => s + toNum(r.Credit), 0)
  assert.equal(rows.length, 5)
  assert.equal(totalDebit.toFixed(2), '2400.00')
  assert.equal(totalCredit.toFixed(2), '2400.00')
})

test('dashboard metrics compute aging buckets, estimated margin and conversion', () => {
  const metrics = computeDashboardMetrics({
    invoices: [
      { id: '1', type: 'Facture', status: 'Émise', amount: 1000, issued_at: '2026-01-10', due: '2026-11-20' },
      { id: '2', type: 'Facture', status: 'Émise', amount: 500, issued_at: '2026-01-10', due: '2026-08-01' },
    ],
    payments: [{ invoice_id: '1', amount: 200, paid_at: '2026-02-01' }],
    opportunities: [
      { stage: 'Inscription', value: 1000, probability: 100 },
      { stage: 'Perdu', value: 500, probability: 0 },
      { stage: 'Proposition', value: 2000, probability: 50 },
    ],
    sessions: [{ start: '2026-03-01', total_hours: 10, trainer_id: 't1', status: 'Terminée' }],
    trainers: [{ id: 't1', hourly_rate: 50 }],
    enrollments: [{ status: 'Terminé', progress: 100 }, { status: 'En cours', progress: 40 }],
    attendance: [{ status: 'Présent' }, { status: 'Absent' }],
    satisfactionResponses: [{ score: 8 }, { score: 10 }],
    students: [{ id: 's1' }],
  }, '2026', '2026-12-01')
  assert.equal(metrics.revenueEmitted, 1500)
  assert.equal(metrics.revenueCollected, 200)
  assert.equal(metrics.trainerCost, 500)
  assert.equal(metrics.estimatedMargin, 1000)
  assert.equal(metrics.aging.d1_30, 800)
  assert.equal(metrics.aging.d90plus, 500)
  assert.equal(metrics.pipelineWeighted, 1000)
  assert.equal(metrics.conversionRate, 50)
  assert.equal(metrics.successRate, 50)
  assert.equal(metrics.attendanceRate, 50)
  assert.equal(metrics.satisfactionAvg, 9)
})

test('duplicates finder, Qualiopi 32 indicators and funder templates are ready', () => {
  const dupes = findDuplicates([{ email: 'a@b.fr' }, { email: 'A@B.fr' }, { email: 'c@d.fr' }], 'email')
  assert.equal(dupes.length, 1)
  assert.equal(QUALIOPI_INDICATORS.length, 32)
  assert.ok(FUNDER_REQUIRED_DOCS.CPF.length > 0 && FUNDER_REQUIRED_DOCS.OPCO.length > 0)
})
