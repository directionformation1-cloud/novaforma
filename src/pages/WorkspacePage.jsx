import { useEffect, useRef, useState } from 'react'
import { useApp, useAuth } from '../context'
import { supabase } from '../supabaseClient'
import { STEP_BY_KEY, STEP_DEFINITIONS } from '../workflow'
import OperationsPage from './OperationsPage'
import SuitePage, { SUITE_PAGES } from './SuitePage'
import { CatalogRequestsPage, TeamPage } from './TeamAndInvitations'
import { canAccessPage, ROLE_LABELS } from '../permissions'
import {
  AlertTriangle, ArrowRight, Building2, CalendarClock, Check,
  CheckCircle2, ChevronRight, CircleDashed, Download, ExternalLink,
  FileCheck2, FileText, Filter, FolderOpen, Mail, MoreHorizontal,
  Plus, RefreshCw, Search, ShieldCheck, Upload, UserCheck, UserRoundCog, UserX, X,
} from 'lucide-react'

const shortDate = (value) => value ? new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)) : 'À planifier'

const PAGE_META = {
  dashboard: ['Tableau de bord', 'Pilotez tous les centres et leurs démarches.'],
  centers: ['Centres accompagnés', 'Créez et organisez les dossiers de vos clients.'],
  deadlines: ['Échéances', 'Les actions et renouvellements à anticiper.'],
  documents: ['Documents', 'Toutes les pièces du centre actif, classées par démarche.'],
  audit: ["Journal d’activité", 'Historique des actions réalisées par l’administration.'],
  'account-requests': ['Demandes de comptes', 'Acceptez ou refusez les nouveaux accès à la plateforme.'],
  settings: ['Paramètres', 'Configurez le cabinet et les préférences administrateur.'],
}

function PageHeader({ page, title, subtitle, action, secondary }) {
  const meta = PAGE_META[page] || [title, subtitle]
  return <div className="workspace-page-header"><div><span className="workspace-kicker">NOVAFORMA · ADMINISTRATION</span><h1>{title || meta[0]}</h1><p>{subtitle || meta[1]}</p></div><div className="page-actions">{secondary}{action}</div></div>
}

function Status({ children }) {
  const tone = children === 'Terminé' || children === 'Validé' ? 'success' : children === 'En cours' || children === 'À vérifier' ? 'warning' : children === 'Bloqué' || children === 'Important' || children === 'Refusé' ? 'danger' : 'muted'
  return <span className={`status-pill ${tone}`}>{children}</span>
}

function Modal({ title, subtitle, children, onClose }) {
  return <div className="modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="workspace-modal"><div className="workspace-modal-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose}><X size={18} /></button></div>{children}</div></div>
}

function Field({ label, children }) {
  return <label className="workspace-field"><span>{label}</span>{children}</label>
}

function Metric({ icon: Icon, label, value, detail, color }) {
  return <article className="metric-card" style={{ '--metric-color': color }}><div className="metric-card-head"><span><Icon size={19} /></span><MoreHorizontal size={17} /></div><strong>{value}</strong><p>{label}</p><small>{detail}</small></article>
}

function CenterProgress({ centerId, compact = false }) {
  const { centerProgress } = useApp()
  const progress = centerProgress(centerId)
  return <div className={`center-progress ${compact ? 'compact' : ''}`}><span><i style={{ width: `${progress}%` }} /></span><b>{progress} %</b></div>
}

