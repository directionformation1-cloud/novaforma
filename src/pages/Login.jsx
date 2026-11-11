import { useState } from 'react'
import { useAuth } from '../context'
import {
  ArrowRight, BarChart3, BookOpenCheck, Building2, CalendarCheck2, Check, Eye,
  EyeOff, FileCheck2, GraduationCap, LockKeyhole, Mail, Menu, ShieldCheck,
  Sparkles, Users, WalletCards, X,
} from 'lucide-react'

const MODULES = [
  { icon: BarChart3, title: 'Pilotage', text: 'Indicateurs, alertes et BPF réunis en temps réel.', color: '#6d5dfc' },
  { icon: Users, title: 'CRM', text: 'Prospects, entreprises et contacts jusqu’à l’inscription.', color: '#ff7a59' },
  { icon: WalletCards, title: 'Finance', text: 'Financements, devis, factures, avoirs et règlements.', color: '#f5b942' },
  { icon: BookOpenCheck, title: 'LMS', text: 'Programmes, parcours, cours, quiz et suivi de progression.', color: '#23b5a9' },
  { icon: CalendarCheck2, title: 'Sessions', text: 'Agenda, salles, formateurs et émargement numérique.', color: '#4f8cff' },
  { icon: GraduationCap, title: 'CFA', text: 'Contrats, missions en entreprise et livrets d’apprentissage.', color: '#c86dd7' },
  { icon: ShieldCheck, title: 'Qualiopi', text: '33 indicateurs, preuves et préparation continue à l’audit.', color: '#ff5f7a' },
  { icon: Building2, title: 'Administration', text: 'Rôles, organismes, intégrations et apparence.', color: '#8f9aab' },
]

