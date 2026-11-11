import { useState } from 'react'
import { useApp, useAuth } from '../context'
import { openSubscriptionCheckout } from '../payments'
import {
  AlertTriangle, ArrowRight, BadgeCheck, Bell, BookOpen, Building2,
  CalendarDays, Check, CheckCircle2, ChevronRight, CircleDollarSign, Clock3,
  Download, Euro, FileCheck2, Filter, GraduationCap, Landmark,
  MapPin, MoreHorizontal, Plus, Search, Send, Settings2,
  ShieldCheck, Sparkles, TrendingUp, Upload, UserCheck, Users, WalletCards, X,
} from 'lucide-react'

const euro = (value) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value)
const shortDate = (value) => new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))

const PAGE_META = {
  dashboard: ['Tableau de bord', 'Les indicateurs essentiels de votre organisme.'],
  alerts: ['Alertes', 'Les points qui demandent votre attention.'],
  pipeline: ['Pipeline commercial', 'Suivez chaque opportunité de la demande à l’inscription.'],
  contacts: ['Contacts', 'Apprenants, prospects et anciens stagiaires.'],
  companies: ['Entreprises', 'Vos entreprises clientes et partenaires.'],
  funding: ['Financements', 'CPF, OPCO, France Travail et financements entreprise.'],
  billing: ['Devis & factures', 'Édition, suivi et règlement des pièces commerciales.'],
  programs: ['Formations & LMS', 'Programmes, modules, parcours et progression.'],
  references: ['Référentiels RNCP / RS', 'Reliez vos parcours aux blocs de compétences.'],
  agenda: ['Agenda', 'La charge de vos salles, formateurs et sessions.'],
  sessions: ['Sessions & émargement', 'Planification, participants et signatures.'],
  cfa: ['Apprentissage', 'Contrats, missions et livrets des apprentis.'],
  trainers: ['Intervenants', 'Formateurs internes et externes.'],
  quality: ['Accompagnement Qualiopi', 'Couverture des 7 critères et 33 indicateurs.'],
  bpf: ['Bilan pédagogique et financier', 'Préparez les chiffres de votre déclaration annuelle.'],
  audit: ["Journal d'audit", 'Une trace horodatée des opérations sensibles.'],
  messages: ['Messages', 'Échangez avec apprenants, formateurs et entreprises.'],
  settings: ['Paramètres', 'Configurez votre organisme et votre espace.'],
}

function PageHeader({ page, action, secondary }) {
  const [title, subtitle] = PAGE_META[page] || PAGE_META.dashboard
  return <div className="workspace-page-header"><div><span className="workspace-kicker">NOVAFORMA · ESPACE ORGANISME</span><h1>{title}</h1><p>{subtitle}</p></div><div className="page-actions">{secondary}{action}</div></div>
}

function EmptyState({ icon: Icon = Sparkles, title, text }) {
  return <div className="empty-state"><span><Icon size={22} /></span><h3>{title}</h3><p>{text}</p></div>
}

function Modal({ title, subtitle, children, onClose }) {
  return <div className="modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="workspace-modal"><div className="workspace-modal-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose}><X size={18} /></button></div>{children}</div></div>
}

function Field({ label, children }) {
  return <label className="workspace-field"><span>{label}</span>{children}</label>
}

function Status({ children }) {
  const tone = /Payée|Actif|Gagné|Terminée|valide|Conforme|Cliente/i.test(children) ? 'success' : /retard|Critique|bloqué/i.test(children) ? 'danger' : /Brouillon|Ancien|À surveiller/i.test(children) ? 'muted' : 'warning'
  return <span className={`status-pill ${tone}`}>{children}</span>
}