function DashboardPage({ onNavigate }) {
  const { centers, steps, alerts, stats, selectCenter, centerProgress } = useApp()
  const openAlerts = alerts.filter((alert) => !alert.resolved)
  const deadlines = steps.filter((step) => step.deadline && step.status !== 'Terminé').sort((a, b) => new Date(a.deadline) - new Date(b.deadline)).slice(0, 5)

  return <div className="workspace-page">
    <PageHeader page="dashboard" action={<button className="btn btn-primary" onClick={() => onNavigate('centers')}><Plus size={16} /> Nouveau centre</button>} />
    {openAlerts.length > 0 && <button className="priority-banner" onClick={() => onNavigate('deadlines')}><span><AlertTriangle size={19} /></span><div><strong>{openAlerts.length} dossier{openAlerts.length > 1 ? 's' : ''} demande{openAlerts.length === 1 ? '' : 'nt'} votre attention</strong><p>{openAlerts[0].title} · {openAlerts[0].detail}</p></div><ArrowRight size={18} /></button>}

    <div className="metric-grid">
      <Metric icon={Building2} label="Centres accompagnés" value={stats.centers} detail="dossiers administratifs actifs" color="#6d5dfc" />
      <Metric icon={CircleDashed} label="Démarches en cours" value={stats.activeDossiers} detail="sur les 7 étapes réglementaires" color="#ff7a59" />
      <Metric icon={CalendarClock} label="Échéances planifiées" value={stats.deadlines} detail="à suivre dans le calendrier" color="#f5b942" />
      <Metric icon={ShieldCheck} label="Progression moyenne" value={`${stats.averageProgress} %`} detail="tous centres confondus" color="#23b5a9" />
    </div>

    <div className="admin-dashboard-grid">
      <section className="workspace-card admin-centers-panel">
        <div className="card-title"><div><span>PORTEFEUILLE</span><h2>Avancement des centres</h2></div><button className="text-button" onClick={() => onNavigate('centers')}>Tous les centres <ChevronRight size={15} /></button></div>
        <div className="center-dashboard-list">{centers.map((center) => { const centerSteps = steps.filter((step) => step.centerId === center.id); const currentStep = centerSteps.find((step) => step.status === 'En cours') || centerSteps.find((step) => step.status !== 'Terminé'); return <button key={center.id} onClick={() => { selectCenter(center.id); onNavigate(currentStep?.key || 'compliance') }}><span className="center-monogram">{center.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</span><span className="center-dashboard-copy"><strong>{center.name}</strong><small>{center.city} · {currentStep ? STEP_BY_KEY[currentStep.key].shortTitle : 'Parcours terminé'}</small><CenterProgress centerId={center.id} compact /></span><span className="center-progress-value">{centerProgress(center.id)} %</span><ChevronRight size={16} /></button> })}</div>
      </section>

      <section className="workspace-card">
        <div className="card-title"><div><span>CALENDRIER</span><h2>Prochaines échéances</h2></div><button className="icon-button" onClick={() => onNavigate('deadlines')}><CalendarClock size={17} /></button></div>
        <div className="deadline-list">{deadlines.length ? deadlines.map((step) => { const center = centers.find((item) => item.id === step.centerId); return <button key={step.id} onClick={() => { selectCenter(step.centerId); onNavigate(step.key) }}><span className="deadline-date"><b>{new Date(step.deadline).getDate()}</b>{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(step.deadline))}</span><span><strong>{STEP_BY_KEY[step.key].shortTitle}</strong><small>{center?.name}</small></span><Status>{step.status}</Status></button> }) : <div className="mini-empty"><CheckCircle2 size={22} /><span>Aucune échéance planifiée</span></div>}</div>
      </section>
    </div>

    <section className="workspace-card global-journey-panel">
      <div className="card-title"><div><span>PARCOURS TYPE</span><h2>Les 7 démarches d’un centre</h2></div></div>
      <div className="global-journey">{STEP_DEFINITIONS.map((definition) => <button key={definition.key} style={{ '--step-color': definition.color }} onClick={() => onNavigate(definition.key)}><span>{definition.order}</span><div><strong>{definition.shortTitle}</strong><small>{definition.eyebrow}</small></div><ChevronRight size={15} /></button>)}</div>
    </section>
  </div>
}

