import { useMemo, useRef, useState } from 'react'
import { useApp, useAuth } from '../context'
import { supabase } from '../supabaseClient'
import { csvCell } from '../business'
import { AnalyticsDashboard } from './AnalyticsDashboard'
import { CsvImportModal } from './CsvImportModal'
import { DocumentPrintModal } from './DocumentTemplates'
import { DuplicatesModal, InteractionsModal } from './CrmEnhancements'
import {
  AlertTriangle, Archive, BookOpen, Building2, CalendarDays, Check, ChevronRight, CircleDollarSign,
  ClipboardCheck, Copy, Download, Edit3, Euro, FileSpreadsheet, FileText, GraduationCap, Loader2,
  MessageSquarePlus, Plus, Printer, RefreshCw, Search, Trash2, Upload, UserRoundCheck, Users, X,
} from 'lucide-react'

const money = (value) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value || 0))
const dateLabel = (value) => {
  if (!value) return '—'
  const [year, month, day] = String(value).slice(0, 10).split('-')
  return day && month && year ? `${day}/${month}/${year}` : String(value)
}
const TODAY_ISO = new Date().toISOString().slice(0, 10)
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const calendarParts = (value) => {
  const [, month, day] = String(value || '').slice(0, 10).split('-')
  return { day: day || '—', month: MONTHS[Number(month) - 1] || '' }
}

function Modal({ title, subtitle, children, onClose }) {
  return <div className="modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="workspace-modal ops-modal"><div className="workspace-modal-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>{children}</div></div>
}

function PageHeader({ eyebrow = 'GESTION DE LA FORMATION', title, subtitle, action }) {
  return <div className="workspace-page-header"><div><span className="workspace-kicker">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div><div className="page-actions">{action}</div></div>
}

function Status({ children }) {
  const value = String(children || '')
  const tone = ['Actif', 'Présent', 'Payée', 'Terminée', 'Publié', 'Validé'].some((item) => value.includes(item))
    ? 'success'
    : ['En retard', 'Absent', 'Bloqué', 'Critique'].some((item) => value.includes(item))
      ? 'danger'
      : ['Planifiée', 'En cours', 'Retard', 'Envoyée', 'À signer'].some((item) => value.includes(item)) ? 'warning' : 'muted'
  return <span className={`status-pill ${tone}`}>{value || '—'}</span>
}

function EmptyState({ icon: Icon = FileText, title, detail, action }) {
  return <div className="ops-empty"><span><Icon size={24} /></span><h3>{title}</h3><p>{detail}</p>{action}</div>
}

function DataNotice() {
  const { dataError, dataLoading, reloadData } = useApp()
  if (dataLoading) return <div className="ops-notice"><Loader2 className="spin" size={17} /> Chargement des données Supabase…</div>
  if (!dataError) return null
  return <div className="ops-notice warning"><AlertTriangle size={17} /><span>{dataError}</span><button className="text-button" onClick={reloadData}><RefreshCw size={14} /> Réessayer</button></div>
}

const DASH_METRICS = [
  ['activeStudents', 'Apprenants actifs', Users, '#6d5dfc'],
  ['trainers', 'Formateurs', UserRoundCheck, '#23b5a9'],
  ['upcomingSessions', 'Sessions à venir', CalendarDays, '#4f8cff'],
  ['attendanceRate', 'Taux de présence', ClipboardCheck, '#f5b942'],
  ['pendingAmount', 'Paiements attendus', CircleDollarSign, '#ff7a59'],
  ['completionRate', 'Progression moyenne', GraduationCap, '#c86dd7'],
]

