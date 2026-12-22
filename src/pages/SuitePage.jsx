import { useState } from 'react'
import { Plus, Edit3, Download, X, CalendarDays, FileText, FileSpreadsheet, MessageSquarePlus, Printer, ShieldCheck, CheckSquare } from 'lucide-react'
import { useApp, useAuth } from '../context'
import { supabase } from '../supabaseClient'
import { ADMISSION_STEPS, PIPELINE_STAGES, QUALIOPI_INDICATORS, businessSlots, exportCsv, exportFile, invoiceTotals, localDay, money, programCompletion, safeHttpUrl } from '../business'
import { AnalyticsDashboard } from './AnalyticsDashboard'
import { CsvImportModal } from './CsvImportModal'
import { DocumentPrintModal } from './DocumentTemplates'
import { FundingChecklistModal, InteractionsModal } from './CrmEnhancements'
import './SuitePage.css'

const f = (key, label, type = 'text', options) => ({ key, label, type, options })
const relation = (key, label, source, required = false) => ({ key, label, type: 'relation', source, required })
const options = (key, label, values) => f(key, label, 'select', values)
const labelOf = row => row?.name || row?.title || row?.reference || row?.code || row?.id || '—'
const dateTimeLabel = value => value ? new Date(value).toLocaleString('fr-FR') : '—'
const withoutMeta = row => Object.fromEntries(Object.entries(row).filter(([key]) => !['id', 'created_at', 'updated_at', 'organization_id'].includes(key)))

export const SUITE_PAGES = ['funding', 'agenda', 'rooms', 'references', 'quality', 'quality-actions', 'satisfaction', 'messages', 'admissions', 'assessments', 'certificates', 'reports', 'settings', 'pipeline', 'programs', 'billing', 'attendance', 'alerts']

function Header({ title, subtitle, children }) {
  return <div className="workspace-page-header"><div><span className="workspace-kicker">NOVAFORMA · GESTION DE FORMATION</span><h1>{title}</h1><p>{subtitle}</p></div><div className="page-actions">{children}</div></div>
}
function Notice({ error, success }) {
  const { dataError, dataLoading } = useApp()
  return <>{(error || dataError) && <div role="alert" className="ops-notice warning">{error || dataError}</div>}{success && <div role="status" className="ops-notice">{success}</div>}{dataLoading && <div className="ops-notice" role="status">Chargement des données…</div>}</>
}
function Dialog({ title, onClose, children }) {
  return <div className="modal-overlay"><section className="workspace-modal nf-dialog" role="dialog" aria-modal="true" aria-label={title}><div className="workspace-modal-head"><h2>{title}</h2><button className="icon-button" aria-label="Fermer" onClick={onClose}><X size={18} /></button></div>{children}</section></div>
}
function Pill({ children }) { return <span className="status-pill muted">{children}</span> }