function CentersPage({ onNavigate }) {
  const { centers, steps, selectedCenterId, selectCenter, addCenter } = useApp()
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ name: '', legalName: '', legalForm: 'SASU', siret: '', city: '', contactName: '', contactEmail: '', phone: '', assignedTo: '' })
  const filtered = centers.filter((center) => Object.values(center).join(' ').toLowerCase().includes(search.toLowerCase()))
  const submit = (event) => { event.preventDefault(); addCenter(form); setModal(false); setForm({ name: '', legalName: '', legalForm: 'SASU', siret: '', city: '', contactName: '', contactEmail: '', phone: '', assignedTo: '' }); onNavigate('company') }

  return <div className="workspace-page">
    <PageHeader page="centers" action={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Ajouter un centre</button>} />
    <div className="table-toolbar"><div className="table-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un centre, un contact, une ville…" /></div><button className="btn btn-secondary btn-sm"><Filter size={15} /> Filtres</button><span>{filtered.length} centre{filtered.length > 1 ? 's' : ''}</span></div>
    <div className="admin-center-grid">{filtered.map((center) => { const centerSteps = steps.filter((step) => step.centerId === center.id); const currentStep = centerSteps.find((step) => step.status === 'En cours') || centerSteps.find((step) => step.status !== 'Terminé'); return <article className={`admin-center-card ${selectedCenterId === center.id ? 'selected' : ''}`} key={center.id}><div className="admin-center-card-head"><span className="center-monogram">{center.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</span><Status>{currentStep ? currentStep.status : 'Terminé'}</Status></div><h2>{center.name}</h2><p>{center.legalName} · {center.legalForm}</p><div className="center-contact-lines"><span><Building2 size={14} /> {center.city} · {center.siret || 'SIRET à renseigner'}</span><span><Mail size={14} /> {center.contactName} · {center.contactEmail}</span></div><div className="center-current-step"><small>ÉTAPE ACTUELLE</small><strong>{currentStep ? `${STEP_BY_KEY[currentStep.key].order}. ${STEP_BY_KEY[currentStep.key].shortTitle}` : 'Parcours terminé'}</strong></div><CenterProgress centerId={center.id} /><footer><button className="btn btn-secondary btn-sm" onClick={() => { selectCenter(center.id); onNavigate('dashboard') }}>Vue d’ensemble</button><button className="text-button" onClick={() => { selectCenter(center.id); onNavigate(currentStep?.key || 'compliance') }}>Ouvrir le dossier <ArrowRight size={14} /></button></footer></article> })}</div>
    {modal && <Modal title="Ajouter un centre" subtitle="Un parcours en 7 étapes sera créé automatiquement." onClose={() => setModal(false)}><form className="workspace-form" onSubmit={submit}><div className="form-grid"><Field label="Nom du centre"><input className="form-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field><Field label="Raison sociale"><input className="form-input" value={form.legalName} onChange={(event) => setForm({ ...form, legalName: event.target.value })} required /></Field></div><div className="form-grid"><Field label="Forme juridique"><select className="form-input" value={form.legalForm} onChange={(event) => setForm({ ...form, legalForm: event.target.value })}><option>SASU</option><option>SAS</option><option>EURL</option><option>SARL</option><option>Association</option><option>EI</option></select></Field><Field label="SIRET"><input className="form-input" value={form.siret} onChange={(event) => setForm({ ...form, siret: event.target.value })} /></Field></div><div className="form-grid"><Field label="Ville"><input className="form-input" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></Field><Field label="Responsable du dossier"><input className="form-input" value={form.assignedTo} onChange={(event) => setForm({ ...form, assignedTo: event.target.value })} /></Field></div><div className="form-grid"><Field label="Contact client"><input className="form-input" value={form.contactName} onChange={(event) => setForm({ ...form, contactName: event.target.value })} required /></Field><Field label="E-mail"><input className="form-input" type="email" value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} required /></Field></div><Field label="Téléphone"><input className="form-input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button><button className="btn btn-primary">Créer le dossier</button></div></form></Modal>}
  </div>
}

