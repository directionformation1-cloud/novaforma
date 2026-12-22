import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, KeyRound, Sparkles } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context'

function linkError() {
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  const code = hash.get('error_code') || query.get('error_code')
  const description = hash.get('error_description') || query.get('error_description')
  if (code === 'otp_expired') return 'Ce lien d’invitation a expiré. Demandez à un administrateur de le renvoyer.'
  if (description) return decodeURIComponent(description.replace(/\+/g, ' '))
  return 'Ce lien est invalide, expiré ou a déjà été utilisé. Demandez une nouvelle invitation à un administrateur.'
}

export default function AcceptAccountInvitation() {
  const { user, refreshUser, logout } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const continueToOnboarding = async () => {
    await refreshUser()
    window.history.replaceState({}, '', '/admin')
    window.location.reload()
  }

  const submit = async event => {
    event.preventDefault()
    setError('')
    if (password.length < 10) return setError('Le mot de passe doit contenir au moins 10 caractères.')
    if (password !== confirmation) return setError('Les deux mots de passe ne correspondent pas.')
    setBusy(true)
    const { error: passwordError } = await supabase.auth.updateUser({ password })
    if (passwordError) {
      setError(passwordError.message)
      setBusy(false)
      return
    }
    const { error: acceptanceError } = await supabase.rpc('accept_account_invitation')
    if (acceptanceError) {
      setError(acceptanceError.message)
      setBusy(false)
      return
    }
    await continueToOnboarding()
  }

  if (!user || (!user.invitationAccepted && user.accountStatus !== 'invited')) {
    return <main className="access-flow-page"><section className="access-flow-card">
      <div className="access-flow-brand">NOVA<span>FORMA</span></div>
      <span className="access-flow-icon"><AlertTriangle size={30} /></span>
      <p className="workspace-kicker">INVITATION INDISPONIBLE</p>
      <h1>Impossible d’ouvrir l’invitation</h1>
      <p>{user ? 'Cette session ne correspond pas à une invitation en attente. Déconnectez-vous avant d’ouvrir le lien reçu par e-mail.' : linkError()}</p>
      {user ? <button className="btn btn-primary" onClick={logout}>Se déconnecter</button> : <a className="btn btn-primary" href="/">Retour à l’accueil</a>}
    </section></main>
  }

  if (user.invitationAccepted) {
    return <main className="access-flow-page"><section className="access-flow-card">
      <div className="access-flow-brand">NOVA<span>FORMA</span></div>
      <span className="access-flow-icon"><CheckCircle2 size={30} /></span>
      <p className="workspace-kicker">INVITATION ACCEPTÉE</p>
      <h1>Votre compte est sécurisé</h1>
      <p>Continuez vers la configuration de votre entreprise.</p>
      <button className="btn btn-primary" onClick={continueToOnboarding}>Continuer</button>
    </section></main>
  }

  return <main className="access-flow-page"><section className="access-flow-card invitation-password-card">
    <div className="access-flow-brand">NOVA<span>FORMA</span></div>
    <span className="access-flow-icon"><Sparkles size={30} /></span>
    <p className="workspace-kicker">INVITATION SÉCURISÉE</p>
    <h1>Choisissez votre mot de passe</h1>
    <p>Définissez un mot de passe personnel avant de renseigner les informations de votre entreprise.</p>
    <form className="workspace-form" onSubmit={submit}>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <label className="workspace-field"><span>Nouveau mot de passe</span><div className="auth-input"><KeyRound size={17} /><input type={showPassword ? 'text' : 'password'} minLength="10" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} required /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label="Afficher le mot de passe">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
      <label className="workspace-field"><span>Confirmer le mot de passe</span><div className="auth-input"><KeyRound size={17} /><input type={showPassword ? 'text' : 'password'} minLength="10" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} required /></div></label>
      <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Sécurisation du compte…' : 'Valider et configurer mon entreprise'}</button>
    </form>
    <button className="auth-switch" onClick={logout}>Utiliser un autre compte</button>
  </section></main>
}