const CONFIG = {
  fundingCases: { title: 'Dossiers de financement', defaults: { reference: '', funder: 'Direct', status: 'Brouillon', requested: 0, granted: 0, personal_contribution: 0, subrogation: false }, fields: [f('reference', 'Référence'), options('funder', 'Financeur', ['Direct', 'CPF', 'OPCO', 'France Travail', 'Apprentissage', 'Fonds publics', 'Autre']), relation('contact_id', 'Bénéficiaire', 'students'), relation('company_id', 'Entreprise', 'companies'), relation('session_id', 'Session', 'sessions'), relation('opportunity_id', 'Opportunité', 'opportunities'), f('requested', 'Montant demandé (€)', 'number'), f('granted', 'Montant accordé (€)', 'number'), f('personal_contribution', 'Reste à charge (€)', 'number'), f('subrogation', 'Subrogation de paiement', 'checkbox'), options('status', 'Statut', ['Brouillon', 'Déposé', 'En instruction', 'Accordé', 'Refusé', 'Clôturé']), f('notes', 'Notes', 'textarea')] },
  rooms: { title: 'Salles & ressources', defaults: { name: '', capacity: 12, accessible: false }, fields: [f('name', 'Nom'), f('capacity', 'Capacité', 'number'), f('address', 'Adresse'), f('accessible', 'Accessible', 'checkbox'), f('equipment', 'Équipements', 'textarea')] },
  certifications: { title: 'Référentiels RNCP / RS', defaults: { code: '', title: '', status: 'À vérifier' }, fields: [f('code', 'Code RNCP / RS'), f('title', 'Intitulé'), f('certifier', 'Certificateur'), f('expires_on', 'Échéance', 'date'), f('source_url', 'Source officielle', 'url'), f('blocks', 'Blocs de compétences', 'textarea'), options('status', 'Statut', ['À vérifier', 'Actif', 'Échu', 'Habilité'])] },
  qualityItems: { title: 'Préparation de l’audit qualité', defaults: { indicator: 1, title: '', applicable: true, status: 'Non commencé' }, fields: [f('indicator', 'N° indicateur (1 à 33)', 'number'), f('title', 'Intitulé / exigence'), f('applicable', 'Applicable à l’organisme', 'checkbox'), options('status', 'Avancement', ['Non commencé', 'En cours', 'À valider', 'Validé']), f('responsible', 'Responsable'), f('due_date', 'Échéance', 'date'), relation('evidence_id', 'Preuve documentaire', 'documents'), f('notes', 'Analyse et points à présenter', 'textarea')] },
  qualityActions: { title: 'Réclamations & amélioration', defaults: { title: '', kind: 'Amélioration', status: 'Ouvert' }, fields: [f('title', 'Objet'), options('kind', 'Type', ['Réclamation', 'Aléa', 'Amélioration', 'Accessibilité', 'Veille', 'RGPD']), relation('contact_id', 'Contact concerné', 'students'), f('responsible', 'Responsable'), f('due_date', 'Échéance', 'date'), options('status', 'Statut', ['Ouvert', 'En cours', 'Résolu', 'Clôturé']), f('description', 'Constat / demande', 'textarea'), f('resolution', 'Réponse / action corrective', 'textarea')] },
  satisfactionResponses: { title: 'Satisfaction', defaults: { phase: 'À chaud', score: 0 }, fields: [relation('contact_id', 'Apprenant', 'students'), relation('session_id', 'Session', 'sessions'), options('phase', 'Questionnaire', ['À chaud', 'À froid', 'Entreprise', 'Formateur']), f('score', 'Note recueillie (0 à 10)', 'number'), f('comment', 'Commentaire', 'textarea')] },
  communicationDrafts: { title: 'Messages · brouillons', defaults: { subject: '', body: '', channel: 'E-mail', status: 'Brouillon' }, fields: [relation('contact_id', 'Destinataire', 'students'), options('channel', 'Canal prévu', ['E-mail', 'SMS']), f('subject', 'Objet'), f('body', 'Message', 'textarea')] },
  opportunities: { title: 'Pipeline commercial', defaults: { title: '', stage: 'Nouveau', value: 0, probability: 20 }, fields: [f('title', 'Intitulé'), relation('contact_id', 'Contact', 'students'), relation('program_id', 'Formation', 'programs'), f('company', 'Entreprise'), f('value', 'Montant (€)', 'number'), f('probability', 'Probabilité (%)', 'number'), options('stage', 'Étape', PIPELINE_STAGES), f('owner', 'Responsable'), f('next', 'Prochaine relance', 'date'), f('notes', 'Notes', 'textarea')] },
  calendarEvents: { title: 'Agenda du centre', defaults: { title: '', kind: 'Rendez-vous', starts_at: '', ends_at: '', cancelled: false }, fields: [f('title', 'Libellé'), options('kind', 'Type', ['Session', 'Rendez-vous', 'Disponibilité', 'Alternance']), relation('session_id', 'Session', 'sessions'), relation('trainer_id', 'Formateur', 'trainers'), relation('room_id', 'Salle', 'rooms'), f('starts_at', 'Début', 'datetime-local'), f('ends_at', 'Fin', 'datetime-local'), f('meeting_url', 'Lien de visioconférence', 'url'), f('cancelled', 'Annulé', 'checkbox'), f('notes', 'Notes', 'textarea')] },
  programs: { title: 'Catalogue & programmes', defaults: { title: '', duration: 1, format: 'Présentiel', price: 0, published: false, validation_status: 'Brouillon' }, fields: [f('title', 'Intitulé'), f('internal_code', 'Code interne'), f('category', 'Catégorie'), options('format', 'Modalité', ['Présentiel', 'Distanciel', 'Hybride']), f('duration', 'Durée (heures)', 'number'), f('price', 'Prix (€)', 'number'), f('price_label', 'Tarif affiché / conditions'), f('certification_code', 'Certification RNCP / RS'), f('description', 'Présentation', 'textarea'), f('objectives', 'Objectifs pédagogiques', 'textarea'), f('prerequisites', 'Prérequis', 'textarea'), f('target_audience', 'Public visé', 'textarea'), f('access_conditions', 'Modalités d’accès', 'textarea'), f('access_delay', 'Délais d’accès'), f('teaching_methods', 'Méthodes pédagogiques', 'textarea'), f('evaluation_methods', 'Modalités d’évaluation', 'textarea'), f('accessibility', 'Accessibilité', 'textarea'), f('contact_info', 'Contacts'), f('completion_criteria', 'Critères de réussite', 'textarea'), options('validation_status', 'Validation pédagogique', ['Brouillon', 'À valider', 'Validé']), f('published', 'Publier dans le catalogue interne', 'checkbox')] },
  modules: { title: 'Modules', defaults: { title: '', position: 1 }, fields: [relation('program_id', 'Formation', 'programs', true), f('title', 'Titre'), f('description', 'Description', 'textarea'), f('position', 'Ordre', 'number')] },
  lessons: { title: 'Séquences & ressources', defaults: { title: '', position: 1, resource_type: 'Texte', duration_minutes: 0, published: false }, fields: [relation('module_id', 'Module', 'modules', true), f('title', 'Titre'), f('position', 'Ordre', 'number'), options('resource_type', 'Ressource', ['Texte', 'PDF', 'Vidéo', 'Lien']), f('resource_url', 'URL de ressource', 'url'), f('content', 'Contenu', 'textarea'), f('duration_minutes', 'Durée (minutes)', 'number'), f('published', 'Publiée', 'checkbox')] },
  assessments: { title: 'Évaluations & QCM', defaults: { title: '', phase: 'Formative', assessment_type: 'Quiz', passing_score: 50, max_score: 100, max_attempts: 3, time_limit: 0, questions: [], published: false }, fields: [relation('program_id', 'Formation', 'programs', true), relation('module_id', 'Module', 'modules'), f('title', 'Titre'), options('phase', 'Moment', ['Positionnement', 'Formative', 'Finale']), options('assessment_type', 'Type', ['Quiz', 'Devoir', 'Examen']), f('instructions', 'Consignes', 'textarea'), f('passing_score', 'Seuil de réussite (%)', 'number'), f('max_score', 'Note maximale', 'number'), f('time_limit', 'Durée limite (minutes, 0 = libre)', 'number'), f('max_attempts', 'Tentatives', 'number'), f('published', 'Publiée', 'checkbox'), f('questions', 'Questions', 'questions')] },
  submissions: { title: 'Notes & corrections', defaults: { status: 'À faire', feedback: '' }, fields: [relation('assessment_id', 'Évaluation', 'assessments', true), relation('enrollment_id', 'Inscription', 'enrollments', true), f('score', 'Note obtenue', 'number'), options('status', 'État', ['À faire', 'Soumis', 'Corrigé']), f('feedback', 'Correction / commentaire', 'textarea')] },
  trainingCertificates: { title: 'Certificats de réalisation', defaults: { reference: '', issued_on: localDay(), total_hours: 1 }, fields: [relation('enrollment_id', 'Inscription', 'enrollments', true), f('reference', 'Référence'), f('issued_on', 'Date de réalisation', 'date'), f('total_hours', 'Heures effectivement réalisées', 'number')] },
}

function QuestionEditor({ value = [], onChange }) {
  const update = (index, patch) => onChange(value.map((q, i) => i === index ? { ...q, ...patch } : q))
  return <div className="nf-questions">{value.map((question, index) => <fieldset key={question.id || index}><legend>Question {index + 1}</legend><label className="workspace-field">Énoncé<input required className="form-input" value={question.prompt} onChange={e => update(index, { prompt: e.target.value })} /></label>{question.choices.map((choice, i) => <label className="nf-choice" key={i}><input type="radio" aria-label={`Réponse correcte ${i + 1} de la question ${index + 1}`} checked={question.correct === i} onChange={() => update(index, { correct: i })} /><input required aria-label={`Proposition ${i + 1}`} className="form-input" value={choice} onChange={e => update(index, { choices: question.choices.map((c, n) => n === i ? e.target.value : c) })} /></label>)}<button type="button" className="text-button" onClick={() => onChange(value.filter((_, i) => i !== index))}>Retirer la question</button></fieldset>)}<button type="button" className="btn btn-secondary" onClick={() => onChange([...value, { id: crypto.randomUUID(), prompt: '', choices: ['', '', '', ''], correct: 0 }])}><Plus size={14} /> Ajouter une question</button><small>Cocher le cercle de la bonne réponse. Cette banque reste réservée aux administrateurs.</small></div>
}