function StepPage({ stepKey }) {
  const { selectedCenter, selectedSteps, updateCenter, updateStep, toggleTask, addDocument, updateDocument } = useApp()
  const fileInput = useRef(null)
  const definition = STEP_BY_KEY[stepKey]
  const step = selectedSteps.find((item) => item.key === stepKey)
  if (!selectedCenter || !step) return <div className="workspace-page"><div className="empty-state"><Building2 size={24} /><h2>Sélectionnez un centre</h2><p>Choisissez un centre accompagné avant d’ouvrir cette démarche.</p></div></div>

  const completed = step.tasks.filter((task) => task.done).length
  const progress = Math.round((completed / step.tasks.length) * 100)
  const markComplete = () => updateStep(selectedCenter.id, stepKey, { tasks: step.tasks.map((task) => ({ ...task, done: true })), status: 'Terminé' })
  const handleFile = (event) => { const file = event.target.files?.[0]; if (file) addDocument(selectedCenter.id, stepKey, file); event.target.value = '' }

  return <div className="workspace-page">
    <PageHeader title={`${definition.order}. ${definition.title}`} subtitle={`${selectedCenter.name} · ${definition.description}`} action={<button className="btn btn-primary" onClick={markComplete}><CheckCircle2 size={16} /> Marquer comme terminé</button>} secondary={<a className="btn btn-secondary" href={definition.officialUrl} target="_blank" rel="noreferrer">Source officielle <ExternalLink size={15} /></a>} />
    <div className="step-overview-card" style={{ '--step-color': definition.color }}><div><span>{definition.eyebrow}</span><h2>{definition.shortTitle}</h2><p>{completed} action{completed > 1 ? 's' : ''} terminée{completed > 1 ? 's' : ''} sur {step.tasks.length}</p></div><div className="step-progress-ring" style={{ '--progress': progress }}><strong>{progress}<small>%</small></strong></div><div className="step-control-grid"><Field label="Statut"><select className="form-input" value={step.status} onChange={(event) => updateStep(selectedCenter.id, stepKey, { status: event.target.value })}><option>À démarrer</option><option>En cours</option><option>Bloqué</option><option>Terminé</option></select></Field><Field label="Échéance"><input className="form-input" type="date" value={step.deadline} onChange={(event) => updateStep(selectedCenter.id, stepKey, { deadline: event.target.value })} /></Field></div></div>

    <div className="step-page-grid">
      <section className="workspace-card step-checklist-panel"><div className="card-title"><div><span>CHECKLIST ADMINISTRATIVE</span><h2>Actions à réaliser</h2></div><b>{completed} / {step.tasks.length}</b></div><div className="step-task-list">{step.tasks.map((task, index) => <label className={task.done ? 'done' : ''} key={task.id}><button onClick={() => toggleTask(selectedCenter.id, stepKey, task.id)}>{task.done ? <Check size={15} /> : <span>{index + 1}</span>}</button><span>{task.label}</span></label>)}</div></section>

      <aside className="step-side-column">
        <section className="workspace-card center-identity-card"><div className="card-title"><div><span>CENTRE ACTIF</span><h2>{selectedCenter.name}</h2></div><Building2 size={19} /></div><dl><div><dt>Raison sociale</dt><dd>{selectedCenter.legalName}</dd></div><div><dt>SIRET</dt><dd>{selectedCenter.siret || 'À renseigner'}</dd></div><div><dt>NDA</dt><dd>{selectedCenter.nda || 'Non attribué'}</dd></div><div><dt>UAI</dt><dd>{selectedCenter.uai || 'Non attribué'}</dd></div><div><dt>Contact</dt><dd>{selectedCenter.contactName}</dd></div></dl>{stepKey === 'nda' && <Field label="Numéro NDA"><input className="form-input" value={selectedCenter.nda} onChange={(event) => updateCenter(selectedCenter.id, { nda: event.target.value })} placeholder="11 chiffres" /></Field>}{stepKey === 'uai' && <Field label="Numéro UAI"><input className="form-input" value={selectedCenter.uai} onChange={(event) => updateCenter(selectedCenter.id, { uai: event.target.value })} placeholder="7 chiffres + 1 lettre" /></Field>}</section>
        <section className="workspace-card admin-note-card"><div className="card-title"><div><span>NOTE INTERNE</span><h2>Suivi du dossier</h2></div></div><textarea value={step.notes} onChange={(event) => updateStep(selectedCenter.id, stepKey, { notes: event.target.value })} placeholder="Décisions, relances, points de vigilance…" /></section>
      </aside>
    </div>

    <section className="workspace-card step-documents-panel"><div className="card-title"><div><span>PIÈCES DU DOSSIER</span><h2>Documents attendus</h2></div><button className="btn btn-secondary btn-sm" onClick={() => fileInput.current?.click()}><Upload size={15} /> Ajouter un document</button><input ref={fileInput} type="file" hidden onChange={handleFile} /></div><div className="required-docs-list">{definition.documents.map((name) => { const document = step.documents.find((item) => item.name.toLowerCase().includes(name.toLowerCase().split(' ')[0])); return <div className={document ? 'uploaded' : ''} key={name}><span>{document ? <FileCheck2 size={18} /> : <FileText size={18} />}</span><div><strong>{name}</strong><small>{document ? `${document.name} · ajouté le ${shortDate(document.addedAt)}` : 'Document manquant'}</small></div>{document ? <select value={document.status} onChange={(event) => updateDocument(selectedCenter.id, stepKey, document.id, { status: event.target.value })}><option>À vérifier</option><option>Validé</option><option>À remplacer</option></select> : <Status>Manquant</Status>}</div> })}</div>{step.documents.filter((document) => !definition.documents.some((name) => document.name.toLowerCase().includes(name.toLowerCase().split(' ')[0]))).map((document) => <div className="extra-document" key={document.id}><FileText size={17} /><span><strong>{document.name}</strong><small>Ajouté le {shortDate(document.addedAt)}</small></span><Status>{document.status}</Status></div>)}</section>
  </div>
}

