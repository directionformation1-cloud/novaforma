export const PIPELINE_STAGES = ['Nouveau', 'Qualification', 'Dossier', 'Proposition', 'Inscription', 'Perdu']
export const ADMISSION_STEPS = ['Premier contact', 'Analyse des besoins', 'Positionnement', 'Programme transmis', 'Devis', 'Financement', 'Convention', 'Inscription', 'Convocation', 'Formation', 'Bilan']
export const PROGRAM_REQUIREMENTS = [
  ['objectives', 'Objectifs'], ['prerequisites', 'Prérequis'], ['target_audience', 'Public visé'],
  ['duration', 'Durée'], ['access_conditions', 'Accès'], ['access_delay', 'Délais'],
  ['price_label', 'Tarif'], ['teaching_methods', 'Méthodes'], ['evaluation_methods', 'Évaluation'],
  ['accessibility', 'Accessibilité'], ['contact_info', 'Contacts'],
]
export const money = value => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value || 0))
export const localDay = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const programCompletion = program => {
  const missing = PROGRAM_REQUIREMENTS.filter(([key]) => key === 'duration' ? !(Number(program[key]) > 0) : !String(program[key] ?? '').trim())
  return { missing, percent: Math.round(100 * (1 - missing.length / PROGRAM_REQUIREMENTS.length)) }
}
export function invoiceTotals(lines, taxRate = 0) {
  if (!Array.isArray(lines) || !lines.length) throw new Error('Ajoutez au moins une ligne.')
  const cents = lines.reduce((sum, line) => {
    const quantity = Number(line.quantity), price = Number(line.unit_price)
    if (!String(line.description || '').trim() || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) throw new Error('Vérifiez la désignation, la quantité et le prix des lignes.')
    return sum + Math.round(quantity * price * 100)
  }, 0)
  if (!Number.isFinite(Number(taxRate)) || taxRate < 0 || taxRate > 100) throw new Error('Taux de TVA invalide.')
  const tax = Math.round(cents * Number(taxRate) / 100)
  return { subtotal: cents / 100, tax: tax / 100, total: (cents + tax) / 100 }
}
export function businessSlots(start, end, excludedDates = []) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start || '') || !/^\d{4}-\d{2}-\d{2}$/.test(end || '') || start > end) throw new Error('Période invalide.')
  const from = new Date(`${start}T12:00:00`), to = new Date(`${end}T12:00:00`)
  if (Number.isNaN(+from) || Number.isNaN(+to) || localDay(from) !== start || localDay(to) !== end || (to - from) / 86400000 > 730) throw new Error('Choisissez une période valide de deux ans maximum.')
  const excluded = new Set(excludedDates), slots = []
  for (const day = new Date(from); day <= to; day.setDate(day.getDate() + 1)) {
    const date = localDay(day)
    if ([0, 6].includes(day.getDay()) || excluded.has(date)) continue
    for (const [period, startTime, endTime] of [['Matin', '09:00', '12:30'], ['Après-midi', '13:30', '17:00']]) {
      slots.push({ date, period, start_time: startTime, end_time: endTime })
    }
  }
  return slots
}
export function exportFile(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a'); link.href = url; link.download = name; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const csvCell = value => {
  let text = String(value ?? '')
  if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}
export function exportCsv(name, columns, rows) {
  exportFile(name, '\uFEFF' + [columns.map(c => c[1]), ...rows.map(row => columns.map(c => row[c[0]]))].map(row => row.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8')
}
export const safeHttpUrl = value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null } catch { return null }
}
