import { useState } from 'react'
import { useAuth } from '../context'
import { STEP_DEFINITIONS } from '../workflow'
import {
  ArrowRight, BriefcaseBusiness, Check, Eye, EyeOff, FileBadge, FolderCheck,
  GraduationCap, Landmark, LockKeyhole, Mail, Menu, ShieldCheck, Sparkles, X,
} from 'lucide-react'

const STEP_ICONS = [BriefcaseBusiness, FileBadge, ShieldCheck, GraduationCap, FolderCheck, Landmark, Check]

export default function Login({ initialMode = null }) {
  const { login, resetPassword } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mode, setMode] = useState(initialMode)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ email: '', password: '' })

  const openLogin = () => {
    setMode('login')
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
          <a href="#parcours" onClick={() => setMenuOpen(false)}>Les 7 étapes</a>
          <a href="#pilotage" onClick={() => setMenuOpen(false)}>Pilotage</a>
          <a href="#securite" onClick={() => setMenuOpen(false)}>Accès sécurisé</a>
          <button className="btn btn-primary btn-sm" onClick={openLogin}>Espace administrateur</button>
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
              <button className="btn btn-primary btn-lg" onClick={openLogin}>Accéder au cockpit admin <ArrowRight size={17} /></button>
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

        <section className="marketing-section" id="parcours">
          <div className="section-heading"><div><span className="section-number">01 — Parcours</span><h2>Sept étapes, un dossier toujours lisible.</h2></div><p>Chaque étape réunit sa checklist, les pièces attendues, les notes de suivi, le statut du dossier et le lien vers la ressource officielle.</p></div>
          <div className="journey-grid">{STEP_DEFINITIONS.map((step, index) => { const Icon = STEP_ICONS[index]; return <article className="journey-card" key={step.key} style={{ '--journey-color': step.color }}><div className="journey-number">0{step.order}</div><span><Icon size={20} /></span><h3>{step.title}</h3><p>{step.description}</p><small>{step.eyebrow}</small></article> })}</div>
        </section>

        <section className="workflow-section" id="pilotage">
          <div className="section-heading light"><div><span className="section-number">02 — Pilotage</span><h2>Chaque centre avance au bon rythme.</h2></div><p>Le tableau de bord rassemble l’avancement, les pièces manquantes, les échéances et les actions prioritaires sur tous les centres accompagnés.</p></div>
          <div className="admin-feature-grid"><article><span>01</span><h3>Multi-centres</h3><p>Basculez d’un organisme à l’autre sans perdre le contexte du dossier.</p></article><article><span>02</span><h3>Checklists vivantes</h3><p>Validez chaque action et observez la progression se recalculer automatiquement.</p></article><article><span>03</span><h3>Documents</h3><p>Classez les pièces par démarche et contrôlez leur statut avant dépôt.</p></article><article><span>04</span><h3>Échéances</h3><p>Anticipez les audits, renouvellements et obligations annuelles.</p></article></div>
        </section>

        <section className="marketing-section admin-security-section" id="securite">
          <div><span className="section-number">03 — Accès privé</span><h2>Un espace réservé à l’administrateur.</h2><p>Il n’existe aucune inscription publique ni abonnement éditeur. Seuls les comptes disposant du rôle administrateur peuvent ouvrir le cockpit et modifier les dossiers.</p><ul><li><Check /> Authentification Supabase</li><li><Check /> Contrôle du rôle après connexion</li><li><Check /> Journal des actions</li><li><Check /> Fonctions administratives sans verrou d’offre</li></ul></div>
          <div className="admin-access-card"><ShieldCheck size={34} /><span>ESPACE PROTÉGÉ</span><h3>Administration uniquement</h3><p>Les autres rôles sont automatiquement refusés après l’authentification.</p><button className="btn btn-primary" onClick={openLogin}>Se connecter</button></div>
        </section>
      </main>

      <footer className="marketing-footer"><a className="marketing-logo" href="#top"><span><Sparkles size={18} /></span>NovaForma</a><p>Création et conformité des organismes de formation.</p><span>© 2026 · Espace administrateur</span></footer>

      {mode && (
        <div className="auth-overlay" onMouseDown={(event) => event.target === event.currentTarget && setMode(null)}>
          <div className="auth-modal">
            <button className="auth-close" onClick={() => setMode(null)} aria-label="Fermer"><X size={19} /></button>
            <div className="auth-brand"><span><Sparkles size={18} /></span>NovaForma</div>
            <h2>Connexion administrateur</h2>
            <p>Accédez aux dossiers des centres accompagnés.</p>
            <form onSubmit={submitLogin}>
              {error && <div className="auth-error">{error}</div>}
              {success && <div className="auth-success">{success}</div>}
              <label>Adresse e-mail<div className="auth-input"><Mail size={16} /><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="admin@cabinet.fr" required /></div></label>
              <label>Mot de passe<div className="auth-input"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /><button type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
              <button className="btn btn-primary auth-submit" disabled={loading}>{loading ? 'Connexion…' : 'Ouvrir le cockpit'} <ArrowRight size={16} /></button>
              <button type="button" className="auth-switch" onClick={submitReset} disabled={loading}>Mot de passe oublié ?</button>
            </form>
            <div className="admin-login-notice"><ShieldCheck size={15} /><span>Aucune création de compte publique. Les accès sont attribués par l’administration.</span></div>
          </div>
        </div>
      )}
    </div>
  )
}