export default function Login({ initialMode = null }) {
  const { login, register, resetPassword } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mode, setMode] = useState(initialMode)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [signupForm, setSignupForm] = useState({ name: '', email: '', organization: '', password: '' })

  const openModal = (nextMode) => {
    setMode(nextMode)
    setMenuOpen(false)
    setError('')
    setNotice('')
  }

  const submitLogin = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setNotice('')
    const result = await login(loginForm.email, loginForm.password)
    if (!result.success) setError(result.error)
    setLoading(false)
  }

  const submitSignup = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setNotice('')
    const result = await register(signupForm)
    if (!result.success) setError(result.error)
    else if (result.requiresConfirmation) {
      setNotice('Votre espace est créé. Consultez votre e-mail pour confirmer votre adresse.')
      setMode('login')
      setLoginForm((current) => ({ ...current, email: signupForm.email }))
    }
    setLoading(false)
  }

  const submitResetPassword = async () => {
    setError('')
    setNotice('')
    const result = await resetPassword(loginForm.email)
    if (!result.success) setError(result.error)
    else setNotice('Un lien de réinitialisation vient de vous être envoyé.')
  }

  return (
    <div className="marketing-page">
      <header className="marketing-header">
        <a className="marketing-logo" href="#top"><span><Sparkles size={19} /></span>NovaForma</a>
        <nav className={menuOpen ? 'is-open' : ''} aria-label="Navigation du site">
          <a href="#modules" onClick={() => setMenuOpen(false)}>Modules</a>
          <a href="#workflow" onClick={() => setMenuOpen(false)}>Fonctionnement</a>
          <a href="#security" onClick={() => setMenuOpen(false)}>Conformité</a>
          <a href="#pricing" onClick={() => setMenuOpen(false)}>Tarifs</a>
          <button className="link-button" onClick={() => openModal('login')}>Se connecter</button>
          <button className="btn btn-primary btn-sm" onClick={() => openModal('signup')}>Essayer gratuitement</button>
        </nav>
        <button className="marketing-menu" onClick={() => setMenuOpen((value) => !value)} aria-label="Menu">
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main id="top">
        <section className="marketing-hero">
          <div className="hero-copy">
            <div className="eyebrow"><span>Nouveau</span> Catalogue public & dossier Qualiopi intelligent</div>
            <h1>Votre organisme de formation, <em>enfin fluide.</em></h1>
            <p>CRM, LMS, CFA, sessions, émargements, factures et conformité : toutes vos équipes travaillent depuis le même dossier apprenant.</p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={() => openModal('signup')}>Démarrer 14 jours gratuits <ArrowRight size={17} /></button>
              <button className="btn btn-secondary btn-lg" onClick={() => openModal('login')}>Explorer la démo</button>
            </div>
            <div className="hero-proof"><Check size={16} /> Sans carte bancaire <Check size={16} /> Données hébergées en Europe <Check size={16} /> Prêt Qualiopi</div>
          </div>

          <div className="hero-product" aria-label="Aperçu du produit">
            <div className="product-window">
              <div className="product-window-top"><span /><span /><span /><b>Tableau de bord · NovaForma</b></div>
              <div className="product-window-body">
                <div className="product-mini-sidebar">
                  <div className="mini-logo"><Sparkles size={14} /></div>
                  {[0, 1, 2, 3, 4, 5].map((item) => <i key={item} className={item === 0 ? 'active' : ''} />)}
                </div>
                <div className="product-dashboard">
                  <span className="fake-kicker">VUE D’ENSEMBLE</span>
                  <h3>Bonjour Maya 👋</h3>
                  <div className="fake-stats"><span><b>48</b>apprenants</span><span><b>6</b>sessions</span><span><b>51k€</b>pipeline</span></div>
                  <div className="fake-chart"><i /><i /><i /><i /><i /><i /><i /></div>
                  <div className="fake-rows"><span /><span /><span /></div>
                </div>
              </div>
            </div>
            <div className="floating-card floating-attendance"><FileCheck2 size={18} /><span><b>Émargement signé</b><small>Horodaté · inaltérable</small></span></div>
            <div className="floating-card floating-quality"><ShieldCheck size={18} /><span><b>Qualiopi · 82 %</b><small>27 preuves valides</small></span></div>
          </div>
        </section>

        <section className="trust-strip">
          <span>Conçu pour</span><b>Organismes de formation</b><b>CFA</b><b>Formateurs indépendants</b><b>Cabinets Qualiopi</b>
        </section>

        <section className="marketing-section" id="modules">
          <div className="section-heading">
            <div><span className="section-number">01 — Modules</span><h2>Un seul outil. Huit métiers connectés.</h2></div>
            <p>Chaque action alimente automatiquement les autres modules. Moins de ressaisie, plus de traçabilité.</p>
          </div>
          <div className="module-grid">
            {MODULES.map((module) => {
              const Icon = module.icon
              return <article className="module-card" key={module.title} style={{ '--module-color': module.color }}><div><Icon size={20} /></div><h3>{module.title}</h3><p>{module.text}</p><span>Découvrir <ArrowRight size={14} /></span></article>
            })}
          </div>
        </section>

        <section className="workflow-section" id="workflow">
          <div className="section-heading light">
            <div><span className="section-number">02 — Flux métier</span><h2>Une inscription déclenche toute la chaîne.</h2></div>
            <p>Du premier contact au certificat de réalisation, l’information reste reliée et exploitable.</p>
          </div>
          <div className="workflow-grid">
            {['Prospect qualifié', 'Convention signée', 'Session planifiée', 'Émargement validé', 'Facture débloquée'].map((step, index) => (
              <div className="workflow-step" key={step}><span>0{index + 1}</span><b>{step}</b>{index < 4 && <ArrowRight size={18} />}</div>
            ))}
          </div>
        </section>

        <section className="marketing-section security-section" id="security">
          <div className="security-copy"><span className="section-number">03 — Conformité</span><h2>Des preuves solides, pas une promesse marketing.</h2><p>Les signatures, horodatages et opérations sensibles sont conservés dans un journal d’audit chaîné. Votre préparation Qualiopi avance toute l’année.</p><ul><li><Check /> Émargements numériques horodatés</li><li><Check /> 7 critères et 33 indicateurs suivis</li><li><Check /> Numérotation continue des factures</li><li><Check /> Isolation des données par organisme</li></ul></div>
          <div className="audit-card"><div className="audit-card-head"><ShieldCheck /><span>Journal d’audit</span><b>INTÈGRE</b></div>{['Émargement signé · Y. Benali', 'Facture FAC-2026-042 générée', 'Programme Excel publié'].map((row, index) => <div className="audit-line" key={row}><span>09:{String(index * 13 + 2).padStart(2, '0')}</span><p>{row}<small>sha256 · {['9f3c…e81a', '3bb8…1c0f', 'c127…73de'][index]}</small></p><Check /></div>)}</div>
        </section>

        <section className="pricing-section" id="pricing">
          <span className="section-number">04 — Tarifs</span><h2>Commencez simplement, évoluez sans migration.</h2>
          <div className="pricing-card"><div><span>Offre Pro</span><h3>Tout NovaForma</h3><p>Pour les organismes qui veulent centraliser le commercial, la pédagogie, la finance et la qualité.</p></div><div className="price"><b>89 €</b><span>HT / mois</span><button className="btn btn-primary" onClick={() => openModal('signup')}>Essayer gratuitement</button></div><ul><li><Check /> Jusqu’à 250 apprenants actifs</li><li><Check /> Tous les modules</li><li><Check /> Utilisateurs illimités</li><li><Check /> Support prioritaire</li></ul></div>
        </section>
      </main>

      <footer className="marketing-footer"><a className="marketing-logo" href="#top"><span><Sparkles size={18} /></span>NovaForma</a><p>Le système d’exploitation des organismes de formation.</p><span>© 2026 NovaForma · Démonstration</span></footer>

      {mode && (
        <div className="auth-overlay" onMouseDown={(event) => event.target === event.currentTarget && setMode(null)}>
          <div className="auth-modal">
            <button className="auth-close" onClick={() => setMode(null)} aria-label="Fermer"><X size={19} /></button>
            <div className="auth-brand"><span><Sparkles size={18} /></span>NovaForma</div>
            <h2>{mode === 'login' ? 'Heureuse de vous revoir.' : 'Créez votre espace.'}</h2>
            <p>{mode === 'login' ? 'Connectez-vous à votre organisme.' : '14 jours gratuits, sans carte bancaire.'}</p>

            {mode === 'login' ? (
              <form onSubmit={submitLogin}>
                {error && <div className="auth-error">{error}</div>}
                {notice && <div className="auth-success">{notice}</div>}
                <label>Adresse e-mail<div className="auth-input"><Mail size={16} /><input type="email" value={loginForm.email} onChange={(event) => setLoginForm({ ...loginForm, email: event.target.value })} placeholder="vous@organisme.fr" required /></div></label>
                <label>Mot de passe<div className="auth-input"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} value={loginForm.password} onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })} required /><button type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
                <button className="btn btn-primary auth-submit" disabled={loading}>{loading ? 'Connexion…' : 'Se connecter'} <ArrowRight size={16} /></button>
                <button type="button" className="auth-switch" onClick={submitResetPassword}>Mot de passe oublié ?</button>
                <button type="button" className="auth-switch" onClick={() => openModal('signup')}>Pas encore de compte ? Créer mon espace</button>
              </form>
            ) : (
              <form onSubmit={submitSignup}>
                {error && <div className="auth-error">{error}</div>}
                <label>Nom complet<input className="form-input" value={signupForm.name} onChange={(event) => setSignupForm({ ...signupForm, name: event.target.value })} required /></label>
                <label>Organisme<input className="form-input" value={signupForm.organization} onChange={(event) => setSignupForm({ ...signupForm, organization: event.target.value })} required /></label>
                <label>Adresse e-mail<input className="form-input" type="email" value={signupForm.email} onChange={(event) => setSignupForm({ ...signupForm, email: event.target.value })} required /></label>
                <label>Mot de passe<input className="form-input" type="password" minLength="8" value={signupForm.password} onChange={(event) => setSignupForm({ ...signupForm, password: event.target.value })} required /></label>
                <button className="btn btn-primary auth-submit" disabled={loading}>{loading ? 'Création…' : 'Créer mon espace'} <ArrowRight size={16} /></button>
                <button type="button" className="auth-switch" onClick={() => openModal('login')}>Déjà un compte ? Se connecter</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