function downloadCsv(name, rows) {
  if (!rows.length) return
  const keys = Object.keys(rows[0])
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const csv = [keys.join(';'), ...rows.map((row) => keys.map((key) => escape(row[key])).join(';'))].join('\n')
  const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

function DashboardPage({ onNavigate }) {
  const { stats, learners, sessions, alerts, opportunities } = useApp()
  const openAlerts = alerts.filter((alert) => !alert.resolved)
  const upcoming = sessions.filter((session) => session.status !== 'Terminée').slice(0, 3)
  const pipelineStages = ['Nouveau', 'Qualification', 'Proposition', 'Négociation', 'Gagné']
  const pipelineValues = pipelineStages.map((stage) => opportunities.filter((opportunity) => opportunity.stage === stage).reduce((sum, opportunity) => sum + opportunity.value, 0))
  const maxValue = Math.max(...pipelineValues, 1)

  return <div className="workspace-page">
    <PageHeader page="dashboard" action={<button className="btn btn-primary" onClick={() => onNavigate('sessions')}><Plus size={16} /> Nouvelle session</button>} />
    {openAlerts.length > 0 && <button className="priority-banner" onClick={() => onNavigate('alerts')}><span><AlertTriangle size={19} /></span><div><strong>{openAlerts.length} points demandent votre attention</strong><p>{openAlerts[0].title} · {openAlerts[0].detail}</p></div><ArrowRight size={18} /></button>}
    <div className="metric-grid">
      <Metric icon={Users} label="Apprenants actifs" value={stats.activeLearners} detail={`${learners.length} contacts au total`} color="#6d5dfc" />
      <Metric icon={CalendarDays} label="Sessions à venir" value={stats.upcomingSessions} detail="dans les 30 prochains jours" color="#23b5a9" />
      <Metric icon={TrendingUp} label="Pipeline commercial" value={euro(stats.pipeline)} detail="hors opportunités gagnées" color="#ff7a59" />
      <Metric icon={ShieldCheck} label="Couverture Qualiopi" value={`${stats.qualityCoverage} %`} detail="27 preuves valides sur 33" color="#f5b942" />
    </div>
    <div className="dashboard-main-grid">
      <section className="workspace-card chart-panel"><div className="card-title"><div><span>PERFORMANCE COMMERCIALE</span><h2>Pipeline par étape</h2></div><button className="text-button" onClick={() => onNavigate('pipeline')}>Ouvrir le CRM <ChevronRight size={15} /></button></div><div className="pipeline-chart">{pipelineStages.map((stage, index) => <div className="pipeline-chart-col" key={stage}><div><i style={{ height: `${Math.max(12, (pipelineValues[index] / maxValue) * 100)}%` }} /><b>{pipelineValues[index] ? euro(pipelineValues[index]) : '—'}</b></div><span>{stage}</span></div>)}</div></section>
      <section className="workspace-card"><div className="card-title"><div><span>À VENIR</span><h2>Prochaines sessions</h2></div><button className="icon-button" onClick={() => onNavigate('agenda')}><CalendarDays size={17} /></button></div><div className="compact-list">{upcoming.map((session) => <button key={session.id} onClick={() => onNavigate('sessions')}><span className="date-block"><b>{new Date(session.start).getDate()}</b>{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(session.start))}</span><span><strong>{session.title}</strong><small><MapPin size={12} /> {session.place} · {session.learners} inscrits</small></span><ChevronRight size={16} /></button>)}</div></section>
    </div>
    <div className="dashboard-bottom-grid">
      <section className="workspace-card"><div className="card-title"><div><span>ASSIDUITÉ</span><h2>Progression apprenants</h2></div></div><div className="learner-progress-list">{learners.filter((learner) => learner.status === 'Actif').slice(0, 4).map((learner) => <div key={learner.id}><span className="person-avatar">{learner.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><span><strong>{learner.name}</strong><small>{learner.program}</small><i><b style={{ width: `${learner.progress}%` }} /></i></span><em>{learner.progress} %</em></div>)}</div></section>
      <section className="workspace-card"><div className="card-title"><div><span>FACTURATION</span><h2>Encaissements</h2></div><button className="text-button" onClick={() => onNavigate('billing')}>Voir les pièces</button></div><div className="finance-snapshot"><div><CircleDollarSign /><span><b>{euro(stats.invoiced)}</b>facturés</span></div><div className="danger"><AlertTriangle /><span><b>{euro(stats.overdue)}</b>en retard</span></div></div></section>
    </div>
  </div>
}

function Metric({ icon: Icon, label, value, detail, color }) {
  return <article className="metric-card" style={{ '--metric-color': color }}><div className="metric-card-head"><span><Icon size={19} /></span><MoreHorizontal size={17} /></div><strong>{value}</strong><p>{label}</p><small>{detail}</small></article>
}

function AlertsPage() {
  const { alerts, updateRecord } = useApp()
  const active = alerts.filter((alert) => !alert.resolved)
  return <div className="workspace-page"><PageHeader page="alerts" secondary={<button className="btn btn-secondary" onClick={() => active.forEach((alert) => updateRecord('alerts', alert.id, { resolved: true }))}><Check size={16} /> Tout marquer comme traité</button>} />
    <div className="alert-list">{active.length ? active.map((alert) => <article className={`alert-card ${alert.level === 'Critique' ? 'critical' : ''}`} key={alert.id}><span><AlertTriangle size={20} /></span><div><div><Status>{alert.level}</Status><small>{alert.module}</small></div><h3>{alert.title}</h3><p>{alert.detail}</p></div><button className="btn btn-secondary btn-sm" onClick={() => updateRecord('alerts', alert.id, { resolved: true })}><Check size={15} /> Traiter</button></article>) : <EmptyState icon={CheckCircle2} title="Tout est sous contrôle" text="Aucune alerte active pour le moment." />}</div>
    {alerts.some((alert) => alert.resolved) && <section className="workspace-card resolved-list"><div className="card-title"><div><span>HISTORIQUE</span><h2>Alertes traitées</h2></div></div>{alerts.filter((alert) => alert.resolved).map((alert) => <div key={alert.id}><CheckCircle2 size={16} /><span>{alert.title}</span><small>{alert.module}</small></div>)}</section>}
  </div>
}

const PIPELINE_STAGES = ['Nouveau', 'Qualification', 'Proposition', 'Négociation', 'Gagné']

function PipelinePage() {
  const { opportunities, addRecord, updateRecord } = useApp()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ title: '', company: '', value: '', stage: 'Nouveau', owner: 'Maya', next: '2026-11-30' })
  const submit = (event) => { event.preventDefault(); addRecord('opportunities', { ...form, value: Number(form.value) }); setModal(false); setForm({ title: '', company: '', value: '', stage: 'Nouveau', owner: 'Maya', next: '2026-11-30' }) }
  const advance = (opportunity) => { const index = PIPELINE_STAGES.indexOf(opportunity.stage); updateRecord('opportunities', opportunity.id, { stage: PIPELINE_STAGES[Math.min(index + 1, PIPELINE_STAGES.length - 1)] }) }
  return <div className="workspace-page"><PageHeader page="pipeline" action={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Opportunité</button>} />
    <div className="pipeline-summary"><span><b>{opportunities.length}</b> opportunités</span><span><b>{euro(opportunities.reduce((sum, item) => sum + item.value, 0))}</b> valeur totale</span><span><b>{Math.round((opportunities.filter((item) => item.stage === 'Gagné').length / opportunities.length) * 100)} %</b> conversion</span></div>
    <div className="kanban-board">{PIPELINE_STAGES.map((stage) => { const cards = opportunities.filter((opportunity) => opportunity.stage === stage); return <section className="kanban-column" key={stage}><header><span>{stage}</span><b>{cards.length}</b></header><small>{euro(cards.reduce((sum, item) => sum + item.value, 0))}</small><div>{cards.map((opportunity) => <article className="opportunity-card" key={opportunity.id}><div><Status>{opportunity.stage}</Status><button className="icon-button"><MoreHorizontal size={16} /></button></div><h3>{opportunity.title}</h3><p><Building2 size={13} /> {opportunity.company}</p><strong>{euro(opportunity.value)}</strong><footer><span>{opportunity.owner}</span>{stage !== 'Gagné' && <button onClick={() => advance(opportunity)} title="Passer à l’étape suivante"><ArrowRight size={15} /></button>}</footer></article>)}</div></section> })}</div>
    {modal && <Modal title="Nouvelle opportunité" subtitle="Ajoutez une demande au pipeline commercial." onClose={() => setModal(false)}><form className="workspace-form" onSubmit={submit}><Field label="Objet"><input className="form-input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field><div className="form-grid"><Field label="Entreprise"><input className="form-input" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} required /></Field><Field label="Montant estimé"><input className="form-input" type="number" min="0" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} required /></Field></div><div className="form-grid"><Field label="Étape"><select className="form-input" value={form.stage} onChange={(event) => setForm({ ...form, stage: event.target.value })}>{PIPELINE_STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select></Field><Field label="Prochaine action"><input className="form-input" type="date" value={form.next} onChange={(event) => setForm({ ...form, next: event.target.value })} /></Field></div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button><button className="btn btn-primary">Créer l’opportunité</button></div></form></Modal>}
  </div>
}

