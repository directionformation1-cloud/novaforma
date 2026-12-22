import { useState } from 'react'
import { useAuth } from '../context'
import { STEP_DEFINITIONS } from '../workflow'
import { PublicCatalogSection } from './PublicCatalog'
import {
  ArrowRight, BookOpen, BriefcaseBusiness, CalendarDays, Check, ClipboardCheck, Euro, Eye, EyeOff,
  FileBadge, FolderCheck, GraduationCap, Landmark, LockKeyhole, Mail, Menu, Phone, ShieldCheck,
  Sparkles, UserPlus, Users, X,
} from 'lucide-react'

const STEP_ICONS = [BriefcaseBusiness, FileBadge, ShieldCheck, GraduationCap, FolderCheck, Landmark, Check]
const IZILEARN_MODULES = [
  { icon: BriefcaseBusiness, title: 'CRM & Pipeline', text: 'Prospects, opportunités Kanban, historique des échanges, dédoublonnage et demandes catalogue.' },
  { icon: BookOpen, title: 'LMS & Quiz', text: 'Programmes, modules, séquences, lecteur apprenant, suivi de progression et QCM auto-corrigés.' },
  { icon: Landmark, title: 'CPF / EDOF & OPCO', text: 'Dossiers de financement, checklists de pièces versionnées, import CSV EDOF et suivi des accords.' },
  { icon: CalendarDays, title: 'Sessions & Planning', text: 'Génération des demi-journées ouvrées, gestion des salles, conflits bloqués en base et convocations.' },
  { icon: ClipboardCheck, title: 'Émargement numérique', text: 'Présences par demi-journée, feuilles imprimables, scans signés verrouillés et certificats.' },
  { icon: Euro, title: 'Facturation & FEC', text: 'Devis, factures, avoirs, numérotation séquentielle, règlements, balance âgée, BPF et export FEC.' },
  { icon: ShieldCheck, title: 'Qualiopi 32 indicateurs', text: 'Grille RNQ complète, preuves liées, réclamations, enquêtes de satisfaction et pack d’audit.' },
  { icon: Users, title: 'Portails dédiés', text: 'Espaces isolés pour apprenants, entreprises/tuteurs et financeurs en lecture seule.' },
]