function Fields({ fields, form, onChange }) {
  const data = useApp()
  const valueFor = field => {
    const value = form[field.key]
    if (field.type === 'datetime-local' && value) {
      const date = new Date(value)
      if (!Number.isNaN(+date)) return `${localDay(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    }
    return value ?? ''
  }
  return <div className="ops-form-grid">{fields.map(field => {
    const common = { className: 'form-input', value: valueFor(field), onChange: e => onChange(field.key, field.type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value), required: field.required || ['title', 'name', 'reference', 'code'].includes(field.key) }
    let control
    if (field.type === 'checkbox') control = <input type="checkbox" checked={Boolean(form[field.key])} onChange={e => onChange(field.key, e.target.checked)} />
    else if (field.type === 'questions') return <div key={field.key} className="wide"><QuestionEditor value={form[field.key]} onChange={value => onChange(field.key, value)} /></div>
    else if (field.type === 'textarea') control = <textarea {...common} rows={3} />
    else if (field.type === 'select') control = <select {...common}>{field.options.map(value => <option key={value}>{value}</option>)}</select>
    else if (field.type === 'relation') control = <select {...common}><option value="">Sélectionner…</option>{(data[field.source] || []).map(row => <option key={row.id} value={row.id}>{field.source === 'enrollments' ? `${labelOf(data.students.find(s => s.id === row.contact_id))} · ${labelOf(data.programs.find(p => p.id === row.program_id))}` : labelOf(row)}</option>)}</select>
    else control = <input {...common} type={field.type} step={field.type === 'number' ? 'any' : undefined} min={field.type === 'number' ? 0 : undefined} />
    return <label className={`workspace-field ${field.type === 'textarea' ? 'wide' : ''}`} key={field.key}><span>{field.label}</span>{control}</label>
  })}</div>
}

function RecordForm({ collection, config = CONFIG[collection], initial, onClose }) {
  const { addRecord, updateRecord } = useApp()
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async event => {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const payload = withoutMeta(form)
      for (const field of config.fields) {
        if (['relation', 'date'].includes(field.type) && !payload[field.key]) payload[field.key] = null
        if (field.type === 'datetime-local') {
          if (!payload[field.key]) throw new Error('Renseignez les deux horaires.')
          payload[field.key] = new Date(payload[field.key]).toISOString()
        }
      }
      if (collection === 'programs' && payload.published) {
        const completion = programCompletion(payload)
        if (completion.missing.length || payload.validation_status !== 'Validé') throw new Error('Publication impossible : complétez le programme et validez-le.')
      }
      if (collection === 'calendarEvents' && payload.starts_at >= payload.ends_at) throw new Error('La fin doit suivre le début.')
      if (collection === 'assessments' && (payload.passing_score < 0 || payload.passing_score > 100 || payload.max_score <= 0 || payload.max_attempts < 1)) throw new Error('Vérifiez le seuil, la note et les tentatives.')
      if (collection === 'qualityItems' && (!Number.isInteger(payload.indicator) || payload.indicator < 1 || payload.indicator > 33)) throw new Error('Indicateur entre 1 et 33.')
      if (collection === 'satisfactionResponses' && (!Number.isInteger(payload.score) || payload.score < 0 || payload.score > 10)) throw new Error('Note entière entre 0 et 10.')
      if (collection === 'submissions' && payload.status === 'Corrigé') payload.graded_at = new Date().toISOString()
      const result = initial.id ? await updateRecord(collection, initial.id, payload) : await addRecord(collection, payload)
      if (result.error) throw result.error
      onClose()
    } catch (cause) { setError(cause.message) } finally { setBusy(false) }
  }
  return <Dialog title={`${initial.id ? 'Modifier' : 'Ajouter'} · ${config.title}`} onClose={onClose}><form className="workspace-form" onSubmit={submit}><Fields fields={config.fields} form={form} onChange={(key, value) => setForm(previous => ({ ...previous, [key]: value }))} />{error && <p className="nf-error" role="alert">{error}</p>}<div className="form-actions"><button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button></div></form></Dialog>
}

function Records({ collection, config = CONFIG[collection], records: supplied, extra, children }) {
  const data = useApp()
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(null)
  const rows = (supplied || data[collection] || []).filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase()))
  const visible = config.fields.filter(field => field.type !== 'questions' && field.type !== 'textarea').slice(0, 6)
  const display = (row, field) => {
    const value = row[field.key]
    if (field.type === 'relation') return labelOf((data[field.source] || []).find(item => item.id === value))
    if (field.type === 'checkbox') return value ? 'Oui' : 'Non'
    if (field.type === 'datetime-local') return dateTimeLabel(value)
    if (field.type === 'url') { const url = safeHttpUrl(value); return url ? <a href={url} target="_blank" rel="noreferrer">Ouvrir</a> : '—' }
    return value ?? '—'
  }
  return <><section className="workspace-card ops-table-card"><div className="ops-toolbar"><div className="global-search"><input aria-label={`Rechercher · ${config.title}`} placeholder="Rechercher…" value={query} onChange={e => setQuery(e.target.value)} /></div><div className="nf-actions"><button className="btn btn-secondary btn-sm" onClick={() => exportCsv(`${collection}.csv`, config.fields.filter(f => f.type !== 'questions').map(f => [f.key, f.label]), rows)}><Download size={14} /> CSV</button><button className="btn btn-primary btn-sm" onClick={() => setForm({ ...config.defaults })}><Plus size={14} /> Ajouter</button></div></div>{children && children(rows, setForm)}{!children && (rows.length ? <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr>{visible.map(field => <th key={field.key}>{field.label}</th>)}<th>Actions</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}>{visible.map(field => <td key={field.key}>{display(row, field)}</td>)}<td><div className="nf-actions"><button className="icon-button" title="Modifier" aria-label={`Modifier ${labelOf(row)}`} onClick={() => setForm(row)}><Edit3 size={15} /></button>{extra?.(row)}</div></td></tr>)}</tbody></table></div> : <div className="ops-empty"><FileText size={24} /><h3>Aucun enregistrement</h3><p>Ajoutez votre premier élément pour commencer.</p></div>)}</section>{form && <RecordForm key={form.id || 'new'} collection={collection} config={config} initial={form} onClose={() => setForm(null)} />}</>
}

function Pipeline() {
  const [view, setView] = useState('kanban')
  const [interactionsOpp, setInteractionsOpp] = useState(null)
  const { opportunities, updateRecord } = useApp()
  const active = opportunities.filter(row => row.stage !== 'Perdu' && row.stage !== 'Inscription')
  return <><Header title="Pipeline commercial" subtitle={`${active.length} opportunités en cours · ${money(active.reduce((sum, row) => sum + Number(row.value || 0) * Number(row.probability || 0) / 100, 0))} pondérés`} /><div className="nf-tabs"><button onClick={() => setView('kanban')} className={view === 'kanban' ? 'active' : ''}>Kanban</button><button onClick={() => setView('list')} className={view === 'list' ? 'active' : ''}>Liste</button></div><Records collection="opportunities" extra={row => <button className="icon-button" title="Historique des échanges" onClick={() => setInteractionsOpp(row)}><MessageSquarePlus size={15} /></button>}>{view === 'kanban' ? (rows, edit) => <div className="nf-kanban">{PIPELINE_STAGES.map(stage => <section key={stage}><h3>{stage}<Pill>{rows.filter(row => row.stage === stage).length}</Pill></h3>{rows.filter(row => row.stage === stage).map(row => <article key={row.id}><button className="text-button" onClick={() => edit(row)}>{row.title}</button><p>{row.company || 'Particulier'}</p><strong>{money(row.value)}</strong><small>{row.probability}% · {row.next || 'Aucune relance'}</small><div className="nf-actions"><select className="form-input" style={{ flex: 1, minHeight: 34 }} aria-label={`Déplacer ${row.title}`} value={row.stage} onChange={e => updateRecord('opportunities', row.id, { stage: e.target.value })}>{PIPELINE_STAGES.map(value => <option key={value}>{value}</option>)}</select><button className="icon-button" title="Échanges" onClick={() => setInteractionsOpp(row)}><MessageSquarePlus size={14} /></button></div></article>)}</section>)}</div> : null}</Records>{interactionsOpp && <InteractionsModal title={`Échanges · ${interactionsOpp.title}`} opportunityId={interactionsOpp.id} onClose={() => setInteractionsOpp(null)} />}</>
}

function Admissions() {
  const { students, admissionSteps, addRecord, updateRecord } = useApp()
  const [contactId, setContactId] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const steps = admissionSteps.filter(row => row.contact_id === contactId).sort((a, b) => a.position - b.position)
  const initialize = async () => {
    setBusy(true); setError('')
    for (let i = 0; i < ADMISSION_STEPS.length; i++) {
      if (steps.some(row => row.position === i + 1)) continue
      const result = await addRecord('admissionSteps', { contact_id: contactId, position: i + 1, title: ADMISSION_STEPS[i] })
      if (result.error) { setError(result.error.message); break }
    }
    setBusy(false)
  }
  return <><Header title="Parcours d’admission" subtitle="Onze étapes de suivi, du premier contact au bilan." /><select aria-label="Choisir un apprenant" className="form-input" value={contactId} onChange={e => setContactId(e.target.value)}><option value="">Choisir un apprenant…</option>{students.map(student => <option key={student.id} value={student.id}>{student.name}</option>)}</select>{contactId && <section className="workspace-card"><div className="card-title"><h2>{steps.filter(s => s.completed).length} / 11 étapes terminées</h2><button className="btn btn-primary" disabled={busy} onClick={initialize}>Initialiser les étapes manquantes</button></div>{steps.map(step => <label className="nf-check-row" key={step.id}><input type="checkbox" checked={step.completed} onChange={async e => { const result = await updateRecord('admissionSteps', step.id, { completed: e.target.checked, completed_at: e.target.checked ? new Date().toISOString() : null }); if (result.error) setError(result.error.message) }} /><span>{step.position}. {step.title}</span><small>{step.completed_at ? dateTimeLabel(step.completed_at) : 'À réaliser'}</small></label>)}</section>}<Notice error={error} /></>
}

function Training() {
  const [tab, setTab] = useState('programs'), [programId, setProgramId] = useState(''), [preview, setPreview] = useState(null)
  const { programs, modules, lessons, assessments } = useApp()
  const rows = tab === 'programs' ? programs : tab === 'modules' ? modules.filter(m => !programId || m.program_id === programId) : tab === 'lessons' ? lessons.filter(l => !programId || modules.some(m => m.id === l.module_id && m.program_id === programId)) : assessments.filter(a => !programId || a.program_id === programId)
  return <><Header title="Formations & LMS" subtitle="Programme complet, validation, modules, ressources et évaluations." /><div className="nf-tabs">{['programs', 'modules', 'lessons', 'assessments'].map(key => <button className={tab === key ? 'active' : ''} key={key} onClick={() => setTab(key)}>{CONFIG[key].title}</button>)}</div>{tab !== 'programs' && <select className="form-input" aria-label="Filtrer par formation" value={programId} onChange={e => setProgramId(e.target.value)}><option value="">Toutes les formations</option>{programs.map(program => <option key={program.id} value={program.id}>{program.title}</option>)}</select>}<Records key={tab} collection={tab} records={rows} extra={row => tab === 'programs' ? <Pill>{programCompletion(row).percent}% complet</Pill> : tab === 'lessons' ? <button className="text-button" onClick={() => setPreview({ lesson: row })}>Aperçu</button> : tab === 'assessments' ? <button className="text-button" onClick={() => setPreview({ assessment: row })}>Tester le QCM</button> : null} />{preview?.lesson && <Dialog title={preview.lesson.title} onClose={() => setPreview(null)}><div className="nf-lesson-content">{preview.lesson.content}</div>{safeHttpUrl(preview.lesson.resource_url) && <a className="btn btn-secondary" href={safeHttpUrl(preview.lesson.resource_url)} target="_blank" rel="noreferrer">Ouvrir la ressource</a>}</Dialog>}{preview?.assessment && <QuizPreview assessment={preview.assessment} onClose={() => setPreview(null)} />}</>
}

function QuizPreview({ assessment, onClose }) {
  const [answers, setAnswers] = useState({}), [result, setResult] = useState(null)
  const questions = assessment.questions || []
  const submit = e => { e.preventDefault(); const correct = questions.filter((q, i) => Number(answers[i]) === q.correct).length; setResult(Math.round(100 * correct / questions.length)) }
  return <Dialog title={`Aperçu administrateur · ${assessment.title}`} onClose={onClose}><p>{assessment.instructions}</p><p>Cet aperçu ne crée ni tentative ni note apprenant.</p>{questions.length ? <form className="workspace-form" onSubmit={submit}>{questions.map((q, i) => <fieldset key={q.id || i}><legend>{i + 1}. {q.prompt}</legend>{q.choices.map((choice, n) => <label className="nf-check-row" key={n}><input type="radio" name={`question-${i}`} required checked={answers[i] === n} onChange={() => setAnswers({ ...answers, [i]: n })} />{choice}</label>)}</fieldset>)}{result !== null && <p role="status">Score : {result}% · {result >= assessment.passing_score ? 'Réussi' : 'À retravailler'}</p>}<button className="btn btn-primary">Corriger l’aperçu</button></form> : <p>Ajoutez des questions dans l’éditeur de l’évaluation.</p>}</Dialog>
}

function Agenda() {
  const { sessions, rooms, calendarEvents, reloadData } = useApp()
  const [month, setMonth] = useState(localDay().slice(0, 7)), [generate, setGenerate] = useState(false), [form, setForm] = useState({ session_id: '', room_id: '', excluded: '' }), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState('')
  const createSlots = async e => {
    e.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const session = sessions.find(s => s.id === form.session_id)
      if (!session) throw new Error('Choisissez une session.')
      const excluded = form.excluded.split(/[\s,;]+/).filter(Boolean)
      const slots = businessSlots(session.start, session.end, excluded)
      if (!slots.length) throw new Error('Aucun jour ouvré dans cette période.')
      const { data, error } = await supabase.rpc('generate_session_slots', { p_session_id: session.id, p_room_id: form.room_id || null, p_excluded: excluded })
      if (error) throw error
      await reloadData(); setMessage(`${data} demi-journées ajoutées.`); setGenerate(false)
    } catch (cause) { setError(cause.message) } finally { setBusy(false) }
  }
  const events = calendarEvents.filter(row => row.starts_at?.slice(0, 7) === month)
  return <><Header title="Agenda du centre" subtitle="Créneaux, rendez-vous, salles et formateurs. Les conflits sont bloqués en base."><button className="btn btn-primary" onClick={() => setGenerate(true)}><CalendarDays size={16} /> Générer les demi-journées</button></Header><Notice error={error} success={message} /><label className="workspace-field">Mois<input type="month" className="form-input" value={month} onChange={e => setMonth(e.target.value)} /></label><Records collection="calendarEvents" records={events} /><p className="nf-help">La génération utilise 09h–12h30 et 13h30–17h du lundi au vendredi. Renseignez les jours fériés et fermetures à exclure.</p>{generate && <Dialog title="Générer les créneaux d’une session" onClose={() => setGenerate(false)}><form className="workspace-form" onSubmit={createSlots}><label className="workspace-field">Session<select required className="form-input" value={form.session_id} onChange={e => setForm({ ...form, session_id: e.target.value })}><option value="">Choisir…</option>{sessions.map(s => <option key={s.id} value={s.id}>{s.title} · {s.start} → {s.end}</option>)}</select></label><label className="workspace-field">Salle<select className="form-input" value={form.room_id} onChange={e => setForm({ ...form, room_id: e.target.value })}><option value="">Sans salle</option>{rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label><label className="workspace-field">Dates à exclure (AAAA-MM-JJ, séparées par des virgules)<textarea className="form-input" value={form.excluded} onChange={e => setForm({ ...form, excluded: e.target.value })} /></label>{error && <p role="alert">{error}</p>}<button className="btn btn-primary" disabled={busy}>Générer les demi-journées</button></form></Dialog>}</>
}

function Quality() {
  const { qualityItems, qualityActions, satisfactionResponses, documents, addRecord } = useApp()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const applicable = qualityItems.filter(row => row.applicable)
  const validated = applicable.filter(row => row.status === 'Validé' && row.evidence_id)

  const initQualiopi = async () => {
    setBusy(true); setMessage('')
    let created = 0
    for (const [indicator, title] of QUALIOPI_INDICATORS) {
      if (qualityItems.some(item => Number(item.indicator) === indicator)) continue
      const result = await addRecord('qualityItems', { indicator, title, applicable: true, status: 'Non commencé' })
      if (!result.error) created += 1
    }
    setMessage(`${created} indicateur(s) Qualiopi initialisé(s).`)
    setBusy(false)
  }

  const exportAuditPack = () => {
    const pack = {
      exported_at: new Date().toISOString(),
      summary: { total: qualityItems.length, applicable: applicable.length, validated_with_evidence: validated.length },
      indicators: qualityItems.map(item => ({
        ...item,
        evidence_name: documents.find(d => d.id === item.evidence_id)?.name || null,
      })),
      actions: qualityActions,
      satisfaction_count: satisfactionResponses.length,
    }
    exportFile('pack-audit-qualiopi.json', JSON.stringify(pack, null, 2))
  }

  return <><Header title="Préparation qualité (Qualiopi RNQ)" subtitle="Les 32 indicateurs du Référentiel National Qualité, preuves liées et export d’audit."><button className="btn btn-secondary btn-sm" onClick={exportAuditPack}><Download size={15} /> Pack d’audit</button><button className="btn btn-primary btn-sm" disabled={busy} onClick={initQualiopi}><ShieldCheck size={15} /> {busy ? 'Initialisation…' : 'Initialiser les 32 indicateurs'}</button></Header><Notice success={message} /><div className="nf-summary"><strong>{validated.length} / {applicable.length}</strong><span>indicateurs applicables validés avec une preuve liée</span></div><p className="nf-help">Cette grille suit vos preuves. L’initialisation pré-remplit les intitulés officiels des 7 critères ; vous restez responsable de l’applicabilité et des justificatifs présentés à l’auditeur.</p><Records collection="qualityItems" /></>
}

function FundingPage() {
  const { fundingCases, addRecord } = useApp()
  const [checklistCase, setChecklistCase] = useState(null)
  const [importEdof, setImportEdof] = useState(false)
  return <>
    <Header title="Dossiers de financement (CPF, OPCO, France Travail)" subtitle="Suivi des prises en charge, pièces justificatives versionnées et import EDOF CSV.">
      <button className="btn btn-secondary btn-sm" onClick={() => setImportEdof(true)}><FileSpreadsheet size={15} /> Import EDOF CSV</button>
    </Header>
    <Records collection="fundingCases" extra={row => <button className="text-button" onClick={() => setChecklistCase(row)}><CheckSquare size={14} /> Pièces</button>} />
    {checklistCase && <FundingChecklistModal fundingCase={checklistCase} onClose={() => setChecklistCase(null)} />}
    {importEdof && <CsvImportModal
      title="Importer un export EDOF / CPF (CSV)"
      targetFields={[
        ['reference', 'Référence dossier', ['numero', 'ref', 'dossier']],
        ['requested', 'Montant demandé', ['montant', 'prix', 'total']],
        ['granted', 'Montant accordé', ['finance', 'cpf']],
        ['status', 'Statut', ['etat']],
        ['notes', 'Notes / stagiaire', ['stagiaire', 'nom', 'formation']],
      ]}
      requiredKeys={['reference']}
      dedupKey="reference"
      existingValues={fundingCases.map(fc => fc.reference)}
      onImport={row => addRecord('fundingCases', {
        reference: row.reference,
        funder: 'CPF',
        requested: Number(String(row.requested || 0).replace(',', '.')) || 0,
        granted: Number(String(row.granted || 0).replace(',', '.')) || 0,
        status: row.status || 'Déposé',
        notes: row.notes || '',
      })}
      onClose={() => setImportEdof(false)}
    />}
  </>
}

function Certificates() {
  const { trainingCertificates, enrollments, students, programs, sessions, organizationSettings } = useApp()
  const [selected, setSelected] = useState(null)
  const enrollment = enrollments.find(e => e.id === selected?.enrollment_id)
  return <><Header title="Certificats de réalisation" subtitle="Enregistrez les heures réellement réalisées puis imprimez le certificat officiel." /><Records collection="trainingCertificates" records={trainingCertificates} extra={row => <button className="text-button" onClick={() => setSelected(row)}><Printer size={14} /> PDF</button>} />{selected && <DocumentPrintModal kind="certificate" payload={{ org: organizationSettings[0], certificate: selected, enrollment, student: students.find(s => s.id === enrollment?.contact_id), program: programs.find(p => p.id === enrollment?.program_id), session: sessions.find(s => s.id === enrollment?.session_id) }} onClose={() => setSelected(null)} />}</>
}

function Settings() {
  const data = useApp(), { user } = useAuth()
  const [editing, setEditing] = useState(false)
  const row = data.organizationSettings[0]
  const config = {
    title: 'Identité de l’organisme',
    defaults: { legal_name: user.organization, invoice_prefix: 'FA', quote_prefix: 'DV', catalog_public: false, qualiopi_certified: false },
    fields: [
      f('legal_name', 'Raison sociale'), f('siret', 'SIRET'), f('nda', 'NDA'), f('uai', 'UAI'),
      f('address', 'Adresse', 'textarea'), f('email', 'E-mail', 'email'), f('phone', 'Téléphone'),
      f('website', 'Site web', 'url'), f('director_name', 'Dirigeant'), f('director_title', 'Qualité dirigeant'),
      f('pedagogical_contact', 'Référent pédagogique'), f('quality_contact', 'Référent qualité'),
      f('disability_contact', 'Référent handicap'), f('invoice_prefix', 'Préfixe factures'), f('quote_prefix', 'Préfixe devis'),
      f('iban', 'IBAN'), f('bic', 'BIC'), f('payment_terms', 'Conditions de règlement', 'textarea'),
      f('qualiopi_certified', 'Organisme certifié Qualiopi', 'checkbox'), f('qualiopi_certifier', 'Certificateur Qualiopi'), f('qualiopi_expiry', 'Échéance Qualiopi', 'date'),
      f('catalog_public', 'Publier le catalogue sur la page d’accueil', 'checkbox'),
    ],
  }
  const togglePublicCatalog = async nextVal => {
    await supabase.from('organizations').update({ catalog_public: nextVal }).eq('id', user.organizationId)
    if (row?.id) await data.updateRecord('organizationSettings', row.id, { catalog_public: nextVal })
    else await data.addRecord('organizationSettings', { ...config.defaults, catalog_public: nextVal })
  }
  const exportData = () => {
    const collections = ['students', 'companies', 'opportunities', 'programs', 'modules', 'lessons', 'trainers', 'sessions', 'enrollments', 'attendance', 'assessments', 'submissions', 'invoices', 'payments', 'documents', 'fundingCases', 'fundingDocuments', 'calendarEvents', 'rooms', 'certifications', 'qualityItems', 'qualityActions', 'satisfactionResponses', 'communicationDrafts', 'trainingCertificates', 'admissionSteps', 'contactInteractions', 'organizationSettings', 'audit']
    exportFile('novaforma-export.json', JSON.stringify({ exported_at: new Date().toISOString(), organization: user.organization, ...Object.fromEntries(collections.map(key => [key, data[key]])) }, null, 2))
  }
  return <><Header title="Paramètres" subtitle="Identité persistante, catalogue public, coordonnées bancaires et réversibilité." /><section className="workspace-card"><div className="card-title"><h2>Identité de l’organisme</h2><button className="btn btn-primary" onClick={() => setEditing(true)}><Edit3 size={15} /> Modifier</button></div><dl className="nf-details">{config.fields.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.type === 'checkbox' ? (row?.[field.key] ? 'Oui' : 'Non') : (row?.[field.key] || 'Non renseigné')}</dd></div>)}</dl></section><section className="workspace-card"><h2>Catalogue en ligne public</h2><p>Lorsque activé, vos formations « Publiées » apparaissent dans le catalogue de la page d’accueil pour recevoir des demandes d’inscription (sans paiement).</p><label className="nf-check-row"><input type="checkbox" checked={Boolean(row?.catalog_public)} onChange={e => togglePublicCatalog(e.target.checked)} /><span>Rendre mon catalogue publié visible publiquement</span></label></section><section className="workspace-card"><h2>Export de l’organisme</h2><p>Export JSON complet de vos données métier.</p><button className="btn btn-secondary" onClick={exportData}><Download size={16} /> Télécharger mes données</button></section>{editing && <RecordForm collection="organizationSettings" config={config} initial={row || config.defaults} onClose={() => setEditing(false)} />}</>
}

function Reports({ onNavigate }) {
  return <AnalyticsDashboard mode="reports" onNavigate={onNavigate} />
}

function Attendance() {
  const { user } = useAuth()
  const { sessions, enrollments, students, attendance, addRecord, updateRecord } = useApp()
  const [sessionId, setSessionId] = useState(''), [day, setDay] = useState(localDay()), [period, setPeriod] = useState('Matin')
  const [proof, setProof] = useState(null), [file, setFile] = useState(null), [signedAt, setSignedAt] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const roster = enrollments.filter(e => e.session_id === sessionId && e.status !== 'Annulé').map(e => students.find(s => s.id === e.contact_id)).filter(Boolean)
  const recordFor = contactId => attendance.find(a => a.session_id === sessionId && a.contact_id === contactId && a.attendance_date === day && a.period === period)
  const mark = async (contactId, status) => {
    setError(''); setBusy(true)
    try {
      const current = recordFor(contactId)
      const result = current ? await updateRecord('attendance', current.id, { status }) : await addRecord('attendance', { session_id: sessionId, contact_id: contactId, attendance_date: day, period, status, recorded_by: user.id })
      if (result.error) throw result.error
    } catch (cause) { setError(cause.message) } finally { setBusy(false) }
  }
  const uploadProof = async e => {
    e.preventDefault(); setError(''); setBusy(true)
    let path
    try {
      if (!file || !['application/pdf', 'image/png', 'image/jpeg'].includes(file.type) || file.size > 20 * 1024 * 1024) throw new Error('Choisissez un PDF ou une image PNG/JPEG de 20 Mo maximum.')
      const signatureDate = new Date(signedAt)
      if (!signedAt || Number.isNaN(+signatureDate) || signatureDate > new Date()) throw new Error('Renseignez la date réelle de signature, sans date future.')
      path = `${user.organizationId}/attendance/${proof.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
      const { error: uploadError } = await supabase.storage.from('training-documents').upload(path, file)
      if (uploadError) throw uploadError
      const result = await updateRecord('attendance', proof.id, { signature_path: path, signed_at: signatureDate.toISOString() })
      if (result.error) { await supabase.storage.from('training-documents').remove([path]); throw result.error }
      setProof(null); setFile(null); setSignedAt('')
    } catch (cause) { setError(cause.message) } finally { setBusy(false) }
  }
  const download = async record => {
    const result = await supabase.storage.from('training-documents').createSignedUrl(record.signature_path, 60)
    if (result.error) setError(result.error.message)
    else window.open(result.data.signedUrl, '_blank', 'noopener,noreferrer')
  }
  return <><Header title="Émargement & preuves" subtitle="Présences par demi-journée et classement des feuilles signées." /><Notice error={error} /><section className="workspace-card"><div className="ops-attendance-controls"><label className="workspace-field">Session<select className="form-input" value={sessionId} onChange={e => setSessionId(e.target.value)}><option value="">Choisir…</option>{sessions.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label className="workspace-field">Date<input type="date" required className="form-input" value={day} onChange={e => setDay(e.target.value)} /></label><label className="workspace-field">Période<select className="form-input" value={period} onChange={e => setPeriod(e.target.value)}><option>Matin</option><option>Après-midi</option></select></label></div>{roster.length ? <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Apprenant</th><th>Présence</th><th>Justificatif</th></tr></thead><tbody>{roster.map(student => { const current = recordFor(student.id); return <tr key={student.id}><td>{student.name}</td><td><select aria-label={`Présence de ${student.name}`} disabled={busy || Boolean(current?.signed_at) || !day} className="form-input" value={current?.status || ''} onChange={e => mark(student.id, e.target.value)}><option value="" disabled>Non renseigné</option>{['Présent', 'Absent', 'Retard', 'Excusé'].map(status => <option key={status}>{status}</option>)}</select></td><td>{current?.signed_at ? <button className="text-button" onClick={() => download(current)}>Preuve signée · verrouillé</button> : current ? <button className="text-button" onClick={() => { setError(''); setProof(current); setFile(null); setSignedAt('') }}>Joindre une feuille signée</button> : 'Renseignez la présence'}</td></tr> })}</tbody></table></div> : <p>Choisissez une session avec des apprenants inscrits.</p>}</section><p className="nf-help">L’ajout d’un scan conserve une preuve déjà signée et verrouille l’enregistrement. Il ne crée pas une signature électronique. La date demandée est celle figurant sur la feuille.</p>{proof && <Dialog title="Classer une preuve déjà signée" onClose={() => setProof(null)}><form className="workspace-form" onSubmit={uploadProof}><p>{proof.attendance_date} · {proof.period} · {students.find(s => s.id === proof.contact_id)?.name}</p><label className="workspace-field">Fichier signé<input required type="file" accept="application/pdf,image/png,image/jpeg" onChange={e => setFile(e.target.files?.[0])} /></label><label className="workspace-field">Date et heure réelles de signature<input className="form-input" required type="datetime-local" value={signedAt} onChange={e => setSignedAt(e.target.value)} /></label><p>Après enregistrement, cette présence et sa preuve seront verrouillées.</p>{error && <p role="alert">{error}</p>}<button className="btn btn-primary" disabled={busy}>Enregistrer la preuve</button></form></Dialog>}</>
}

function Alerts() {
  const { user } = useAuth()
  const { alerts, resolveAlert, reloadData } = useApp()
  const [error, setError] = useState(''), [success, setSuccess] = useState(''), [busy, setBusy] = useState(false), [showAll, setShowAll] = useState(false)
  const scan = async () => {
    setBusy(true); setError(''); setSuccess('')
    try {
      const { data, error } = await supabase.rpc('scan_business_deadlines', { p_organization_id: user.organizationId })
      if (error) throw error
      await reloadData(); setSuccess(`${data} nouvelle(s) alerte(s). Analyse des factures, échéances qualité et certifications terminée.`)
    } catch (cause) { setError(cause.message) } finally { setBusy(false) }
  }
  return <><Header title="Centre d’alertes" subtitle="Échéances, factures en retard et renouvellement des certifications."><button className="btn btn-primary" disabled={busy} onClick={scan}>{busy ? 'Analyse…' : 'Analyser les échéances'}</button></Header><Notice error={error} success={success} /><label className="nf-check-row"><input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} />Afficher aussi les alertes traitées</label><section className="workspace-card">{alerts.filter(row => showAll || !row.resolved).map(alert => <div className="nf-check-row" key={alert.id}><span><strong>{alert.title}</strong><p>{alert.detail}</p><small>{alert.dueDate || alert.due_date || 'Sans échéance'} · {alert.module}</small></span>{alert.resolved ? <Pill>Traité</Pill> : <button className="btn btn-secondary btn-sm" onClick={async () => { const result = await resolveAlert(alert.id); if (result.error) setError(result.error.message) }}>Marquer traité</button>}</div>)}{!alerts.some(row => showAll || !row.resolved) && <p>Aucune alerte à traiter.</p>}</section><p className="nf-help">L’analyse se lance à la demande. Les envois d’e-mails/SMS et les analyses planifiées nécessitent un service serveur connecté.</p></>
}

export default function SuitePage({ page, onNavigate }) {
  let content
  if (page === 'pipeline') content = <Pipeline />
  else if (page === 'admissions') content = <Admissions />
  else if (page === 'funding') content = <FundingPage />
  else if (page === 'programs') content = <Training />
  else if (page === 'agenda') content = <Agenda />
  else if (page === 'quality') content = <Quality />
  else if (page === 'certificates') content = <Certificates />
  else if (page === 'settings') content = <Settings />
  else if (page === 'reports') content = <Reports onNavigate={onNavigate} />
  else if (page === 'billing') content = <Billing />
  else if (page === 'attendance') content = <Attendance />
  else if (page === 'alerts') content = <Alerts />
  else {
    const collection = { rooms: 'rooms', references: 'certifications', 'quality-actions': 'qualityActions', satisfaction: 'satisfactionResponses', messages: 'communicationDrafts', assessments: 'submissions' }[page]
    if (!collection) return null
    content = <><Header title={CONFIG[collection].title} subtitle={page === 'messages' ? 'Préparez et conservez vos messages. Leur envoi nécessite un service connecté.' : page === 'references' ? 'Registre interne des certifications et habilitations. Saisie depuis vos sources officielles.' : 'Gestion et suivi de votre organisme.'} /><Records collection={collection} /></>
  }
  return <div className="workspace-page ops-page nf-suite"><Notice />{content}</div>
}

function Billing() {
  const { user } = useAuth()
  const { invoices, payments, organizationSettings, addRecord, updateRecord, reloadData } = useApp()
  const [form, setForm] = useState(null), [payment, setPayment] = useState(null), [printInvoice, setPrintInvoice] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const balance = invoice => Math.max(0, Number(invoice.amount) - payments.filter(p => p.invoice_id === invoice.id).reduce((s, p) => s + Number(p.amount), 0))
  const generateRef = async docType => {
    const { data, error: rpcError } = await supabase.rpc('next_document_number', { p_organization_id: user.organizationId, p_doc_type: docType })
    if (!rpcError && data) setForm(current => current ? { ...current, reference: data } : current)
  }
  const save = async e => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const totals = invoiceTotals(form.lines, form.tax_rate)
      const payload = { reference: form.reference, customer: form.customer, type: form.type, status: 'Brouillon', due: form.due, session_id: form.session_id || null, lines: form.lines, tax_rate: Number(form.tax_rate), amount: totals.total, funder_type: form.funder_type || 'Direct', vat_exempt_reason: form.vat_exempt_reason || '' }
      const result = form.id ? await updateRecord('invoices', form.id, payload) : await addRecord('invoices', payload)
      if (result.error) throw result.error
      setForm(null)
    } catch (cause) { setError(cause.message) } finally { setBusy(false) }
  }
  const act = async action => { setBusy(true); setError(''); try { const result = await action(); if (result.error) throw result.error; await reloadData() } catch (cause) { setError(cause.message) } finally { setBusy(false) } }
  return <><Header title="Devis, factures & avoirs" subtitle="Numérotation séquentielle, calcul TTC, impression PDF, émission contrôlée et suivi des soldes."><button className="btn btn-primary" onClick={() => { setError(''); setForm({ reference: '', customer: '', type: 'Devis', due: localDay(), session_id: '', funder_type: 'Direct', vat_exempt_reason: '', tax_rate: 0, lines: [{ description: '', quantity: 1, unit_price: 0 }] }) }}><Plus size={16} /> Nouveau document</button></Header><Notice error={error} /><div className="nf-summary"><strong>{money(invoices.filter(i => i.type === 'Facture' && i.issued_at && i.status !== 'Annulée').reduce((sum, row) => sum + balance(row), 0))}</strong><span>reste à encaisser sur les factures émises</span></div><section className="workspace-card"><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Référence</th><th>Client</th><th>Type</th><th>TTC</th><th>Solde</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{invoices.map(invoice => <tr key={invoice.id}><td>{invoice.reference}</td><td>{invoice.customer}</td><td>{invoice.type}</td><td>{money(invoice.amount)}</td><td>{money(balance(invoice))}</td><td><Pill>{invoice.status}</Pill></td><td><div className="nf-actions">{!invoice.issued_at && invoice.status === 'Brouillon' && <button className="icon-button" aria-label={`Modifier ${invoice.reference}`} onClick={() => setForm({ ...invoice, tax_rate: invoice.tax_rate || 0, lines: invoice.lines?.length ? invoice.lines : [{ description: invoice.reference, quantity: 1, unit_price: invoice.amount }] })}><Edit3 size={15} /></button>}<button className="icon-button" title="Aperçu / PDF" onClick={() => setPrintInvoice(invoice)}><Printer size={15} /></button>{invoice.type === 'Devis' && <button disabled={busy} className="text-button" onClick={() => setForm({ ...withoutMeta(invoice), reference: '', type: 'Facture', status: 'Brouillon', lines: invoice.lines?.length ? invoice.lines : [{ description: invoice.reference, quantity: 1, unit_price: invoice.amount }] })}>Convertir en facture</button>}{invoice.type === 'Facture' && invoice.issued_at && <button disabled={busy} className="text-button" onClick={() => setForm({ ...withoutMeta(invoice), reference: '', type: 'Avoir', parent_invoice_id: invoice.id, status: 'Brouillon', lines: invoice.lines?.length ? invoice.lines : [{ description: `Avoir sur ${invoice.reference}`, quantity: 1, unit_price: invoice.amount }] })}>Avoir</button>}{invoice.type === 'Facture' && !invoice.issued_at && <button disabled={busy} className="text-button" onClick={() => act(() => updateRecord('invoices', invoice.id, { status: 'Émise' }))}>Émettre</button>}{invoice.type === 'Facture' && invoice.issued_at && balance(invoice) > 0 && <button className="text-button" onClick={() => { setError(''); setPayment({ invoice_id: invoice.id, amount: balance(invoice), method: 'Virement', reference: '' }) }}>Règlement</button>}<button className="icon-button" aria-label={`Exporter ${invoice.reference}`} onClick={() => exportFile(`${invoice.reference.replace(/[^a-zA-Z0-9_-]/g, '-')}.json`, JSON.stringify(invoice, null, 2))}><Download size={15} /></button></div></td></tr>)}</tbody></table></div>{!invoices.length && <p>Aucun document financier enregistré.</p>}</section><p className="nf-help">L’émission d’une facture exige les certificats et les preuves de présence signées. Une présence cochée dans Novaforma ne constitue pas une signature.</p>{printInvoice && <DocumentPrintModal kind="invoice" payload={{ org: organizationSettings[0], invoice: printInvoice }} onClose={() => setPrintInvoice(null)} />}{form && <Dialog title="Document financier · brouillon" onClose={() => setForm(null)}><form className="workspace-form" onSubmit={save}><div className="nf-actions"><button type="button" className="btn btn-secondary btn-sm" onClick={() => generateRef(form.type === 'Devis' ? 'DV' : form.type === 'Avoir' ? 'AV' : 'FA')}>Générer le numéro séquentiel</button></div><Fields fields={[f('reference', 'Référence unique'), f('customer', 'Client'), options('type', 'Type', ['Devis', 'Facture', 'Avoir']), options('funder_type', 'Financeur', ['Direct', 'CPF', 'OPCO', 'France Travail', 'Apprentissage', 'Fonds publics']), relation('session_id', 'Session', 'sessions'), f('due', 'Échéance', 'date'), f('tax_rate', 'TVA (%)', 'number'), f('vat_exempt_reason', 'Mention TVA / exonération')]} form={form} onChange={(key, value) => setForm({ ...form, [key]: value })} /><div className="nf-invoice-lines">{form.lines.map((line, index) => <div key={index}><input required aria-label={`Désignation ${index + 1}`} className="form-input" placeholder="Désignation" value={line.description} onChange={e => setForm({ ...form, lines: form.lines.map((row, i) => i === index ? { ...row, description: e.target.value } : row) })} />{['quantity', 'unit_price'].map(key => <input key={key} required type="number" min={key === 'quantity' ? '0.01' : '0'} step="0.01" aria-label={`${key === 'quantity' ? 'Quantité' : 'Prix HT'} ${index + 1}`} className="form-input" value={line[key]} onChange={e => setForm({ ...form, lines: form.lines.map((row, i) => i === index ? { ...row, [key]: Number(e.target.value) } : row) })} />)}<button type="button" className="icon-button" aria-label={`Retirer la ligne ${index + 1}`} onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })}><X size={14} /></button></div>)}</div><button type="button" className="btn btn-secondary" onClick={() => setForm({ ...form, lines: [...form.lines, { description: '', quantity: 1, unit_price: 0 }] })}>Ajouter une ligne</button>{error && <p role="alert" className="nf-error">{error}</p>}<button className="btn btn-primary" disabled={busy}>Enregistrer le brouillon</button></form></Dialog>}{payment && <Dialog title="Enregistrer un règlement reçu" onClose={() => setPayment(null)}><form className="workspace-form" onSubmit={e => { e.preventDefault(); act(async () => { const result = await supabase.rpc('record_invoice_payment', { p_invoice_id: payment.invoice_id, p_amount: payment.amount, p_method: payment.method, p_reference: payment.reference }); if (!result.error) setPayment(null); return result }) }}><Fields fields={[f('amount', 'Montant reçu (€)', 'number'), options('method', 'Mode', ['Virement', 'Chèque', 'Espèces', 'Carte']), f('reference', 'Référence du règlement')]} form={payment} onChange={(key, value) => setPayment({ ...payment, [key]: value })} />{error && <p role="alert">{error}</p>}<button disabled={busy} className="btn btn-primary">Enregistrer le règlement</button></form></Dialog>}<section className="workspace-card"><h2>Historique des règlements</h2>{payments.map(p => <div className="nf-check-row" key={p.id}><span>{invoices.find(i => i.id === p.invoice_id)?.reference} · {p.method}</span><strong>{money(p.amount)}</strong><small>{dateTimeLabel(p.paid_at)}</small></div>)}</section></>
}