function DirectoryPage({ type }) {
  const { learners, companies, addRecord } = useApp()
  const isPeople = type === 'contacts'
  const rows = isPeople ? learners : companies
  const collection = isPeople ? 'learners' : 'companies'
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const emptyForm = isPeople ? { name: '', email: '', phone: '', company: '', status: 'Prospect', program: '', progress: 0, funding: 'À définir' } : { name: '', contact: '', email: '', learners: 0, revenue: 0, status: 'Prospect' }
  const [form, setForm] = useState(emptyForm)
  const filtered = rows.filter((row) => Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase()))
  const submit = (event) => { event.preventDefault(); addRecord(collection, form); setModal(false); setForm(emptyForm) }
  return <div className="workspace-page"><PageHeader page={type} action={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> {isPeople ? 'Contact' : 'Entreprise'}</button>} secondary={<button className="btn btn-secondary" onClick={() => downloadCsv(`${collection}.csv`, rows)}><Download size={16} /> Exporter</button>} />
    <div className="table-toolbar"><div className="table-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Rechercher ${isPeople ? 'un contact' : 'une entreprise'}…`} /></div><button className="btn btn-secondary btn-sm"><Filter size={15} /> Filtres</button><span>{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</span></div>
    <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr>{isPeople ? <><th>Contact</th><th>Entreprise</th><th>Formation</th><th>Progression</th><th>Financement</th><th>Statut</th></> : <><th>Entreprise</th><th>Contact principal</th><th>Apprenants</th><th>Chiffre d’affaires</th><th>Statut</th></>}<th /></tr></thead><tbody>{filtered.map((row) => isPeople ? <tr key={row.id}><td><div className="table-person"><span>{row.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div><strong>{row.name}</strong><small>{row.email}</small></div></div></td><td>{row.company}</td><td>{row.program}</td><td><div className="table-progress"><i><b style={{ width: `${row.progress}%` }} /></i><span>{row.progress} %</span></div></td><td>{row.funding}</td><td><Status>{row.status}</Status></td><td><button className="icon-button"><MoreHorizontal size={16} /></button></td></tr> : <tr key={row.id}><td><div className="table-person"><span><Building2 size={16} /></span><div><strong>{row.name}</strong><small>{row.email}</small></div></div></td><td>{row.contact}</td><td>{row.learners}</td><td>{euro(row.revenue)}</td><td><Status>{row.status}</Status></td><td><button className="icon-button"><MoreHorizontal size={16} /></button></td></tr>)}</tbody></table></div>
    {modal && <Modal title={isPeople ? 'Nouveau contact' : 'Nouvelle entreprise'} onClose={() => setModal(false)}><form className="workspace-form" onSubmit={submit}><div className="form-grid"><Field label={isPeople ? 'Nom complet' : 'Raison sociale'}><input className="form-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field><Field label="E-mail"><input className="form-input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></Field></div>{isPeople ? <><div className="form-grid"><Field label="Téléphone"><input className="form-input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field><Field label="Entreprise"><input className="form-input" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} /></Field></div><Field label="Formation visée"><input className="form-input" value={form.program} onChange={(event) => setForm({ ...form, program: event.target.value })} /></Field></> : <Field label="Contact principal"><input className="form-input" value={form.contact} onChange={(event) => setForm({ ...form, contact: event.target.value })} /></Field>}<div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button><button className="btn btn-primary">Enregistrer</button></div></form></Modal>}
  </div>
}

function FundingPage() {
  const cases = [
    { id: 'OPCO-1472', learner: 'Yasmine Benali', funder: 'AKTO', amount: 1800, requested: '2026-10-29', status: 'Accordé' },
    { id: 'CPF-0831', learner: 'Lucas Martin', funder: 'Mon Compte Formation', amount: 2400, requested: '2026-11-02', status: 'En instruction' },
    { id: 'FT-0614', learner: 'Nassim Haddad', funder: 'France Travail', amount: 3600, requested: '2026-11-06', status: 'Pièce manquante' },
  ]
  return <div className="workspace-page"><PageHeader page="funding" action={<button className="btn btn-primary"><Plus size={16} /> Dossier</button>} />
    <div className="metric-grid metric-grid-3"><Metric icon={Landmark} label="Montants demandés" value={euro(7800)} detail="3 dossiers actifs" color="#6d5dfc" /><Metric icon={CheckCircle2} label="Montants accordés" value={euro(1800)} detail="23 % du total" color="#23b5a9" /><Metric icon={Clock3} label="Délai moyen" value="8 jours" detail="-2 jours ce mois" color="#f5b942" /></div>
    <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Dossier</th><th>Apprenant</th><th>Financeur</th><th>Montant</th><th>Demande</th><th>Statut</th><th /></tr></thead><tbody>{cases.map((item) => <tr key={item.id}><td><strong>{item.id}</strong></td><td>{item.learner}</td><td>{item.funder}</td><td>{euro(item.amount)}</td><td>{shortDate(item.requested)}</td><td><Status>{item.status}</Status></td><td><button className="icon-button"><ChevronRight size={16} /></button></td></tr>)}</tbody></table></div>
  </div>
}

function BillingPage() {
  const { invoices, companies, addRecord, updateRecord, stats } = useApp()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ customer: companies[0]?.name || '', amount: '', due: '2026-11-30', status: 'Brouillon', type: 'Facture' })
  const submit = (event) => { event.preventDefault(); const prefix = form.type === 'Facture' ? 'FAC' : 'DEV'; addRecord('invoices', { ...form, id: `${prefix}-2026-${String(invoices.length + 43).padStart(3, '0')}`, amount: Number(form.amount) }); setModal(false) }
  return <div className="workspace-page"><PageHeader page="billing" action={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Nouvelle pièce</button>} secondary={<button className="btn btn-secondary" onClick={() => downloadCsv('facturation.csv', invoices)}><Download size={16} /> Exporter</button>} />
    <div className="metric-grid metric-grid-3"><Metric icon={Euro} label="Total facturé" value={euro(stats.invoiced)} detail="sur la période" color="#6d5dfc" /><Metric icon={CheckCircle2} label="Encaissé" value={euro(invoices.filter((item) => item.status === 'Payée').reduce((sum, item) => sum + item.amount, 0))} detail="factures payées" color="#23b5a9" /><Metric icon={AlertTriangle} label="En retard" value={euro(stats.overdue)} detail="à relancer" color="#ff5f7a" /></div>
    <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Référence</th><th>Client</th><th>Type</th><th>Montant</th><th>Échéance</th><th>Statut</th><th /></tr></thead><tbody>{invoices.map((invoice) => <tr key={invoice.id}><td><strong>{invoice.id}</strong></td><td>{invoice.customer}</td><td>{invoice.type}</td><td><b>{euro(invoice.amount)}</b></td><td>{shortDate(invoice.due)}</td><td><Status>{invoice.status}</Status></td><td>{invoice.status !== 'Payée' ? <button className="text-button" onClick={() => updateRecord('invoices', invoice.id, { status: 'Payée' })}>Marquer payée</button> : <CheckCircle2 size={17} className="success-icon" />}</td></tr>)}</tbody></table></div>
    {modal && <Modal title="Créer une pièce commerciale" onClose={() => setModal(false)}><form className="workspace-form" onSubmit={submit}><div className="form-grid"><Field label="Type"><select className="form-input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option>Facture</option><option>Devis</option></select></Field><Field label="Client"><select className="form-input" value={form.customer} onChange={(event) => setForm({ ...form, customer: event.target.value })}>{companies.map((company) => <option key={company.id}>{company.name}</option>)}</select></Field></div><div className="form-grid"><Field label="Montant HT"><input className="form-input" type="number" min="0" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></Field><Field label="Échéance"><input className="form-input" type="date" value={form.due} onChange={(event) => setForm({ ...form, due: event.target.value })} /></Field></div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button><button className="btn btn-primary">Créer en brouillon</button></div></form></Modal>}
  </div>
}

function ProgramsPage() {
  const { programs, addRecord, updateRecord } = useApp()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ title: '', category: '', duration: 14, format: 'Présentiel', learners: 0, modules: 1, published: false, color: '#6d5dfc' })
  const submit = (event) => { event.preventDefault(); addRecord('programs', { ...form, duration: Number(form.duration), modules: Number(form.modules) }); setModal(false) }
  return <div className="workspace-page"><PageHeader page="programs" action={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Formation</button>} secondary={<button className="btn btn-secondary"><Upload size={16} /> Importer</button>} />
    <div className="program-grid">{programs.map((program) => <article className="program-card" key={program.id} style={{ '--program-color': program.color }}><div className="program-card-cover"><span>{program.category}</span><BookOpen size={28} /></div><div className="program-card-body"><div><Status>{program.published ? 'Publiée' : 'Brouillon'}</Status><button className="icon-button"><MoreHorizontal size={16} /></button></div><h2>{program.title}</h2><p>{program.format} · {program.duration} heures</p><div className="program-stats"><span><b>{program.modules}</b> modules</span><span><b>{program.learners}</b> apprenants</span></div><footer><button className="btn btn-secondary btn-sm">Ouvrir le parcours</button><button className="text-button" onClick={() => updateRecord('programs', program.id, { published: !program.published })}>{program.published ? 'Dépublier' : 'Publier'}</button></footer></div></article>)}</div>
    {modal && <Modal title="Créer une formation" subtitle="Le programme pourra ensuite recevoir des modules, quiz et documents." onClose={() => setModal(false)}><form className="workspace-form" onSubmit={submit}><Field label="Intitulé"><input className="form-input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field><div className="form-grid"><Field label="Catégorie"><input className="form-input" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required /></Field><Field label="Modalité"><select className="form-input" value={form.format} onChange={(event) => setForm({ ...form, format: event.target.value })}><option>Présentiel</option><option>Distanciel</option><option>Hybride</option></select></Field></div><div className="form-grid"><Field label="Durée (heures)"><input className="form-input" type="number" min="1" value={form.duration} onChange={(event) => setForm({ ...form, duration: event.target.value })} /></Field><Field label="Nombre de modules"><input className="form-input" type="number" min="1" value={form.modules} onChange={(event) => setForm({ ...form, modules: event.target.value })} /></Field></div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button><button className="btn btn-primary">Créer la formation</button></div></form></Modal>}
  </div>
}