function DeadlinesPage({ onNavigate }) {
  const { centers, steps, alerts, selectCenter, resolveAlert } = useApp()
  const scheduled = steps.filter((step) => step.deadline).sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
  const openAlerts = alerts.filter((alert) => !alert.resolved)
  return <div className="workspace-page"><PageHeader page="deadlines" />
    <div className="deadline-summary"><span><b>{scheduled.filter((step) => step.status !== 'Terminé').length}</b> échéances ouvertes</span><span><b>{openAlerts.length}</b> alertes actives</span><span><b>{scheduled.filter((step) => step.status === 'Terminé').length}</b> échéances clôturées</span></div>
    {openAlerts.length > 0 && <section className="workspace-card"><div className="card-title"><div><span>PRIORITÉS</span><h2>Alertes actives</h2></div></div><div className="admin-alert-list">{openAlerts.map((alert) => <article key={alert.id}><span><AlertTriangle size={18} /></span><div><Status>{alert.level}</Status><h3>{alert.title}</h3><p>{centers.find((center) => center.id === alert.centerId)?.name} · {alert.detail}</p></div><small>{shortDate(alert.dueDate)}</small><button className="btn btn-secondary btn-sm" onClick={() => resolveAlert(alert.id)}><Check size={14} /> Traiter</button></article>)}</div></section>}
    <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Date</th><th>Centre</th><th>Démarche</th><th>Statut</th><th /></tr></thead><tbody>{scheduled.map((step) => { const center = centers.find((item) => item.id === step.centerId); return <tr key={step.id}><td><strong>{shortDate(step.deadline)}</strong></td><td>{center?.name}</td><td>{STEP_BY_KEY[step.key].shortTitle}</td><td><Status>{step.status}</Status></td><td><button className="text-button" onClick={() => { selectCenter(step.centerId); onNavigate(step.key) }}>Ouvrir <ChevronRight size={14} /></button></td></tr> })}</tbody></table></div>
  </div>
}

function DocumentsPage({ onNavigate }) {
  const { selectedCenter, selectedSteps } = useApp()
  const [query, setQuery] = useState('')
  const documents = selectedSteps.flatMap((step) => step.documents.map((document) => ({ ...document, stepKey: step.key }))).filter((document) => document.name.toLowerCase().includes(query.toLowerCase()))
  return <div className="workspace-page"><PageHeader page="documents" subtitle={`${selectedCenter?.name || 'Aucun centre'} · ${documents.length} document${documents.length > 1 ? 's' : ''}`} />
    <div className="table-toolbar"><div className="table-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un document…" /></div><button className="btn btn-secondary btn-sm"><Filter size={15} /> Par étape</button></div>
    {documents.length ? <div className="document-library-grid">{documents.map((document) => <article key={document.id}><span><FileText size={21} /></span><div><Status>{document.status}</Status><h3>{document.name}</h3><p>{STEP_BY_KEY[document.stepKey].shortTitle} · ajouté le {shortDate(document.addedAt)}</p></div><button className="icon-button" onClick={() => onNavigate(document.stepKey)}><ChevronRight size={16} /></button></article>)}</div> : <div className="empty-state"><FolderOpen size={28} /><h2>Aucun document</h2><p>Ajoutez les premières pièces depuis une étape du parcours.</p></div>}
  </div>
}

function AuditPage() {
  const { audit, centers } = useApp()
  return <div className="workspace-page"><PageHeader page="audit" secondary={<button className="btn btn-secondary"><Download size={16} /> Exporter</button>} />
    <div className="audit-integrity"><ShieldCheck size={22} /><div><strong>Accès administrateur contrôlé</strong><p>Les actions fonctionnelles réalisées dans ce navigateur sont enregistrées dans ce journal.</p></div><Status>Actif</Status></div>
    <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Date et heure</th><th>Centre</th><th>Action</th><th>Administrateur</th></tr></thead><tbody>{audit.map((entry) => <tr key={entry.id}><td>{entry.at}</td><td>{centers.find((center) => center.id === entry.centerId)?.name || '—'}</td><td><strong>{entry.action}</strong></td><td>{entry.actor}</td></tr>)}</tbody></table></div>
  </div>
}

