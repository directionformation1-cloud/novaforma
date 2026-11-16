import test from 'node:test'
import assert from 'node:assert/strict'
import { businessSlots, invoiceTotals, programCompletion, PROGRAM_REQUIREMENTS, csvCell, safeHttpUrl } from '../src/business.js'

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