function ReferencesPage() {
  const refs = [{ code: 'RNCP37680', title: 'Manager d’unité marchande', level: 'Niveau 5', blocks: 4, linked: 2 }, { code: 'RS6563', title: 'TOSA Excel', level: 'Certification', blocks: 1, linked: 1 }, { code: 'RNCP37260', title: 'Soudeur assembleur industriel', level: 'Niveau 3', blocks: 3, linked: 1 }]
  return <div className="workspace-page"><PageHeader page="references" action={<button className="btn btn-primary"><Plus size={16} /> Référentiel</button>} />
    <div className="reference-grid">{refs.map((ref) => <article className="workspace-card reference-card" key={ref.code}><div><span className="reference-code">{ref.code}</span><Status>Actif</Status></div><GraduationCap size={26} /><h2>{ref.title}</h2><p>{ref.level} · {ref.blocks} bloc{ref.blocks > 1 ? 's' : ''} de compétences</p><footer><span>{ref.linked} formation{ref.linked > 1 ? 's' : ''} liée{ref.linked > 1 ? 's' : ''}</span><button className="text-button">Configurer <ChevronRight size={14} /></button></footer></article>)}</div>
  </div>
}

function AgendaPage() {
  const { sessions } = useApp()
  const days = [9, 10, 11, 12, 13, 14, 15]
  const dayNames = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']
  return <div className="workspace-page"><PageHeader page="agenda" action={<button className="btn btn-primary"><Plus size={16} /> Créneau</button>} secondary={<div className="agenda-switch"><button>Semaine</button><button>Mois</button></div>} />
    <div className="calendar-card"><div className="calendar-toolbar"><button className="icon-button">‹</button><strong>9 — 15 novembre 2026</strong><button className="icon-button">›</button><button className="btn btn-secondary btn-sm">Aujourd’hui</button></div><div className="week-grid"><div className="hours"><span /><span>08:00</span><span>10:00</span><span>12:00</span><span>14:00</span><span>16:00</span></div>{days.map((day, index) => <div className={`week-day ${day === 11 ? 'today' : ''}`} key={day}><header><span>{dayNames[index]}</span><b>{day}</b></header><div className="day-slots">{sessions.filter((session) => new Date(session.start).getDate() === day).map((session, sessionIndex) => <article className="calendar-event" key={session.id} style={{ top: `${20 + sessionIndex * 80}px` }}><strong>{session.title}</strong><span>{session.trainer}</span><small>{session.place}</small></article>)}</div></div>)}</div></div>
  </div>
}