function Dashboard({ onNavigate }) {
  const { stats, sessions, alerts, students, audit } = useApp()
  const nextSessions = sessions.filter((session) => session.start && session.start >= TODAY_ISO).sort((a, b) => String(a.start).localeCompare(String(b.start))).slice(0, 5)
  const openAlerts = alerts.filter((alert) => !alert.resolved).slice(0, 5)
  return <div className="workspace-page ops-page">
    <PageHeader title="Tableau de bord" subtitle="Toutes les données sont calculées depuis les enregistrements de votre organisme." action={<button className="btn btn-primary" onClick={() => onNavigate('students')}><Plus size={16} /> Nouvel apprenant</button>} />
    <DataNotice />
    <div className="ops-metric-grid">{DASH_METRICS.map(([key, label, Icon, color]) => <article className="metric-card" style={{ '--metric-color': color }} key={key}><div className="metric-card-head"><span><Icon size={19} /></span></div><strong>{key.endsWith('Amount') ? money(stats[key]) : key.endsWith('Rate') ? `${stats[key]} %` : stats[key]}</strong><p>{label}</p><small>{key === 'activeStudents' ? `${stats.totalStudents} profils au total` : 'Mis à jour depuis Supabase'}</small></article>)}</div>
    <div className="ops-dashboard-grid">
      <section className="workspace-card"><div className="card-title"><div><span>PLANNING</span><h2>Prochaines sessions</h2></div><button className="text-button" onClick={() => onNavigate('sessions')}>Tout voir <ChevronRight size={15} /></button></div>{nextSessions.length ? <div className="ops-list">{nextSessions.map((session) => { const parts = calendarParts(session.start); return <button key={session.id} onClick={() => onNavigate('sessions')}><span className="ops-date"><b>{parts.day}</b>{parts.month}</span><span><strong>{session.title}</strong><small>{session.trainer || 'Formateur à affecter'} · {session.place || session.mode}</small></span><Status>{session.status}</Status></button> })}</div> : <EmptyState icon={CalendarDays} title="Aucune session planifiée" detail="Créez une session pour alimenter le planning." />}</section>
      <section className="workspace-card"><div className="card-title"><div><span>ALERTES</span><h2>Actions prioritaires</h2></div><button className="text-button" onClick={() => onNavigate('alerts')}>Tout voir <ChevronRight size={15} /></button></div>{openAlerts.length ? <div className="ops-list compact">{openAlerts.map((alert) => <button key={alert.id} onClick={() => onNavigate('alerts')}><span className="ops-alert-icon"><AlertTriangle size={17} /></span><span><strong>{alert.title}</strong><small>{alert.detail || alert.module}</small></span><Status>{alert.level}</Status></button>)}</div> : <EmptyState icon={Check} title="Aucune alerte active" detail="Les échéances et anomalies apparaîtront ici." />}</section>
    </div>
    <div className="ops-dashboard-grid">
      <section className="workspace-card"><div className="card-title"><div><span>APPRENANTS</span><h2>Progression récente</h2></div></div>{students.length ? <div className="ops-progress-list">{students.slice(0, 6).map((student) => <div key={student.id}><span><strong>{student.name}</strong><small>{student.program || student.enrollment_status}</small></span><i><b style={{ width: `${student.progress || 0}%` }} /></i><em>{student.progress || 0} %</em></div>)}</div> : <EmptyState icon={Users} title="Aucun apprenant" detail="Ajoutez votre premier apprenant pour commencer le suivi." />}</section>
      <section className="workspace-card"><div className="card-title"><div><span>ACTIVITÉ</span><h2>Dernières opérations</h2></div></div>{audit.length ? <div className="ops-activity">{audit.slice(0, 7).map((entry) => <div key={entry.id}><span /><p><strong>{entry.action}</strong><small>{entry.actor || 'Système'} · {dateLabel(entry.at)}</small></p></div>)}</div> : <EmptyState title="Aucune activité" detail="Les créations et mises à jour seront historisées ici." />}</section>
    </div>
  </div>
}

