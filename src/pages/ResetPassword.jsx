import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context'

export default function ResetPassword() {
  const { user, logout } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const submit = async event => {
    event.preventDefault()
    setError('')
    if (password !== confirmation) {
      setError('Les deux mots de passe doivent être identiques.')
      return
    }
    setBusy(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      setPassword('')
      setConfirmation('')
      setSuccess(true)
    } catch (cause) {
      setError(cause.message || 'Impossible de modifier le mot de passe.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="access-denied"><section className="workspace-card" style={{ width: 'min(100%, 460px)', textAlign: 'left' }}>
    <span className="workspace-kicker">NOVAFORMA</span>
    <h1>Nouveau mot de passe</h1>
    {success ? <p role="status">Votre mot de passe a été modifié. Revenez à la connexion pour utiliser le nouveau mot de passe.</p>
      : !user ? <p role="alert">Ce lien est expiré ou ne contient pas de session valide. Revenez à la connexion et demandez un nouveau lien avec « Mot de passe oublié ».</p>
        : <form className="workspace-form" onSubmit={submit}>
          <label className="workspace-field"><span>Nouveau mot de passe (10 caractères minimum)</span><input className="form-input" type="password" autoComplete="new-password" minLength={10} required value={password} onChange={event => setPassword(event.target.value)} /></label>
          <label className="workspace-field"><span>Confirmer le nouveau mot de passe</span><input className="form-input" type="password" autoComplete="new-password" minLength={10} required value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>
          {error && <p role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer mon mot de passe'}</button>
        </form>}
    <button className="btn btn-secondary" type="button" disabled={busy} onClick={logout}>Retour à la connexion</button>
  </section></div>
}