export default function Login({ initialMode = null }) {
  const { login, signup, resetPassword } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mode, setMode] = useState(initialMode)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ email: '', password: '', fullName: '', organizationName: '', phone: '' })

  const openLogin = () => {
    setMode('login')
    setMenuOpen(false)
    setError('')
    setSuccess('')
  }

  const openSignup = () => {
    setMode('signup')
    setMenuOpen(false)
    setError('')
    setSuccess('')
  }

  const submitLogin = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    const result = await login(form.email, form.password)
    if (!result.success) setError(result.error)
    setLoading(false)
  }

  const submitSignup = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    const result = await signup(form)
    if (result.success) {
      setSuccess('Votre demande a bien été envoyée. Après validation, vous recevrez un e-mail d’invitation sécurisé pour choisir votre mot de passe et configurer votre entreprise.')
      setForm((current) => ({ ...current, email: '', fullName: '', organizationName: '', phone: '' }))
    } else setError(result.error)
    setLoading(false)
  }

  const submitReset = async () => {
    setLoading(true)
    setError('')
    setSuccess('')
    const result = await resetPassword(form.email)
    if (result.success) setSuccess('Un lien de réinitialisation a été envoyé à votre adresse e-mail.')
    else setError(result.error)
    setLoading(false)
  }

  return (
    <div className="marketing-page compliance-marketing-page">
      <header className="marketing-header">
        <a className="marketing-logo" href="#top"><span><Sparkles size={19} /></span>NovaForma</a>
        <nav className={menuOpen ? 'is-open' : ''} aria-label="Navigation du site">
          <a href="#modules" onClick={() => setMenuOpen(false)}>Modules</a>
          <a href="#catalogue" onClick={() => setMenuOpen(false)}>Catalogue</a>
          <a href="#parcours" onClick={() => setMenuOpen(false)}>Les 7 étapes</a>
          <a href="#securite" onClick={() => setMenuOpen(false)}>Accès sécurisé</a>
          <button className="btn btn-secondary btn-sm" onClick={openLogin}>Se connecter</button>
          <button className="btn btn-primary btn-sm" onClick={openSignup}>Demander un compte</button>
        </nav>
        <button className="marketing-menu" onClick={() => setMenuOpen((value) => !value)} aria-label="Menu">{menuOpen ? <X /> : <Menu />}</button>
      </header>

      <main id="top">
        <section className="marketing-hero compliance-hero">
          <div className="hero-copy">
            <div className="eyebrow"><span>Administration</span> Création · conformité · certification</div>
            <h1>Le parcours complet pour <em>ouvrir et piloter</em> un centre de formation.</h1>
            <p>Un seul espace pour suivre chaque organisme, préparer les dossiers, contrôler les pièces et anticiper les échéances réglementaires.</p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={openSignup}>Demander mon accès <ArrowRight size={17} /></button>
              <a className="btn btn-secondary btn-lg" href="#parcours">Découvrir le parcours</a>
            </div>
            <div className="hero-proof"><Check size={16} /> Accès administrateur sécurisé <Check size={16} /> Aucun abonnement éditeur <Check size={16} /> Données métier centralisées</div>
          </div>

          <div className="admin-hero-visual" aria-label="Aperçu du cockpit administrateur">
            <div className="admin-preview-window">
              <div className="product-window-top"><span /><span /><span /><b>NovaForma · Centre actif</b></div>
              <div className="admin-preview-body">
                <div className="admin-preview-header"><span>PARCOURS RÉGLEMENTAIRE</span><strong>Nova Compétences</strong><small>Progression globale · 46 %</small></div>
                <div className="admin-preview-progress"><i><b /></i><span>3 étapes terminées</span></div>
                <div className="admin-preview-steps">{STEP_DEFINITIONS.map((step, index) => <div className={index < 3 ? 'done' : index === 3 ? 'active' : ''} key={step.key}><span>{index < 3 ? <Check size={13} /> : step.order}</span><div><b>{step.shortTitle}</b><small>{index < 3 ? 'Terminé' : index === 3 ? 'En cours' : 'À démarrer'}</small></div></div>)}</div>
              </div>
            </div>
            <div className="floating-card admin-floating-deadline"><FileBadge size={18} /><span><b>NDA · 3 pièces restantes</b><small>Échéance dans 16 jours</small></span></div>
            <div className="floating-card admin-floating-secure"><ShieldCheck size={18} /><span><b>Accès administrateur</b><small>Dossiers centralisés</small></span></div>
          </div>
        </section>

        <section className="trust-strip"><span>Un cockpit pour</span><b>Cabinets d’accompagnement</b><b>Directions de centres</b><b>Responsables qualité</b><b>Administrateurs CFA</b></section>

        <section className="marketing-section" id="modules">
          <div className="section-heading"><div><span className="section-number">00 — Tout-en-un CRM & LMS</span><h2>Toutes les fonctions pour piloter votre organisme de formation.</h2></div><p>De la prospection à la facturation FEC et l’audit Qualiopi, chaque module est interconnecté sans ressaisie — et l’accès se fait sur simple validation administrateur, sans paiement.</p></div>
          <div className="journey-grid">{IZILEARN_MODULES.map((mod) => { const Icon = mod.icon; return <article className="journey-card" key={mod.title}><span><Icon size={20} /></span><h3>{mod.title}</h3><p>{mod.text}</p></article> })}</div>
        </section>

        <PublicCatalogSection />

        <section className="marketing-section" id="parcours">
          <div className="section-heading"><div><span className="section-number">01 — Parcours</span><h2>Sept étapes, un dossier toujours lisible.</h2></div><p>Chaque étape réunit sa checklist, les pièces attendues, les notes de suivi, le statut du dossier et le lien vers la ressource officielle.</p></div>
          <div className="journey-grid">{STEP_DEFINITIONS.map((step, index) => { const Icon = STEP_ICONS[index]; return <article className="journey-card" key={step.key} style={{ '--journey-color': step.color }}><div className="journey-number">0{step.order}</div><span><Icon size={20} /></span><h3>{step.title}</h3><p>{step.description}</p><small>{step.eyebrow}</small></article> })}</div>
        </section>

        <section className="workflow-section" id="pilotage">
          <div className="section-heading light"><div><span className="section-number">02 — Pilotage</span><h2>Chaque centre avance au bon rythme.</h2></div><p>Le tableau de bord rassemble l’avancement, les pièces manquantes, les échéances et les actions prioritaires sur tous les centres accompagnés.</p></div>
          <div className="admin-feature-grid"><article><span>01</span><h3>Multi-centres</h3><p>Basculez d’un organisme à l’autre sans perdre le contexte du dossier.</p></article><article><span>02</span><h3>Checklists vivantes</h3><p>Validez chaque action et observez la progression se recalculer automatiquement.</p></article><article><span>03</span><h3>Documents</h3><p>Classez les pièces par démarche et contrôlez leur statut avant dépôt.</p></article><article><span>04</span><h3>Échéances</h3><p>Anticipez les audits, renouvellements et obligations annuelles.</p></article></div>
        </section>

        <section className="marketing-section admin-security-section" id="securite">
          <div><span className="section-number">03 — Accès privé</span><h2>Votre espace après validation.</h2><p>Chaque création de compte fait l’objet d’une demande. Un administrateur de la plateforme vérifie et active l’accès avant que les outils CRM, LMS, facturation et conformité deviennent disponibles.</p><ul><li><Check /> Authentification Supabase</li><li><Check /> Validation humaine du compte</li><li><Check /> Espace organisme isolé</li><li><Check /> Tous les modules après acceptation</li></ul></div>
          <div className="admin-access-card"><ShieldCheck size={34} /><span>ESPACE PROTÉGÉ</span><h3>Accès sur validation</h3><p>Envoyez votre demande. Après acceptation, votre compte bénéficie de tous les avantages du site.</p><button className="btn btn-primary" onClick={openSignup}>Demander un compte</button><button className="auth-switch" onClick={openLogin}>J’ai déjà un compte</button></div>
        </section>
      </main>

      <footer className="marketing-footer"><a className="marketing-logo" href="#top"><span><Sparkles size={18} /></span>NovaForma</a><p>Création et conformité des organismes de formation.</p><span>© 2026 · Espace administrateur</span></footer>

      {mode && (
        <div className="auth-overlay" onMouseDown={(event) => event.target === event.currentTarget && setMode(null)}>
          <div className="auth-modal">
            <button className="auth-close" onClick={() => setMode(null)} aria-label="Fermer"><X size={19} /></button>
            <div className="auth-brand"><span><Sparkles size={18} /></span>NovaForma</div>
            <h2>{mode === 'signup' ? 'Demande de création de compte' : 'Connexion à votre espace'}</h2>
            <p>{mode === 'signup' ? 'Renseignez vos informations. Un administrateur validera votre accès.' : 'Accédez aux outils de votre organisme.'}</p>
            <form onSubmit={mode === 'signup' ? submitSignup : submitLogin}>
              {error && <div className="auth-error">{error}</div>}
              {success && <div className="auth-success">{success}</div>}
              {mode === 'signup' && <>
                <label>Nom complet<div className="auth-input"><UserPlus size={16} /><input value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="Votre nom et prénom" required /></div></label>
                <label>Nom de l’organisme<div className="auth-input"><BriefcaseBusiness size={16} /><input value={form.organizationName} onChange={(event) => setForm({ ...form, organizationName: event.target.value })} placeholder="Mon organisme de formation" required /></div></label>
                <label>Téléphone<div className="auth-input"><Phone size={16} /><input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="06 00 00 00 00" /></div></label>
              </>}
              <label>Adresse e-mail<div className="auth-input"><Mail size={16} /><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="admin@cabinet.fr" required /></div></label>
              {mode === 'login' && <label>Mot de passe<div className="auth-input"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} minLength={10} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /><button type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>}
              <button className="btn btn-primary auth-submit" disabled={loading}>{loading ? 'Traitement…' : mode === 'signup' ? 'Envoyer ma demande' : 'Ouvrir mon espace'} <ArrowRight size={16} /></button>
              {mode === 'signup' ? <button type="button" className="auth-switch" onClick={openLogin}>J’ai déjà un compte</button> : <><button type="button" className="auth-switch" onClick={submitReset} disabled={loading}>Mot de passe oublié ?</button><button type="button" className="auth-switch" onClick={openSignup}>Créer un compte</button></>}
            </form>
            <div className="admin-login-notice"><ShieldCheck size={15} /><span>{mode === 'signup' ? 'Aucun compte Auth n’est créé avant la validation d’un administrateur.' : 'Connexion sécurisée et données isolées par organisme.'}</span></div>
          </div>
        </div>
      )}
    </div>
  )
}
