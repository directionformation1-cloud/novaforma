export const PIPELINE_STAGES = ['Nouveau', 'Qualification', 'Dossier', 'Proposition', 'Inscription', 'Perdu']
export const ADMISSION_STEPS = ['Premier contact', 'Analyse des besoins', 'Positionnement', 'Programme transmis', 'Devis', 'Financement', 'Convention', 'Inscription', 'Convocation', 'Formation', 'Bilan']
export const PROGRAM_REQUIREMENTS = [
  ['objectives', 'Objectifs'], ['prerequisites', 'Prérequis'], ['target_audience', 'Public visé'],
  ['duration', 'Durée'], ['access_conditions', 'Accès'], ['access_delay', 'Délais'],
  ['price_label', 'Tarif'], ['teaching_methods', 'Méthodes'], ['evaluation_methods', 'Évaluation'],
  ['accessibility', 'Accessibilité'], ['contact_info', 'Contacts'],
]

export const FUNDER_REQUIRED_DOCS = {
  CPF: ['Dossier EDOF validé', 'Programme de formation', 'Devis accepté', 'Convention / CGV', 'Feuilles d’émargement signées', 'Certificat de réalisation', 'Attestation sur l’honneur'],
  OPCO: ['Demande de prise en charge', 'Convention de formation', 'Programme détaillé', 'Devis signé', 'Accord de prise en charge OPCO', 'Feuilles d’émargement signées', 'Certificat de réalisation', 'Facture acquittée'],
  'France Travail': ['Devis AIF / KAIROS', 'Programme de formation', 'Validation conseiller', 'Convention de formation', 'Feuilles d’émargement signées', 'Attestation d’assiduité', 'Certificat de réalisation'],
  Apprentissage: ['Contrat d’apprentissage CERFA', 'Convention de formation CFA', 'Fiche de poste & tuteur', 'Accord OPCO', 'Calendrier d’alternance', 'Feuilles d’émargement signées', 'Bilan annuel'],
  'Fonds publics': ['Convention de marché / subvention', 'Devis détaillé', 'Programme de formation', 'Justificatifs de présence', 'Certificat de réalisation', 'Bilan qualitatif'],
  Direct: ['Devis signé', 'Convention ou contrat de formation', 'Programme de formation', 'Feuilles d’émargement signées', 'Certificat de réalisation', 'Facture'],
}

export const QUALIOPI_INDICATORS = [
  [1, 'Critère 1 · Information détaillée et vérifiable sur les prestations'],
  [2, 'Critère 1 · Indicateurs de résultats publiés'],
  [3, 'Critère 1 · Taux d’obtention des certifications (RNCP/RS)'],
  [4, 'Critère 2 · Analyse du besoin du bénéficiaire'],
  [5, 'Critère 2 · Objectifs opérationnels et évaluables'],
  [6, 'Critère 2 · Contenus et modalités adaptés aux objectifs'],
  [7, 'Critère 2 · Adéquation contenus / exigences certification'],
  [8, 'Critère 2 · Positionnement et évaluation des acquis à l’entrée'],
  [9, 'Critère 3 · Information sur les conditions de déroulement'],
  [10, 'Critère 3 · Adaptation du rythme, suivi et accompagnement'],
  [11, 'Critère 3 · Évaluation de l’atteinte des objectifs'],
  [12, 'Critère 3 · Mesures d’engagement et prévention des ruptures'],
  [13, 'Critère 3 · Coordination des séquences alternance (CFA)'],
  [14, 'Critère 3 · Accompagnement socio-professionnel et éducatif (CFA)'],
  [15, 'Critère 3 · Information des apprentis sur droits et devoirs (CFA)'],
  [16, 'Critère 3 · Conditions de présentation aux épreuves (CFA)'],
  [17, 'Critère 4 · Moyens humains et techniques adaptés'],
  [18, 'Critère 4 · Coordination des intervenants internes et externes'],
  [19, 'Critère 4 · Ressources pédagogiques mises à disposition'],
  [20, 'Critère 4 · Référent pédagogique, handicap et conseil de perfectionnement (CFA)'],
  [21, 'Critère 5 · Compétences des acteurs mobilisés'],
  [22, 'Critère 5 · Développement des compétences des salariés'],
  [23, 'Critère 6 · Veille légale et réglementaire'],
  [24, 'Critère 6 · Veille sur l’évolution des compétences et métiers'],
  [25, 'Critère 6 · Veille pédagogique et technologique'],
  [26, 'Critère 6 · Mobilisation des expertises pour l’accueil PSH'],
  [27, 'Critère 6 · Conformité des sous-traitants aux exigences qualité'],
  [28, 'Critère 6 · Partenariats socio-économiques (CFA)'],
  [29, 'Critère 6 · Actions favorisant l’insertion professionnelle (CFA)'],
  [30, 'Critère 7 · Recueil des appréciations des parties prenantes'],
  [31, 'Critère 7 · Traitement des difficultés et réclamations'],
  [32, 'Critère 7 · Mesures d’amélioration continue'],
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

export function detectCsvDelimiter(text) {
  const firstLine = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/)[0] || ''
  const semicolons = (firstLine.match(/;/g) || []).length
  const commas = (firstLine.match(/,/g) || []).length
  const tabs = (firstLine.match(/\t/g) || []).length
  if (tabs > semicolons && tabs > commas) return '\t'
  return semicolons >= commas ? ';' : ','
}