function AccountRequestsPage() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')

  const loadRequests = async () => {
    setLoading(true)
    setError('')
    const { data, error: loadError } = await supabase
      .from('account_requests')
      .select('*')
      .order('created_at', { ascending: false })
    if (loadError) setError(loadError.message)
    else setRequests(data || [])
    setLoading(false)
  }

  useEffect(() => { loadRequests() }, [])

  const approve = async (request) => {
    setBusyId(request.id)
    setError('')
    setSuccess('')
    const { error: approvalError } = await supabase.rpc('approve_account_request', { p_request_id: request.id })
    if (approvalError) setError(approvalError.message)
    else {
      await loadRequests()
      setSuccess(`La demande de ${request.full_name} a été acceptée. Le client peut maintenant se connecter.`)
    }
    setBusyId('')
  }

  // Keep the callback dependent on a nullable ID, not a property of the
  // initially null modal state (React Compiler may evaluate dependencies).
  const rejectingId = rejecting?.id
  const reject = async (event) => {
    event.preventDefault()
    if (!rejectingId) return
    setBusyId(rejectingId)
    setError('')
    const { error: rejectionError } = await supabase.rpc('reject_account_request', { p_request_id: rejectingId, p_reason: reason.trim() || null })
    if (rejectionError) setError(rejectionError.message)
    else {
      setRejecting(null)
      setReason('')
      await loadRequests()
    }
    setBusyId('')
  }

  if (!user?.isPlatformAdmin) return <div className="empty-state"><ShieldCheck size={28} /><h2>Accès réservé</h2><p>Seul un administrateur de la plateforme peut traiter les demandes de comptes.</p></div>

  const pending = requests.filter((request) => request.status === 'pending')
  const handled = requests.filter((request) => request.status !== 'pending')
  return <div className="workspace-page">
    <PageHeader page="account-requests" action={<button className="btn btn-secondary" onClick={loadRequests} disabled={loading}><RefreshCw size={16} /> Actualiser</button>} />
    {error && <div className="auth-error">{error}</div>}
    {success && <div className="auth-success" role="status">{success}</div>}
    <div className="account-request-summary"><article><strong>{pending.length}</strong><span>en attente</span></article><article><strong>{handled.filter((request) => request.status === 'approved').length}</strong><span>acceptées</span></article><article><strong>{handled.filter((request) => request.status === 'rejected').length}</strong><span>refusées</span></article></div>
    <section className="workspace-card account-requests-panel"><div className="card-title"><div><span>À TRAITER</span><h2>Nouvelles demandes</h2></div></div>
      {loading ? <p>Chargement des demandes…</p> : pending.length ? <div className="account-request-list">{pending.map((request) => <article key={request.id}><span className="center-monogram">{request.full_name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><div><h3>{request.full_name}</h3><p>{request.organization_name}</p><small>{request.email}{request.phone ? ` · ${request.phone}` : ''} · demandée le {shortDate(request.created_at)}</small></div><div className="account-request-actions"><button className="btn btn-secondary btn-sm" disabled={Boolean(busyId)} onClick={() => { setRejecting(request); setReason('') }}><UserX size={15} /> Refuser</button><button className="btn btn-primary btn-sm" disabled={Boolean(busyId)} onClick={() => approve(request)}><UserCheck size={15} /> {busyId === request.id ? 'Validation…' : 'Accepter'}</button></div></article>)}</div> : <div className="mini-empty"><UserCheck size={20} /><span>Aucune demande en attente.</span></div>}
    </section>
    <section className="workspace-card"><div className="card-title"><div><span>HISTORIQUE</span><h2>Demandes traitées</h2></div></div><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Demandeur</th><th>Organisme</th><th>Décision</th><th>Date</th></tr></thead><tbody>{handled.map((request) => <tr key={request.id}><td><strong>{request.full_name}</strong><br /><small>{request.email}</small></td><td>{request.organization_name}</td><td><Status>{request.status === 'approved' ? 'Validé' : 'Refusé'}</Status>{request.rejection_reason && <small className="request-reason">{request.rejection_reason}</small>}</td><td>{shortDate(request.reviewed_at)}</td></tr>)}</tbody></table></div>{!handled.length && <p>Aucune demande traitée pour le moment.</p>}</section>
    {rejecting && <Modal title="Refuser la demande" subtitle={`${rejecting.full_name} · ${rejecting.organization_name}`} onClose={() => setRejecting(null)}><form className="workspace-form" onSubmit={reject}><Field label="Motif du refus (facultatif)"><textarea className="form-input request-reason-input" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Expliquez brièvement la décision au demandeur." /></Field><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setRejecting(null)}>Annuler</button><button className="btn btn-primary" disabled={Boolean(busyId)}>Confirmer le refus</button></div></form></Modal>}
  </div>
}

function SettingsPage() {
  const { user } = useAuth()
  const { organizationSettings, addRecord, updateRecord } = useApp()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const persisted = organizationSettings[0]
  const [draft, setDraft] = useState(null)
  const settings = draft || {
    legal_name: persisted?.legal_name || user?.organization || '',
    email: persisted?.email || user?.email || '',
    phone: persisted?.phone || '',
  }
  const save = async () => {
    setError('')
    const result = persisted
      ? await updateRecord('organizationSettings', persisted.id, settings)
      : await addRecord('organizationSettings', settings)
    if (result.error) setError(result.error.message)
    else { setDraft(null); setSaved(true); setTimeout(() => setSaved(false), 1800) }
  }
  return <div className="workspace-page"><PageHeader page="settings" action={<button className="btn btn-primary" onClick={save}><Check size={16} /> {saved ? 'Enregistré' : 'Enregistrer'}</button>} />
    {error && <div className="auth-error" role="alert">{error}</div>}
    <div className="admin-settings-grid"><section className="workspace-card settings-panel"><h2>Organisation</h2><p>Ces informations sont enregistrées dans l’espace isolé de votre organisation.</p><Field label="Raison sociale"><input className="form-input" value={settings.legal_name} onChange={(event) => setDraft({ ...settings, legal_name: event.target.value })} /></Field><div className="form-grid"><Field label="E-mail"><input className="form-input" value={settings.email} onChange={(event) => setDraft({ ...settings, email: event.target.value })} /></Field><Field label="Téléphone"><input className="form-input" value={settings.phone} onChange={(event) => setDraft({ ...settings, phone: event.target.value })} /></Field></div></section><section className="workspace-card settings-panel"><h2>Sécurité</h2><p>Les autorisations sont vérifiées par les politiques RLS et le rôle d’organisation.</p><div className="admin-security-row"><span><UserRoundCog size={18} /></span><div><strong>{user?.name}</strong><small>{user?.email}</small></div><Status>{user?.role}</Status></div></section></div>
    <section className="no-payment-banner"><ShieldCheck size={22} /><div><strong>Aucun abonnement éditeur requis</strong><p>Les fonctions CRM, LMS, facturation et conformité de votre plateforme restent accessibles à l’administration sans offre payante.</p></div></section>
  </div>
}

export default function WorkspacePage({ page, onNavigate }) {
  const { user } = useAuth()
  if (!canAccessPage(user?.role, page)) return <div className="workspace-page"><div className="empty-state"><ShieldCheck size={28} /><h2>Fonction non autorisée</h2><p>Le rôle « {ROLE_LABELS[user?.role] || user?.role} » ne donne pas accès à ce module. Les contrôles côté base de données restent applicables même en accès direct.</p></div></div>
  if (page === 'team') return <TeamPage />
  if (page === 'catalog-requests') return <CatalogRequestsPage />
  if (SUITE_PAGES.includes(page)) return <SuitePage key={page} page={page} onNavigate={onNavigate} />
  const operationsPages = ['dashboard', 'alerts', 'pipeline', 'students', 'companies', 'trainers', 'programs', 'sessions', 'attendance', 'billing', 'documents', 'audit']
  if (operationsPages.includes(page)) return <OperationsPage page={page} onNavigate={onNavigate} />
  if (page === 'compliance-dashboard') return <DashboardPage onNavigate={onNavigate} />
  if (page === 'centers') return <CentersPage onNavigate={onNavigate} />
  if (page === 'deadlines') return <DeadlinesPage onNavigate={onNavigate} />
  if (STEP_BY_KEY[page]) return <StepPage stepKey={page} />
  if (page === 'compliance-documents') return <DocumentsPage onNavigate={onNavigate} />
  if (page === 'compliance-audit') return <AuditPage />
  if (page === 'account-requests') return <AccountRequestsPage />
  if (page === 'settings') return <SettingsPage />
  return <DashboardPage onNavigate={onNavigate} />
}