const ENTITY_CONFIGS = {
  students: {
    title: 'Apprenants & prospects', subtitle: 'Centralisez les coordonnées, inscriptions, financements et progression.', singular: 'apprenant', icon: Users,
    defaults: { name: '', email: '', phone: '', company: '', enrollment_status: 'Prospect', program: '', funding: '', progress: 0 },
    fields: [['name', 'Nom complet', 'text'], ['email', 'E-mail', 'email'], ['phone', 'Téléphone', 'text'], ['company', 'Entreprise', 'text'], ['enrollment_status', 'Statut', 'select', ['Prospect', 'Candidat', 'Inscrit', 'En formation', 'Actif', 'Terminé']], ['program', 'Formation', 'text'], ['funding', 'Financement', 'text'], ['progress', 'Progression (%)', 'number']],
    columns: [['name', 'Apprenant'], ['email', 'Contact'], ['company', 'Entreprise'], ['program', 'Formation'], ['progress', 'Progression'], ['enrollment_status', 'Statut']],
  },
  opportunities: {
    title: 'Pipeline admissions', subtitle: 'Suivez les prospects depuis la qualification jusqu’à l’inscription.', singular: 'opportunité', icon: GraduationCap,
    defaults: { title: '', company: '', value: 0, stage: 'Nouveau', owner: '', next: '' },
    fields: [['title', 'Intitulé', 'text'], ['company', 'Entreprise / candidat', 'text'], ['value', 'Montant estimé', 'number'], ['stage', 'Étape', 'select', ['Nouveau', 'Qualification', 'Dossier', 'Proposition', 'Inscription', 'Perdu']], ['owner', 'Responsable', 'text'], ['next', 'Prochaine action', 'date']],
    columns: [['title', 'Opportunité'], ['company', 'Contact'], ['value', 'Valeur'], ['stage', 'Étape'], ['owner', 'Responsable'], ['next', 'Prochaine action']],
  },
  companies: {
    title: 'Entreprises partenaires', subtitle: 'Gérez les employeurs, OPCO, IDCC, tuteurs, conventions et contacts.', singular: 'entreprise', icon: Building2,
    defaults: { name: '', contact: '', email: '', phone: '', siret: '', opco_name: '', idcc_code: '', city: '', tutor_name: '', tutor_email: '', status: 'Prospect' },
    fields: [['name', 'Raison sociale', 'text'], ['contact', 'Contact principal', 'text'], ['email', 'E-mail', 'email'], ['phone', 'Téléphone', 'text'], ['siret', 'SIRET', 'text'], ['opco_name', 'OPCO rattaché', 'text'], ['idcc_code', 'Code IDCC', 'text'], ['city', 'Ville', 'text'], ['tutor_name', 'Tuteur entreprise', 'text'], ['tutor_email', 'E-mail du tuteur', 'email'], ['status', 'Statut', 'select', ['Prospect', 'Partenaire', 'Cliente', 'Archivée']]],
    columns: [['name', 'Entreprise'], ['opco_name', 'OPCO'], ['siret', 'SIRET'], ['tutor_name', 'Tuteur'], ['status', 'Statut']],
  },
  trainers: {
    title: 'Formateurs', subtitle: 'Gérez les intervenants, spécialités, tarifs et affectations.', singular: 'formateur', icon: UserRoundCheck,
    defaults: { name: '', email: '', phone: '', specialties: [], hourly_rate: 0, status: 'Actif', bio: '' },
    fields: [['name', 'Nom complet', 'text'], ['email', 'E-mail', 'email'], ['phone', 'Téléphone', 'text'], ['specialties', 'Spécialités (séparées par des virgules)', 'tags'], ['hourly_rate', 'Tarif horaire', 'number'], ['status', 'Statut', 'select', ['Actif', 'Indisponible', 'Archivé']], ['bio', 'Présentation', 'textarea']],
    columns: [['name', 'Formateur'], ['email', 'Contact'], ['specialties', 'Spécialités'], ['hourly_rate', 'Tarif'], ['status', 'Statut']],
  },
  sessions: {
    title: 'Sessions de formation', subtitle: 'Planifiez les dates, capacités, lieux, modalités et documents officiels.', singular: 'session', icon: CalendarDays,
    defaults: { title: '', program_id: '', program: '', trainer_id: '', trainer: '', start: '', end: '', place: '', mode: 'Présentiel', capacity: 12, total_hours: 0, convocation_note: '', status: 'Brouillon' },
    fields: [['title', 'Nom de la session', 'text'], ['program_id', 'Programme', 'program'], ['trainer_id', 'Formateur', 'trainer'], ['start', 'Date de début', 'date'], ['end', 'Date de fin', 'date'], ['place', 'Lieu / lien', 'text'], ['mode', 'Modalité', 'select', ['Présentiel', 'Distanciel', 'Hybride']], ['capacity', 'Capacité max', 'number'], ['total_hours', 'Nombre d’heures', 'number'], ['status', 'Statut', 'select', ['Brouillon', 'Planifiée', 'En cours', 'Terminée', 'Annulée']], ['convocation_note', 'Consignes convocation', 'textarea']],
    columns: [['title', 'Session'], ['program', 'Programme'], ['trainer', 'Formateur'], ['start', 'Début'], ['end', 'Fin'], ['mode', 'Modalité'], ['status', 'Statut']],
  },
  invoices: {
    title: 'Devis, factures & paiements', subtitle: 'Suivez la facturation, les échéances et les règlements manuels.', singular: 'document financier', icon: Euro,
    defaults: { reference: '', customer: '', amount: 0, due: '', status: 'Brouillon', type: 'Facture' },
    fields: [['reference', 'Référence', 'text'], ['customer', 'Client', 'text'], ['amount', 'Montant TTC', 'number'], ['due', 'Échéance', 'date'], ['type', 'Type', 'select', ['Devis', 'Facture', 'Avoir']], ['status', 'Statut', 'select', ['Brouillon', 'À signer', 'Envoyée', 'Payée', 'En retard', 'Annulée']]],
    columns: [['reference', 'Référence'], ['customer', 'Client'], ['amount', 'Montant'], ['due', 'Échéance'], ['type', 'Type'], ['status', 'Statut']],
  },
}

function displayValue(key, value) {
  if (key === 'value' || key === 'amount' || key === 'hourly_rate') return money(value)
  if (key === 'progress') return <div className="ops-inline-progress"><i><b style={{ width: `${value || 0}%` }} /></i><span>{value || 0} %</span></div>
  if (['status', 'stage', 'enrollment_status'].includes(key)) return <Status>{value}</Status>
  if (['start', 'end', 'next', 'due'].includes(key)) return dateLabel(value)
  if (Array.isArray(value)) return value.join(', ') || '—'
  return value || '—'
}