function SessionsPage() {
  const { sessions, programs, addRecord, updateRecord } = useApp()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ title: '', program: programs[0]?.title || '', trainer: '', start: '2026-11-30', end: '2026-12-01', place: '', learners: 0, attendance: 0, status: 'Brouillon' })
  const submit = (event) => { event.preventDefault(); addRecord('sessions', { ...form, learners: Number(form.learners) }); setModal(false) }
  return <div className="workspace-page"><PageHeader page="sessions" action={<button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Session</button>} secondary={<button className="btn btn-secondary" onClick={() => downloadCsv('sessions.csv', sessions)}><Download size={16} /> Exporter</button>} />
    <div className="session-grid">{sessions.map((session) => <article className="session-card" key={session.id}><div className="session-date"><b>{new Date(session.start).getDate()}</b><span>{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(session.start))}</span></div><div className="session-main"><div><Status>{session.status}</Status><span>{session.learners} inscrits</span></div><h2>{session.title}</h2><p><UserCheck size={14} /> {session.trainer}</p><p><MapPin size={14} /> {session.place}</p><div className="attendance-bar"><span><i style={{ width: `${session.attendance}%` }} /></span><b>{session.attendance} % d’émargement</b></div></div><div className="session-actions"><button className="btn btn-secondary btn-sm" onClick={() => updateRecord('sessions', session.id, { attendance: 100, status: session.status === 'Brouillon' ? 'Planifiée' : session.status })}><FileCheck2 size={15} /> Émargements</button><button className="icon-button"><ChevronRight size={17} /></button></div></article>)}</div>
    {modal && <Modal title="Planifier une session" onClose={() => setModal(false)}><form className="workspace-form" onSubmit={submit}><Field label="Nom de la session"><input className="form-input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field><Field label="Formation"><select className="form-input" value={form.program} onChange={(event) => setForm({ ...form, program: event.target.value })}>{programs.map((program) => <option key={program.id}>{program.title}</option>)}</select></Field><div className="form-grid"><Field label="Début"><input className="form-input" type="date" value={form.start} onChange={(event) => setForm({ ...form, start: event.target.value })} /></Field><Field label="Fin"><input className="form-input" type="date" value={form.end} onChange={(event) => setForm({ ...form, end: event.target.value })} /></Field></div><div className="form-grid"><Field label="Formateur"><input className="form-input" value={form.trainer} onChange={(event) => setForm({ ...form, trainer: event.target.value })} required /></Field><Field label="Lieu"><input className="form-input" value={form.place} onChange={(event) => setForm({ ...form, place: event.target.value })} required /></Field></div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button><button className="btn btn-primary">Créer la session</button></div></form></Modal>}
  </div>
}