export function parseCsv(text, delimiter = detectCsvDelimiter(text)) {
  const source = String(text || '').replace(/^\uFEFF/, '')
  const rows = []
  let row = [], cell = '', inQuotes = false
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]
    const next = source[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') { cell += '"'; i += 1 }
      else if (ch === '"') inQuotes = false
      else cell += ch
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1
      row.push(cell.trim())
      if (row.some(value => value !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  row.push(cell.trim())
  if (row.some(value => value !== '')) rows.push(row)
  if (!rows.length) return { headers: [], rows: [], delimiter }
  const [headers, ...dataRows] = rows
  return {
    headers: headers.map((header, index) => header || `col_${index + 1}`),
    rows: dataRows,
    delimiter,
  }
}

export function mapCsvRows({ headers, rows }, mapping, { requiredKeys = [], dedupKey = null, existingValues = [] } = {}) {
  const headerIndex = Object.fromEntries(headers.map((header, index) => [header, index]))
  const seen = new Set(existingValues.map(value => String(value || '').trim().toLowerCase()).filter(Boolean))
  const valid = [], skipped = [], errors = []

  rows.forEach((rawRow, rowIndex) => {
    const record = {}
    for (const [targetKey, sourceHeader] of Object.entries(mapping)) {
      if (!sourceHeader) continue
      const idx = headerIndex[sourceHeader]
      const value = idx !== undefined ? String(rawRow[idx] ?? '').trim() : ''
      record[targetKey] = value.replace(/^'(?=[=+@\-\t\r])/, '')
    }
    const missing = requiredKeys.filter(key => !String(record[key] || '').trim())
    if (missing.length) {
      errors.push({ line: rowIndex + 2, reason: `Champ(s) requis manquant(s) : ${missing.join(', ')}` })
      return
    }
    if (dedupKey) {
      const normalized = String(record[dedupKey] || '').trim().toLowerCase()
      if (normalized && seen.has(normalized)) {
        skipped.push({ line: rowIndex + 2, value: record[dedupKey], reason: 'Doublon détecté' })
        return
      }
      if (normalized) seen.add(normalized)
    }
    valid.push(record)
  })
  return { valid, skipped, errors }
}

const fecDate = value => String(value || '').slice(0, 10).replaceAll('-', '') || '00000000'
const fecAmount = value => Number(value || 0).toFixed(2).replace('.', ',')

export function buildFecRows(invoices = [], payments = []) {
  const entries = []
  invoices
    .filter(invoice => invoice.issued_at && invoice.status !== 'Annulée' && ['Facture', 'Avoir'].includes(invoice.type))
    .forEach(invoice => {
      const sign = invoice.type === 'Avoir' ? -1 : 1
      const totalCents = Math.round(Number(invoice.amount || 0) * 100)
      const taxRate = Number(invoice.tax_rate || 0)
      const htCents = taxRate > 0 ? Math.round(totalCents / (1 + taxRate / 100)) : totalCents
      const tvaCents = totalCents - htCents
      const dateStr = fecDate(invoice.issued_at)
      const base = {
        JournalCode: 'VE', JournalLib: 'Ventes', EcritureNum: invoice.reference,
        EcritureDate: dateStr, PieceRef: invoice.reference, PieceDate: dateStr,
        EcritureLib: `${invoice.type} ${invoice.customer}`, ValidDate: dateStr,
      }
      entries.push({ ...base, CompteNum: '411000', CompteLib: 'Clients', CompAuxNum: '', CompAuxLib: invoice.customer, Debit: sign > 0 ? fecAmount(totalCents / 100) : '0,00', Credit: sign < 0 ? fecAmount(totalCents / 100) : '0,00' })
      entries.push({ ...base, CompteNum: '706000', CompteLib: 'Prestations de formation', CompAuxNum: '', CompAuxLib: '', Debit: sign < 0 ? fecAmount(htCents / 100) : '0,00', Credit: sign > 0 ? fecAmount(htCents / 100) : '0,00' })
      if (tvaCents > 0) {
        entries.push({ ...base, CompteNum: '445710', CompteLib: 'TVA collectée', CompAuxNum: '', CompAuxLib: '', Debit: sign < 0 ? fecAmount(tvaCents / 100) : '0,00', Credit: sign > 0 ? fecAmount(tvaCents / 100) : '0,00' })
      }
    })
  payments.forEach(payment => {
    const invoice = invoices.find(item => item.id === payment.invoice_id)
    const dateStr = fecDate(payment.paid_at || payment.created_at)
    const amount = fecAmount(payment.amount)
    const ref = payment.reference || `REG-${String(payment.id || '').slice(0, 8)}`
    const base = {
      JournalCode: 'BQ', JournalLib: 'Banque', EcritureNum: ref,
      EcritureDate: dateStr, PieceRef: invoice?.reference || ref, PieceDate: dateStr,
      EcritureLib: `Règlement ${invoice?.reference || ''} (${payment.method || 'Virement'})`.trim(), ValidDate: dateStr,
    }
    entries.push({ ...base, CompteNum: '512000', CompteLib: 'Banque', CompAuxNum: '', CompAuxLib: '', Debit: amount, Credit: '0,00' })
    entries.push({ ...base, CompteNum: '411000', CompteLib: 'Clients', CompAuxNum: '', CompAuxLib: invoice?.customer || '', Debit: '0,00', Credit: amount })
  })
  return entries
}

export function computeDashboardMetrics({
  invoices = [], payments = [], opportunities = [], enrollments = [], attendance = [],
  sessions = [], trainers = [], satisfactionResponses = [], students = [],
} = {}, year = String(new Date().getFullYear()), todayIso = localDay()) {
  const paidByInvoice = payments.reduce((acc, payment) => {
    acc[payment.invoice_id] = (acc[payment.invoice_id] || 0) + Number(payment.amount || 0)
    return acc
  }, {})
  const issuedYear = invoices.filter(i => i.issued_at?.startsWith(year) && i.status !== 'Annulée')
  const revenueEmitted = issuedYear.reduce((sum, i) => sum + (i.type === 'Avoir' ? -1 : 1) * Number(i.amount || 0), 0)
  const revenueCollected = payments.filter(p => (p.paid_at || p.created_at || '').startsWith(year)).reduce((sum, p) => sum + Number(p.amount || 0), 0)

  const aging = { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90plus: 0 }
  const todayMs = new Date(`${todayIso}T12:00:00`).getTime()
  invoices
    .filter(i => i.type === 'Facture' && i.issued_at && !['Payée', 'Annulée'].includes(i.status))
    .forEach(i => {
      const remaining = Math.max(0, Number(i.amount || 0) - (paidByInvoice[i.id] || 0))
      if (remaining <= 0) return
      if (!i.due || i.due >= todayIso) aging.current += remaining
      else {
        const daysLate = Math.floor((todayMs - new Date(`${String(i.due).slice(0, 10)}T12:00:00`).getTime()) / 86400000)
        if (daysLate <= 30) aging.d1_30 += remaining
        else if (daysLate <= 60) aging.d31_60 += remaining
        else if (daysLate <= 90) aging.d61_90 += remaining
        else aging.d90plus += remaining
      }
    })
  const overdueTotal = aging.d1_30 + aging.d31_60 + aging.d61_90 + aging.d90plus

  const trainerRates = Object.fromEntries(trainers.map(t => [t.id, Number(t.hourly_rate || 0)]))
  const trainerCost = sessions
    .filter(s => (s.start || '').startsWith(year) && s.status !== 'Annulée')
    .reduce((sum, s) => sum + Number(s.total_hours || 0) * (trainerRates[s.trainer_id] || 0), 0)
  const estimatedMargin = revenueEmitted - trainerCost
  const marginRate = revenueEmitted > 0 ? Math.round((estimatedMargin / revenueEmitted) * 100) : 0

  const activeOpps = opportunities.filter(o => !['Perdu', 'Inscription'].includes(o.stage))
  const pipelineWeighted = activeOpps.reduce((sum, o) => sum + Number(o.value || 0) * Number(o.probability || 20) / 100, 0)
  const wonOpps = opportunities.filter(o => o.stage === 'Inscription').length
  const closedOpps = opportunities.filter(o => ['Inscription', 'Perdu'].includes(o.stage)).length
  const conversionRate = closedOpps > 0 ? Math.round((wonOpps / closedOpps) * 100) : 0

  const totalEnrollments = enrollments.length
  const completedEnrollments = enrollments.filter(e => e.status === 'Terminé' || Number(e.progress || 0) >= 100).length
  const droppedEnrollments = enrollments.filter(e => ['Abandon', 'Annulé'].includes(e.status)).length
  const successRate = totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0
  const dropoutRate = totalEnrollments > 0 ? Math.round((droppedEnrollments / totalEnrollments) * 100) : 0

  const presentCount = attendance.filter(a => ['Présent', 'Retard'].includes(a.status)).length
  const attendanceRate = attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 0
  const satisfactionAvg = satisfactionResponses.length > 0
    ? Number((satisfactionResponses.reduce((sum, r) => sum + Number(r.score || 0), 0) / satisfactionResponses.length).toFixed(1))
    : 0

  return {
    year,
    revenueEmitted,
    revenueCollected,
    trainerCost,
    estimatedMargin,
    marginRate,
    overdueTotal,
    aging,
    pipelineWeighted,
    activeOppsCount: activeOpps.length,
    conversionRate,
    totalStudents: students.filter(s => !s.archived_at).length,
    totalEnrollments,
    completedEnrollments,
    droppedEnrollments,
    successRate,
    dropoutRate,
    attendanceRate,
    satisfactionAvg,
    satisfactionCount: satisfactionResponses.length,
  }
}

export function findDuplicates(records = [], key = 'email') {
  const groups = new Map()
  records.forEach(record => {
    const raw = String(record?.[key] || '').trim().toLowerCase()
    if (!raw) return
    const list = groups.get(raw) || []
    list.push(record)
    groups.set(raw, list)
  })
  return [...groups.entries()]
    .filter(([, items]) => items.length > 1)
    .map(([value, items]) => ({ value, items }))
}