function EntityPage({ collection }) {
  const config = ENTITY_CONFIGS[collection]
  const { [collection]: records, payments, programs, trainers, students, enrollments, calendarEvents, organizationSettings, addRecord, updateRecord, deleteRecord, logActivity } = useApp()
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(null)
  const [paymentForm, setPaymentForm] = useState(null)
  const [rosterSession, setRosterSession] = useState(null)
  const [importOpen, setImportOpen] = useState(false)
  const [dedupOpen, setDedupOpen] = useState(false)
  const [interactionsTarget, setInteractionsTarget] = useState(null)
  const [printDoc, setPrintDoc] = useState(null)
  const [saving, setSaving] = useState(false)
  const filtered = useMemo(() => records.filter((record) => JSON.stringify(record).toLowerCase().includes(query.toLowerCase())), [query, records])
  const exportCsv = () => {
    const rows = [config.columns.map(([, label]) => label), ...filtered.map((record) => config.columns.map(([key]) => Array.isArray(record[key]) ? record[key].join(' | ') : record[key] ?? ''))]
    const csv = rows.map((row) => row.map(csvCell).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = `${collection}.csv`; link.click(); URL.revokeObjectURL(url)
  }
  const openSessionPrint = (session, kind) => {
    const sessionEnr = enrollments.filter(e => e.session_id === session.id && e.status !== 'Annulé')
    const learners = sessionEnr.map(e => students.find(s => s.id === e.contact_id)).filter(Boolean)
    const program = programs.find(p => p.id === session.program_id)
    const slots = calendarEvents.filter(ev => ev.session_id === session.id && !ev.cancelled).sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at)))
    setPrintDoc({ kind, payload: { org: organizationSettings[0], session, program, learners, student: learners[0] || null, slots } })
  }
  const submit = async (event) => {
    event.preventDefault(); setSaving(true)
    const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, key === 'specialties' && typeof value === 'string' ? value.split(',').map((item) => item.trim()).filter(Boolean) : value]))
    if (collection === 'sessions') {
      payload.program = programs.find((item) => item.id === payload.program_id)?.title || ''
      payload.trainer = trainers.find((item) => item.id === payload.trainer_id)?.name || ''
    }
    const result = payload.id ? await updateRecord(collection, payload.id, payload) : await addRecord(collection, payload)
    if (!result.error) { await logActivity(null, `${payload.id ? 'Mise à jour' : 'Création'} : ${payload.name || payload.title || payload.reference}`); setForm(null) }
    setSaving(false)
  }
  const remove = async (record) => {
    if (!window.confirm(`Supprimer définitivement cet élément ?`)) return
    const result = await deleteRecord(collection, record.id)
    if (!result.error) await logActivity(null, `Suppression : ${record.name || record.title || record.reference}`)
  }
  const canImport = collection === 'students' || collection === 'companies'
  return <div className="workspace-page ops-page">
    <PageHeader title={config.title} subtitle={config.subtitle} action={<><>{canImport && <button className="btn btn-secondary btn-sm" onClick={() => setImportOpen(true)}><FileSpreadsheet size={15} /> Import CSV</button>}{canImport && <button className="btn btn-secondary btn-sm" onClick={() => setDedupOpen(true)}><Copy size={15} /> Doublons</button>}</><button className="btn btn-primary" onClick={() => setForm({ ...config.defaults })}><Plus size={16} /> Ajouter</button></>} />
    <DataNotice />
    <section className="workspace-card ops-table-card">
      <div className="ops-toolbar"><div className="global-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Rechercher dans ${config.title.toLowerCase()}…`} /></div><button className="btn btn-secondary btn-sm" onClick={exportCsv} disabled={!filtered.length}><Download size={15} /> Export CSV</button></div>
      {filtered.length ? <div className="workspace-table-wrap"><table className="workspace-table ops-table"><thead><tr>{config.columns.map(([, label]) => <th key={label}>{label}</th>)}<th>Actions</th></tr></thead><tbody>{filtered.map((record) => <tr key={record.id}>{config.columns.map(([key]) => <td key={key}>{displayValue(key, record[key])}</td>)}<td><div className="ops-row-actions"><button className="icon-button" onClick={() => setForm({ ...record, specialties: Array.isArray(record.specialties) ? record.specialties.join(', ') : record.specialties })} title="Modifier"><Edit3 size={15} /></button>{(collection === 'students' || collection === 'companies') && <button className="icon-button" onClick={() => setInteractionsTarget(record)} title="Historique des échanges"><MessageSquarePlus size={15} /></button>}{collection === 'students' && <button className="icon-button" onClick={() => updateRecord(collection, record.id, { archived_at: TODAY_ISO })} title="Archiver"><Archive size={15} /></button>}{collection === 'sessions' && <><button className="icon-button" onClick={() => setRosterSession(record)} title="Gérer les inscriptions"><Users size={15} /></button><button className="icon-button" onClick={() => openSessionPrint(record, 'attendance')} title="Feuille d’émargement PDF"><ClipboardCheck size={15} /></button><button className="icon-button" onClick={() => openSessionPrint(record, 'convocation')} title="Convocation PDF"><Printer size={15} /></button><button className="icon-button" onClick={() => openSessionPrint(record, 'convention')} title="Convention PDF"><FileText size={15} /></button></>}{collection === 'invoices' && record.type === 'Facture' && <button className="icon-button" onClick={() => setPaymentForm({ invoice_id: record.id, invoice: record, amount: Math.max(0, Number(record.amount || 0) - payments.filter((item) => item.invoice_id === record.id).reduce((sum, item) => sum + Number(item.amount || 0), 0)), method: 'Virement', reference: '' })} title="Enregistrer un paiement"><CircleDollarSign size={15} /></button>}<button className="icon-button danger" onClick={() => remove(record)} title="Supprimer"><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={config.icon} title={`Aucun ${config.singular}`} detail="Les enregistrements créés seront conservés dans Supabase." action={<button className="btn btn-primary btn-sm" onClick={() => setForm({ ...config.defaults })}><Plus size={15} /> Ajouter</button>} />}
    </section>
    {importOpen && <CsvImportModal
      title={collection === 'students' ? 'Importer des apprenants (CSV)' : 'Importer des entreprises (CSV)'}
      targetFields={collection === 'students'
        ? [['name', 'Nom complet', ['nom', 'prenom', 'stagiaire']], ['email', 'E-mail', ['mail']], ['phone', 'Téléphone', ['tel']], ['company', 'Entreprise', ['societe']], ['program', 'Formation'], ['funding', 'Financement']]
        : [['name', 'Raison sociale', ['entreprise', 'nom']], ['siret', 'SIRET'], ['opco_name', 'OPCO'], ['idcc_code', 'IDCC'], ['contact', 'Contact'], ['email', 'E-mail', ['mail']], ['phone', 'Téléphone', ['tel']], ['city', 'Ville']]}
      requiredKeys={['name']}
      dedupKey={collection === 'students' ? 'email' : 'siret'}
      existingValues={records.map(r => collection === 'students' ? r.email : r.siret)}
      onImport={row => addRecord(collection, { ...config.defaults, ...row })}
      onClose={() => setImportOpen(false)}
    />}
    {dedupOpen && <DuplicatesModal
      records={records}
      keyName={collection === 'students' ? 'email' : 'siret'}
      label={collection === 'students' ? 'e-mails' : 'SIRET'}
      onDelete={id => deleteRecord(collection, id)}
      onClose={() => setDedupOpen(false)}
    />}
    {interactionsTarget && <InteractionsModal
      title={`Échanges · ${interactionsTarget.name}`}
      contactId={collection === 'students' ? interactionsTarget.id : null}
      companyId={collection === 'companies' ? interactionsTarget.id : null}
      onClose={() => setInteractionsTarget(null)}
    />}
    {printDoc && <DocumentPrintModal kind={printDoc.kind} payload={printDoc.payload} onClose={() => setPrintDoc(null)} />}
    {form && <Modal title={form.id ? `Modifier ${config.singular}` : `Ajouter ${config.singular}`} subtitle="Les données sont enregistrées dans votre organisme Supabase." onClose={() => setForm(null)}><form className="workspace-form" onSubmit={submit}><div className="ops-form-grid">{config.fields.map(([key, label, type, options]) => <label className={`workspace-field ${type === 'textarea' ? 'wide' : ''}`} key={key}><span>{label}</span>{type === 'select' ? <select className="form-input" value={form[key] ?? ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })}>{options.map((option) => <option key={option}>{option}</option>)}</select> : type === 'program' ? <select className="form-input" value={form[key] ?? ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} required><option value="">Sélectionner un programme</option>{programs.map((program) => <option key={program.id} value={program.id}>{program.title}</option>)}</select> : type === 'trainer' ? <select className="form-input" value={form[key] ?? ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })}><option value="">À affecter</option>{trainers.map((trainer) => <option key={trainer.id} value={trainer.id}>{trainer.name}</option>)}</select> : type === 'textarea' ? <textarea className="form-input" rows="4" value={form[key] ?? ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /> : <input className="form-input" type={type === 'tags' ? 'text' : type} min={type === 'number' ? 0 : undefined} value={form[key] ?? ''} onChange={(event) => setForm({ ...form, [key]: type === 'number' ? Number(event.target.value) : event.target.value })} required={['name', 'title', 'reference'].includes(key)} />}</label>)}</div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Annuler</button><button className="btn btn-primary" disabled={saving}>{saving ? <Loader2 className="spin" size={16} /> : <Check size={16} />} Enregistrer</button></div></form></Modal>}
    {paymentForm && <Modal title="Enregistrer un règlement" subtitle={`${paymentForm.invoice.reference} · ${paymentForm.invoice.customer}`} onClose={() => setPaymentForm(null)}><form className="workspace-form" onSubmit={async (event) => { event.preventDefault(); setSaving(true); const result = await addRecord('payments', { invoice_id: paymentForm.invoice_id, amount: paymentForm.amount, method: paymentForm.method, reference: paymentForm.reference }); if (!result.error) { const alreadyPaid = payments.filter((item) => item.invoice_id === paymentForm.invoice_id).reduce((sum, item) => sum + Number(item.amount || 0), 0); if (alreadyPaid + Number(paymentForm.amount) >= Number(paymentForm.invoice.amount)) await updateRecord('invoices', paymentForm.invoice_id, { status: 'Payée' }); await logActivity(null, `Paiement enregistré : ${paymentForm.invoice.reference}`); setPaymentForm(null) } setSaving(false) }}><div className="ops-form-grid"><label className="workspace-field"><span>Montant</span><input className="form-input" type="number" min="0.01" step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} required /></label><label className="workspace-field"><span>Moyen de paiement</span><select className="form-input" value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}><option>Virement</option><option>Carte</option><option>Chèque</option><option>Espèces</option><option>Prélèvement</option></select></label><label className="workspace-field wide"><span>Référence du règlement</span><input className="form-input" value={paymentForm.reference} onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })} /></label></div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setPaymentForm(null)}>Annuler</button><button className="btn btn-primary" disabled={saving}><Check size={16} /> Enregistrer le paiement</button></div></form></Modal>}
    {rosterSession && <Modal title={`Inscriptions · ${rosterSession.title}`} subtitle={rosterSession.program_id ? 'Cliquez sur un apprenant pour l’inscrire ou le retirer.' : 'Affectez d’abord un programme à la session.'} onClose={() => setRosterSession(null)}><div className="ops-roster-list">{students.filter((student) => !student.archived_at).map((student) => { const enrollment = enrollments.find((item) => item.session_id === rosterSession.id && item.contact_id === student.id); return <button key={student.id} disabled={!rosterSession.program_id} onClick={async () => { if (enrollment) await deleteRecord('enrollments', enrollment.id); else await addRecord('enrollments', { contact_id: student.id, program_id: rosterSession.program_id, session_id: rosterSession.id, status: 'Inscrit', progress: 0 }) }}><span className={enrollment ? 'checked' : ''}>{enrollment && <Check size={13} />}</span><div><strong>{student.name}</strong><small>{student.email} · {student.enrollment_status}</small></div></button> })}</div>{!students.length && <EmptyState icon={Users} title="Aucun apprenant" detail="Créez d’abord les profils à inscrire dans cette session." />}</Modal>}
  </div>
}