function CfaPage() {
  const apprentices = [{ name: 'Inaya Hamdi', company: 'MétalPro', mentor: 'J. Caron', mission: '5 / 14', progress: 41, alert: false }, { name: 'Nathan Leroy', company: 'Atelier Nova', mentor: 'C. Petit', mission: '8 / 14', progress: 63, alert: false }, { name: 'Amine Diallo', company: 'TechniFab', mentor: 'S. Roger', mission: '3 / 14', progress: 24, alert: true }]
  return <div className="workspace-page"><PageHeader page="cfa" action={<button className="btn btn-primary"><Plus size={16} /> Contrat</button>} />
    <div className="metric-grid metric-grid-3"><Metric icon={GraduationCap} label="Apprentis actifs" value="18" detail="3 nouveaux ce mois" color="#c86dd7" /><Metric icon={Building2} label="Entreprises d’accueil" value="12" detail="9 maîtres d’apprentissage" color="#6d5dfc" /><Metric icon={BadgeCheck} label="Missions validées" value="64 %" detail="sur les 14 missions CFA" color="#23b5a9" /></div>
    <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Apprenti</th><th>Entreprise</th><th>Maître d’apprentissage</th><th>Missions</th><th>Progression</th><th /></tr></thead><tbody>{apprentices.map((person) => <tr key={person.name}><td><div className="table-person"><span>{person.name.split(' ').map((part) => part[0]).join('')}</span><strong>{person.name}</strong></div></td><td>{person.company}</td><td>{person.mentor}</td><td>{person.mission}</td><td><div className="table-progress"><i><b style={{ width: `${person.progress}%` }} /></i><span>{person.progress} %</span></div></td><td>{person.alert ? <AlertTriangle size={17} className="danger-icon" /> : <button className="text-button">Livret <ChevronRight size={14} /></button>}</td></tr>)}</tbody></table></div>
  </div>
}

function TrainersPage() {
  const trainers = [{ name: 'Thomas Bernard', skill: 'Management · Bureautique', sessions: 14, availability: 'Disponible', initials: 'TB' }, { name: 'Lina Moreau', skill: 'No-code · Marketing digital', sessions: 9, availability: 'Disponible', initials: 'LM' }, { name: 'Karim Louati', skill: 'Soudure · Sécurité', sessions: 7, availability: 'En mission', initials: 'KL' }, { name: 'Aurore Petit', skill: 'Qualité · RH', sessions: 5, availability: 'Disponible', initials: 'AP' }]
  return <div className="workspace-page"><PageHeader page="trainers" action={<button className="btn btn-primary"><Plus size={16} /> Intervenant</button>} />
    <div className="trainer-grid">{trainers.map((trainer) => <article className="workspace-card trainer-card" key={trainer.name}><div><span className="trainer-avatar">{trainer.initials}</span><Status>{trainer.availability}</Status></div><h2>{trainer.name}</h2><p>{trainer.skill}</p><footer><span><b>{trainer.sessions}</b> sessions en 2026</span><button className="icon-button"><ChevronRight size={17} /></button></footer></article>)}</div>
  </div>
}

function QualityPage() {
  const criteria = [{ n: 1, title: 'Information du public', done: 3, total: 3 }, { n: 2, title: 'Objectifs et adaptation', done: 4, total: 5 }, { n: 3, title: 'Accueil et suivi', done: 6, total: 7 }, { n: 4, title: 'Moyens pédagogiques', done: 4, total: 5 }, { n: 5, title: 'Qualification des équipes', done: 4, total: 4 }, { n: 6, title: 'Inscription dans l’environnement', done: 5, total: 6 }, { n: 7, title: 'Appréciations et amélioration', done: 3, total: 3 }]
  const [selected, setSelected] = useState(2)
  return <div className="workspace-page"><PageHeader page="quality" action={<button className="btn btn-primary"><Upload size={16} /> Ajouter une preuve</button>} secondary={<button className="btn btn-secondary"><Download size={16} /> Dossier d’audit</button>} />
    <section className="quality-hero"><div><span>RÉFÉRENTIEL NATIONAL QUALITÉ · V9</span><h2>Votre couverture est solide.</h2><p>27 preuves valides · 4 à renouveler · 2 manquantes</p></div><div className="quality-score"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" /><circle className="value" cx="60" cy="60" r="50" /></svg><strong>82<small>%</small></strong></div></section>
    <div className="quality-layout"><div className="criteria-list">{criteria.map((criterion) => { const progress = Math.round((criterion.done / criterion.total) * 100); return <button className={selected === criterion.n ? 'active' : ''} key={criterion.n} onClick={() => setSelected(criterion.n)}><span>{criterion.n}</span><div><strong>{criterion.title}</strong><small>{criterion.done} / {criterion.total} indicateurs couverts</small><i><b style={{ width: `${progress}%` }} /></i></div><em>{progress} %</em></button> })}</div><section className="workspace-card indicator-panel"><span className="workspace-kicker">CRITÈRE {selected}</span><h2>{criteria.find((item) => item.n === selected)?.title}</h2><p>Les preuves sont reliées aux dossiers réels de votre organisme et restent exportables pour l’audit.</p>{[1, 2, 3, 4].map((item) => <div className="indicator-row" key={item}><span><CheckCircle2 size={17} /></span><div><strong>Indicateur {selected * 4 + item}</strong><small>{item === 3 ? 'Preuve à renouveler avant le 23 nov. 2026' : 'Preuve valide · mise à jour automatiquement'}</small></div><Status>{item === 3 ? 'À surveiller' : 'Conforme'}</Status></div>)}</section></div>
  </div>
}