function ProgramsPage() {
  const { programs, modules, lessons, addRecord, updateRecord, deleteRecord, logActivity } = useApp()
  const [programForm, setProgramForm] = useState(null)
  const [selected, setSelected] = useState(null)
  const [moduleForm, setModuleForm] = useState(null)
  const [lessonForm, setLessonForm] = useState(null)
  const save = async (collection, form, close) => {
    const result = form.id ? await updateRecord(collection, form.id, form) : await addRecord(collection, form)
    if (!result.error) { await logActivity(null, `${form.id ? 'Mise à jour' : 'Création'} LMS : ${form.title}`); close(null) }
  }
  const programModules = modules.filter((module) => module.program_id === selected?.id).sort((a, b) => a.position - b.position)
  return <div className="workspace-page ops-page"><PageHeader title="Formations & LMS" subtitle="Créez des programmes structurés en modules et leçons, avec des objectifs et critères de réussite." action={<button className="btn btn-primary" onClick={() => setProgramForm({ title: '', category: '', duration: 1, format: 'Présentiel', description: '', objectives: '', completion_criteria: '', price: 0, published: false, color: '#6d5dfc' })}><Plus size={16} /> Nouveau programme</button>} /><DataNotice />
    <div className="ops-program-grid">{programs.map((program) => <article className="workspace-card ops-program" key={program.id}><span className="ops-program-color" style={{ background: program.color }} /><div><Status>{program.published ? 'Publié' : 'Brouillon'}</Status><h2>{program.title}</h2><p>{program.description || 'Aucune description renseignée.'}</p><div className="ops-program-meta"><span>{program.duration} h</span><span>{program.format}</span><span>{money(program.price)}</span><span>{modules.filter((item) => item.program_id === program.id).length} modules</span></div></div><footer><button className="btn btn-secondary btn-sm" onClick={() => setProgramForm({ ...program })}><Edit3 size={14} /> Modifier</button><button className="btn btn-primary btn-sm" onClick={() => setSelected(program)}><BookOpen size={14} /> Contenu LMS</button></footer></article>)}</div>
    {!programs.length && <section className="workspace-card"><EmptyState icon={BookOpen} title="Aucun programme" detail="Créez votre premier programme puis ajoutez ses modules et leçons." /></section>}
    {programForm && <Modal title={programForm.id ? 'Modifier le programme' : 'Nouveau programme'} onClose={() => setProgramForm(null)}><form className="workspace-form" onSubmit={(event) => { event.preventDefault(); save('programs', programForm, setProgramForm) }}><div className="ops-form-grid"><label className="workspace-field"><span>Titre</span><input className="form-input" value={programForm.title} onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })} required /></label><label className="workspace-field"><span>Catégorie</span><input className="form-input" value={programForm.category || ''} onChange={(e) => setProgramForm({ ...programForm, category: e.target.value })} /></label><label className="workspace-field"><span>Durée (h)</span><input className="form-input" type="number" min="1" value={programForm.duration} onChange={(e) => setProgramForm({ ...programForm, duration: Number(e.target.value) })} /></label><label className="workspace-field"><span>Modalité</span><select className="form-input" value={programForm.format} onChange={(e) => setProgramForm({ ...programForm, format: e.target.value })}><option>Présentiel</option><option>Distanciel</option><option>Hybride</option></select></label><label className="workspace-field"><span>Prix</span><input className="form-input" type="number" min="0" value={programForm.price} onChange={(e) => setProgramForm({ ...programForm, price: Number(e.target.value) })} /></label><label className="workspace-field"><span>Publication</span><select className="form-input" value={programForm.published ? 'Publié' : 'Brouillon'} onChange={(e) => setProgramForm({ ...programForm, published: e.target.value === 'Publié' })}><option>Brouillon</option><option>Publié</option></select></label><label className="workspace-field wide"><span>Description</span><textarea className="form-input" rows="3" value={programForm.description || ''} onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })} /></label><label className="workspace-field wide"><span>Objectifs pédagogiques</span><textarea className="form-input" rows="3" value={programForm.objectives || ''} onChange={(e) => setProgramForm({ ...programForm, objectives: e.target.value })} /></label><label className="workspace-field wide"><span>Critères de réussite</span><textarea className="form-input" rows="3" value={programForm.completion_criteria || ''} onChange={(e) => setProgramForm({ ...programForm, completion_criteria: e.target.value })} /></label></div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setProgramForm(null)}>Annuler</button><button className="btn btn-primary">Enregistrer</button></div></form></Modal>}
    {selected && <Modal title={selected.title} subtitle="Structure pédagogique du programme" onClose={() => setSelected(null)}><div className="ops-lms-actions"><button className="btn btn-primary btn-sm" onClick={() => setModuleForm({ program_id: selected.id, title: '', description: '', position: programModules.length + 1 })}><Plus size={14} /> Module</button></div><div className="ops-module-list">{programModules.map((module) => <section key={module.id}><div className="ops-module-head"><span>{module.position}</span><div><strong>{module.title}</strong><small>{module.description}</small></div><button className="btn btn-secondary btn-sm" onClick={() => setLessonForm({ module_id: module.id, title: '', content: '', resource_type: 'Texte', resource_url: '', duration_minutes: 0, position: lessons.filter((item) => item.module_id === module.id).length + 1, published: false })}><Plus size={13} /> Leçon</button><button className="icon-button danger" onClick={() => window.confirm('Supprimer ce module et ses leçons ?') && deleteRecord('modules', module.id)}><Trash2 size={14} /></button></div>{lessons.filter((lesson) => lesson.module_id === module.id).sort((a, b) => a.position - b.position).map((lesson) => <div className="ops-lesson" key={lesson.id}><BookOpen size={14} /><span><strong>{lesson.title}</strong><small>{lesson.resource_type} · {lesson.duration_minutes} min</small></span><Status>{lesson.published ? 'Publié' : 'Brouillon'}</Status><button className="icon-button danger" onClick={() => window.confirm('Supprimer cette leçon ?') && deleteRecord('lessons', lesson.id)}><Trash2 size={13} /></button></div>)}</section>)}</div>{!programModules.length && <EmptyState icon={BookOpen} title="Aucun module" detail="Ajoutez un module pour commencer à structurer le cours." />}</Modal>}
    {moduleForm && <Modal title="Nouveau module" onClose={() => setModuleForm(null)}><form className="workspace-form" onSubmit={(e) => { e.preventDefault(); save('modules', moduleForm, setModuleForm) }}><label className="workspace-field"><span>Titre</span><input className="form-input" value={moduleForm.title} onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })} required /></label><label className="workspace-field"><span>Description</span><textarea className="form-input" value={moduleForm.description} onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })} /></label><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModuleForm(null)}>Annuler</button><button className="btn btn-primary">Créer</button></div></form></Modal>}
    {lessonForm && <Modal title="Nouvelle leçon" onClose={() => setLessonForm(null)}><form className="workspace-form" onSubmit={(e) => { e.preventDefault(); save('lessons', lessonForm, setLessonForm) }}><div className="ops-form-grid"><label className="workspace-field"><span>Titre</span><input className="form-input" value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} required /></label><label className="workspace-field"><span>Type de ressource</span><select className="form-input" value={lessonForm.resource_type} onChange={(e) => setLessonForm({ ...lessonForm, resource_type: e.target.value })}><option>Texte</option><option>PDF</option><option>Vidéo</option><option>Lien</option></select></label><label className="workspace-field"><span>URL de ressource</span><input className="form-input" value={lessonForm.resource_url} onChange={(e) => setLessonForm({ ...lessonForm, resource_url: e.target.value })} /></label><label className="workspace-field"><span>Durée (minutes)</span><input className="form-input" type="number" min="0" value={lessonForm.duration_minutes} onChange={(e) => setLessonForm({ ...lessonForm, duration_minutes: Number(e.target.value) })} /></label><label className="workspace-field wide"><span>Contenu</span><textarea className="form-input" rows="6" value={lessonForm.content} onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })} /></label></div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setLessonForm(null)}>Annuler</button><button className="btn btn-primary">Créer</button></div></form></Modal>}
  </div>
}