function BpfPage() {
  const rows = [{ label: 'Produits de formation professionnelle', value: 48600 }, { label: 'Charges de formation', value: 29340 }, { label: 'Heures-stagiaires réalisées', value: 1842 }, { label: 'Stagiaires formés', value: 74 }]
  return <div className="workspace-page"><PageHeader page="bpf" action={<button className="btn btn-primary"><Download size={16} /> Exporter le BPF</button>} />
    <section className="bpf-banner"><div><span>EXERCICE 2026</span><h2>Préparation du bilan</h2><p>Les données sont calculées à partir des sessions terminées et des factures enregistrées.</p></div><div><strong>76 %</strong><span>de complétude</span></div></section>
    <div className="bpf-grid">{rows.map((row, index) => <article className="workspace-card" key={row.label}><span>{index < 2 ? '€' : index === 2 ? 'H' : '#'}</span><strong>{index < 2 ? euro(row.value) : row.value.toLocaleString('fr-FR')}</strong><p>{row.label}</p><small><CheckCircle2 size={14} /> Source vérifiée</small></article>)}</div>
    <section className="workspace-card bpf-checklist"><div className="card-title"><div><span>AVANT DÉCLARATION</span><h2>Points de contrôle</h2></div></div>{['Vérifier les sessions sans date de fin', 'Rapprocher les factures et avoirs', 'Compléter les heures des sous-traitants', 'Valider le nombre de stagiaires uniques'].map((item, index) => <label key={item}><input type="checkbox" defaultChecked={index > 1} /><span>{item}</span></label>)}</section>
  </div>
}

function AuditPage() {
  const { audit } = useApp()
  return <div className="workspace-page"><PageHeader page="audit" secondary={<button className="btn btn-secondary" onClick={() => downloadCsv('journal-audit.csv', audit)}><Download size={16} /> Exporter</button>} />
    <div className="audit-integrity"><ShieldCheck size={22} /><div><strong>Chaîne d’audit intègre</strong><p>Chaque entrée est liée cryptographiquement à la précédente.</p></div><Status>Vérifiée</Status></div>
    <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Horodatage</th><th>Action</th><th>Acteur</th><th>Empreinte</th><th>État</th></tr></thead><tbody>{audit.map((entry) => <tr key={entry.id}><td>{entry.at}</td><td><strong>{entry.action}</strong></td><td>{entry.actor}</td><td><code>{entry.hash}</code></td><td><span className="integrity-check"><Check size={14} /> Intègre</span></td></tr>)}</tbody></table></div>
  </div>
}

function MessagesPage() {
  const conversations = [{ name: 'Yasmine Benali', text: 'Merci, j’ai bien reçu la convocation.', time: '09:32', unread: true, initials: 'YB' }, { name: 'Thomas Bernard', text: 'Les supports du module 4 sont prêts.', time: 'Hier', unread: false, initials: 'TB' }, { name: 'Novatek · RH', text: 'Pouvez-vous ajouter un participant ?', time: 'Lun.', unread: false, initials: 'NO' }]
  const [selected, setSelected] = useState(0)
  const [draft, setDraft] = useState('')
  const [sent, setSent] = useState([])
  const send = (event) => { event.preventDefault(); if (!draft.trim()) return; setSent([...sent, draft]); setDraft('') }
  return <div className="workspace-page"><PageHeader page="messages" action={<button className="btn btn-primary"><Plus size={16} /> Conversation</button>} />
    <div className="messaging-layout"><aside><div className="message-search"><Search size={15} /><input placeholder="Rechercher…" /></div>{conversations.map((conversation, index) => <button className={selected === index ? 'active' : ''} onClick={() => setSelected(index)} key={conversation.name}><span>{conversation.initials}</span><div><strong>{conversation.name}</strong><p>{conversation.text}</p></div><small>{conversation.time}</small>{conversation.unread && <i />}</button>)}</aside><section className="conversation"><header><span>{conversations[selected].initials}</span><div><strong>{conversations[selected].name}</strong><small>Actif récemment</small></div></header><div className="message-thread"><div className="message incoming">Bonjour, je voulais confirmer ma présence à la session de jeudi.<small>09:24</small></div><div className="message outgoing">Bonjour ! Votre inscription est bien confirmée. La convocation vient de vous être envoyée.<small>09:28</small></div><div className="message incoming">{conversations[selected].text}<small>09:32</small></div>{sent.map((message, index) => <div className="message outgoing" key={`${message}-${index}`}>{message}<small>À l’instant</small></div>)}</div><form onSubmit={send}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Écrire un message…" /><button className="btn btn-primary btn-icon"><Send size={17} /></button></form></section></div>
  </div>
}

function SettingsPage() {
  const { user } = useAuth()
  const { resetDemo } = useApp()
  const [tab, setTab] = useState('organism')
  const [saved, setSaved] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [settings, setSettings] = useState({ name: user?.organization || 'NovaForma', nda: '11756382975', email: 'contact@novaforma.fr', phone: '01 84 80 20 26', address: '24 rue des Ateliers, 75011 Paris', theme: 'violet', notifications: true })
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 1800) }
  const startPayment = async () => {
    setPaymentLoading(true)
    setPaymentError('')
    try { await openSubscriptionCheckout(user.organizationId) }
    catch (error) { setPaymentError(error.message) }
    finally { setPaymentLoading(false) }
  }
  const paymentResult = new URLSearchParams(window.location.search).get('payment')
  return <div className="workspace-page"><PageHeader page="settings" action={<button className="btn btn-primary" onClick={save}><Check size={16} /> {saved ? 'Enregistré' : 'Enregistrer'}</button>} />
    <div className="settings-layout"><aside>{[{ id: 'organism', label: 'Organisme', icon: Building2 }, { id: 'members', label: 'Membres & rôles', icon: Users }, { id: 'subscription', label: 'Offre & paiement', icon: WalletCards }, { id: 'integrations', label: 'Intégrations', icon: Settings2 }, { id: 'appearance', label: 'Apparence', icon: Sparkles }, { id: 'notifications', label: 'Notifications', icon: Bell }].map((item) => <button className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)} key={item.id}><item.icon size={16} /> {item.label}</button>)}</aside><section className="workspace-card settings-panel">{tab === 'organism' && <><h2>Identité de l’organisme</h2><p>Ces informations sont utilisées dans vos documents officiels.</p><div className="form-grid"><Field label="Nom commercial"><input className="form-input" value={settings.name} onChange={(event) => setSettings({ ...settings, name: event.target.value })} /></Field><Field label="Numéro de déclaration d’activité"><input className="form-input" value={settings.nda} onChange={(event) => setSettings({ ...settings, nda: event.target.value })} /></Field><Field label="E-mail"><input className="form-input" value={settings.email} onChange={(event) => setSettings({ ...settings, email: event.target.value })} /></Field><Field label="Téléphone"><input className="form-input" value={settings.phone} onChange={(event) => setSettings({ ...settings, phone: event.target.value })} /></Field></div><Field label="Adresse"><input className="form-input" value={settings.address} onChange={(event) => setSettings({ ...settings, address: event.target.value })} /></Field></>}{tab === 'members' && <><h2>Membres & rôles</h2><p>Contrôlez l’accès aux modules selon les responsabilités.</p>{['Maya Laurent · Super administratrice', 'Thomas Bernard · Formateur', 'Samir Diallo · Administration commerciale'].map((member) => <div className="settings-row" key={member}><span className="person-avatar">{member.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><strong>{member}</strong><button className="btn btn-secondary btn-sm">Modifier</button></div>)}</>}{tab === 'subscription' && <><h2>Offre NovaForma Pro</h2><p>89 € HT par mois après 14 jours d’essai. Le paiement est traité sur la page sécurisée Stripe.</p>{paymentResult === 'success' && <div className="auth-success">Paiement confirmé. Votre abonnement est en cours d’activation.</div>}{paymentResult === 'cancelled' && <div className="auth-error">Paiement annulé. Aucun montant n’a été prélevé.</div>}{paymentError && <div className="auth-error">{paymentError}</div>}<div className="settings-row"><span className="integration-icon"><WalletCards size={17} /></span><strong>Pro · Tous les modules</strong><button className="btn btn-primary" disabled={paymentLoading} onClick={startPayment}>{paymentLoading ? 'Ouverture…' : 'Choisir cette offre'}</button></div><small>Stripe gère la carte bancaire, les factures d’abonnement et le renouvellement. NovaForma ne stocke jamais le numéro de carte.</small></>}{tab === 'integrations' && <><h2>Intégrations</h2><p>Connectez les services utilisés par votre organisme.</p>{['Stripe · Paiements', 'Brevo · E-mails transactionnels', 'France Compétences · Référentiels', 'Google Agenda · Calendriers'].map((integration, index) => <div className="settings-row" key={integration}><span className="integration-icon">{index + 1}</span><strong>{integration}</strong><Status>{index === 0 ? 'À activer' : 'Disponible'}</Status></div>)}</>}{tab === 'appearance' && <><h2>Apparence</h2><p>Choisissez la couleur de votre espace et de votre catalogue.</p><div className="theme-options">{['#6d5dfc', '#ff7a59', '#23b5a9', '#4f8cff', '#c86dd7'].map((color) => <button key={color} style={{ background: color }} className={settings.theme === color ? 'active' : ''} onClick={() => setSettings({ ...settings, theme: color })}>{settings.theme === color && <Check size={17} />}</button>)}</div></>}{tab === 'notifications' && <><h2>Notifications</h2><p>Définissez quand l’équipe doit être alertée.</p>{['Factures en retard', 'Émargements manquants', 'Preuves Qualiopi à renouveler', 'Nouvelles demandes catalogue'].map((label) => <label className="toggle-row" key={label}><span><strong>{label}</strong><small>Notification dans l’application et par e-mail</small></span><input type="checkbox" defaultChecked /></label>)}</>}</section></div>
    <section className="danger-zone"><div><strong>Charger les données d’exemple</strong><p>Disponible uniquement lorsque votre espace est vide.</p></div><button className="btn btn-secondary" onClick={resetDemo}>Charger les exemples</button></section>
  </div>
}

export default function WorkspacePage({ page, onNavigate }) {
  if (page === 'dashboard') return <DashboardPage onNavigate={onNavigate} />
  if (page === 'alerts') return <AlertsPage />
  if (page === 'pipeline') return <PipelinePage />
  if (page === 'contacts' || page === 'companies') return <DirectoryPage type={page} />
  if (page === 'funding') return <FundingPage />
  if (page === 'billing') return <BillingPage />
  if (page === 'programs') return <ProgramsPage />
  if (page === 'references') return <ReferencesPage />
  if (page === 'agenda') return <AgendaPage />
  if (page === 'sessions') return <SessionsPage />
  if (page === 'cfa') return <CfaPage />
  if (page === 'trainers') return <TrainersPage />
  if (page === 'quality') return <QualityPage />
  if (page === 'bpf') return <BpfPage />
  if (page === 'audit') return <AuditPage />
  if (page === 'messages') return <MessagesPage />
  if (page === 'settings') return <SettingsPage />
  return <DashboardPage onNavigate={onNavigate} />
}