function AttendancePage() {
  const { sessions, students, enrollments, attendance, addRecord, updateRecord } = useApp()
  const [sessionId, setSessionId] = useState(sessions[0]?.id || '')
  const [day, setDay] = useState(TODAY_ISO)
  const [period, setPeriod] = useState('Journée')
  const enrolledIds = enrollments.filter((item) => item.session_id === sessionId).map((item) => item.contact_id)
  const roster = students.filter((student) => enrolledIds.includes(student.id))
  const mark = async (contactId, status) => {
    const current = attendance.find((record) => record.session_id === sessionId && record.contact_id === contactId && record.attendance_date === day && record.period === period)
    if (current) await updateRecord('attendance', current.id, { ...current, status })
    else await addRecord('attendance', { session_id: sessionId, contact_id: contactId, attendance_date: day, period, status })
  }
  return <div className="workspace-page ops-page"><PageHeader title="Émargement & présence" subtitle="Enregistrez les présences par session, date et demi-journée." /><DataNotice /><section className="workspace-card"><div className="ops-attendance-controls"><label className="workspace-field"><span>Session</span><select className="form-input" value={sessionId} onChange={(e) => setSessionId(e.target.value)}><option value="">Sélectionner</option>{sessions.map((session) => <option value={session.id} key={session.id}>{session.title}</option>)}</select></label><label className="workspace-field"><span>Date</span><input className="form-input" type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label><label className="workspace-field"><span>Période</span><select className="form-input" value={period} onChange={(e) => setPeriod(e.target.value)}><option>Journée</option><option>Matin</option><option>Après-midi</option></select></label></div>{roster.length ? <div className="workspace-table-wrap"><table className="workspace-table ops-table"><thead><tr><th>Apprenant</th><th>Statut enregistré</th><th>Marquer</th></tr></thead><tbody>{roster.map((student) => { const current = attendance.find((record) => record.session_id === sessionId && record.contact_id === student.id && record.attendance_date === day && record.period === period); return <tr key={student.id}><td><strong>{student.name}</strong><small className="ops-cell-subtitle">{student.email}</small></td><td><Status>{current?.status || 'Non renseigné'}</Status></td><td><div className="ops-attendance-actions">{['Présent', 'Absent', 'Retard', 'Excusé'].map((status) => <button className={`btn btn-sm ${current?.status === status ? 'btn-primary' : 'btn-secondary'}`} onClick={() => mark(student.id, status)} key={status}>{status}</button>)}</div></td></tr> })}</tbody></table></div> : <EmptyState icon={ClipboardCheck} title="Aucun apprenant inscrit" detail="Affectez des apprenants à cette session via les inscriptions avant de réaliser l’émargement." />}</section></div>
}

function DocumentsPage() {
  const { user } = useAuth()
  const { documents, addRecord, deleteRecord } = useApp()
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const upload = async (file) => {
    if (!file || !user?.organizationId) return
    setUploading(true)
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-')
    const path = `${user.organizationId}/library/${crypto.randomUUID()}-${safeName}`
    const { error } = await supabase.storage.from('training-documents').upload(path, file)
    if (!error) await addRecord('documents', { owner_type: 'organization', category: 'Administratif', name: file.name, storage_path: path, mime_type: file.type, size_bytes: file.size, status: 'Disponible', created_by: user.id })
    setUploading(false)
  }
  const download = async (document) => {
    const { data, error } = await supabase.storage.from('training-documents').createSignedUrl(document.storage_path, 60)
    if (!error) window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }
  return <div className="workspace-page ops-page"><PageHeader title="Documents sécurisés" subtitle="Les fichiers sont conservés dans un bucket privé et ouverts par lien signé temporaire." action={<><input ref={inputRef} type="file" hidden onChange={(e) => upload(e.target.files?.[0])} /><button className="btn btn-primary" onClick={() => inputRef.current?.click()} disabled={uploading}>{uploading ? <Loader2 className="spin" size={16} /> : <Upload size={16} />} Ajouter un document</button></>} /><DataNotice /><section className="workspace-card">{documents.length ? <div className="workspace-table-wrap"><table className="workspace-table ops-table"><thead><tr><th>Nom</th><th>Catégorie</th><th>Statut</th><th>Ajouté le</th><th>Actions</th></tr></thead><tbody>{documents.map((document) => <tr key={document.id}><td><strong>{document.name}</strong></td><td>{document.category}</td><td><Status>{document.status}</Status></td><td>{dateLabel(document.created_at)}</td><td><div className="ops-row-actions"><button className="icon-button" onClick={() => download(document)}><Download size={15} /></button><button className="icon-button danger" onClick={() => window.confirm('Supprimer la référence du document ?') && deleteRecord('documents', document.id)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={FileText} title="Aucun document" detail="Ajoutez un fichier PDF, une convention ou un justificatif." />}</section></div>
}

function AlertsPage() {
  const { alerts, resolveAlert } = useApp()
  return <div className="workspace-page ops-page"><PageHeader title="Alertes & échéances" subtitle="Traitez les anomalies opérationnelles et obligations à venir." /><DataNotice /><section className="workspace-card">{alerts.length ? <div className="admin-alert-list">{alerts.map((alert) => <article key={alert.id}><span><AlertTriangle size={18} /></span><div><Status>{alert.level}</Status><h3>{alert.title}</h3><p>{alert.detail || alert.module}</p></div><small>{dateLabel(alert.dueDate || alert.created_at)}</small>{!alert.resolved && <button className="btn btn-secondary btn-sm" onClick={() => resolveAlert(alert.id)}><Check size={14} /> Traiter</button>}</article>)}</div> : <EmptyState icon={Check} title="Aucune alerte" detail="Les alertes automatiques et manuelles apparaîtront ici." />}</section></div>
}

function AuditPage() {
  const { audit, complianceAudit } = useApp()
  const entries = [...audit, ...complianceAudit].sort((a, b) => String(b.at || b.created_at).localeCompare(String(a.at || a.created_at)))
  return <div className="workspace-page ops-page"><PageHeader title="Journal d’activité" subtitle="Historique des opérations enregistrées par l’application." /><DataNotice /><section className="workspace-card">{entries.length ? <div className="workspace-table-wrap"><table className="workspace-table ops-table"><thead><tr><th>Date</th><th>Action</th><th>Acteur</th></tr></thead><tbody>{entries.map((entry) => <tr key={entry.id}><td>{dateLabel(entry.at || entry.created_at)}</td><td><strong>{entry.action}</strong></td><td>{entry.actor || entry.actor_name || 'Système'}</td></tr>)}</tbody></table></div> : <EmptyState title="Aucune activité" detail="Les opérations importantes seront enregistrées ici." />}</section></div>
}

export default function OperationsPage({ page, onNavigate }) {
  if (page === 'dashboard') return <AnalyticsDashboard onNavigate={onNavigate} />
  if (page === 'pipeline') return <EntityPage collection="opportunities" />
  if (page === 'students') return <EntityPage collection="students" />
  if (page === 'companies') return <EntityPage collection="companies" />
  if (page === 'trainers') return <EntityPage collection="trainers" />
  if (page === 'sessions') return <EntityPage collection="sessions" />
  if (page === 'billing') return <EntityPage collection="invoices" />
  if (page === 'programs') return <ProgramsPage />
  if (page === 'attendance') return <AttendancePage />
  if (page === 'documents') return <DocumentsPage />
  if (page === 'alerts') return <AlertsPage />
  if (page === 'audit') return <AuditPage />
  return null
}
