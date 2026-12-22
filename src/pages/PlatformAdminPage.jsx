import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Clock3, LogOut, MailCheck, RefreshCw, Send, ShieldCheck, ShieldOff, UserCheck, UserX, X } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context'

const dateTime = value => value ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—'

function DecisionModal({ request, action, busy, onClose, onSubmit }) {
  const [reason, setReason] = useState('')
  const title = action === 'reject' ? 'Refuser la demande' : action === 'suspend' ? 'Suspendre le compte' : 'Réactiver le compte'
  return <div className="modal-overlay" onMouseDown={event => event.target === event.currentTarget && onClose()}><div className="workspace-modal"><div className="workspace-modal-head"><div><h2>{title}</h2><p>{request.full_name} · {request.email}</p></div><button className="icon-button" onClick={onClose}><X size={18} /></button></div><form className="workspace-form" onSubmit={event => { event.preventDefault(); onSubmit(reason) }}><label className="workspace-field"><span>Motif {action === 'reactivate' ? '(note facultative)' : '(facultatif)'}</span><textarea className="form-input" value={reason} onChange={event => setReason(event.target.value)} /></label><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={busy}>Confirmer</button></div></form></div></div>
}

export default function PlatformAdminPage() {
  const { user, logout } = useAuth()
  const [requests, setRequests] = useState([])
  const [audit, setAudit] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const [requestResult, auditResult] = await Promise.all([
      supabase.from('account_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('platform_audit_events').select('*').order('created_at', { ascending: false }).limit(100),
    ])
    if (requestResult.error) setError(requestResult.error.message)
    else setRequests(requestResult.data || [])
    if (auditResult.error && !requestResult.error) setError(auditResult.error.message)
    else setAudit(auditResult.data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const approve = async request => {
    setBusyId(request.id); setError(''); setSuccess('')
    try {
      const { error: inviteError } = await supabase.functions.invoke('account-invitations', {
        body: { requestId: request.id, action: 'approve' },
      })
      if (inviteError) {
        let message = inviteError.message
        try {
          const payload = await inviteError.context?.json()
          if (payload?.error) message = payload.error
        } catch { /* Keep the transport error when no JSON body is available. */ }
        await load()
        setError(message)
      }
      else {
        await load()
        setSuccess(`La demande de ${request.full_name} a été acceptée et l’invitation a été envoyée.`)
      }
    } catch (cause) {
      setError(cause.message || 'Impossible de traiter cette demande.')
    } finally {
      setBusyId('')
    }
  }

  const resend = async request => {
    setBusyId(request.id); setError(''); setSuccess('')
    try {
      const { error: inviteError } = await supabase.functions.invoke('account-invitations', {
        body: { requestId: request.id, action: 'resend' },
      })
      let failure = ''
      if (inviteError) {
        let message = inviteError.message
        try {
          const payload = await inviteError.context?.json()
          if (payload?.error) message = payload.error
        } catch { /* Keep the transport error when no JSON body is available. */ }
        failure = message
      } else setSuccess(`Une nouvelle invitation a été envoyée à ${request.email}.`)
      await load()
      if (failure) setError(failure)
    } catch (cause) {
      setError(cause.message || 'Impossible de renvoyer cette invitation.')
    } finally {
      setBusyId('')
    }
  }

  const decide = async reason => {
    if (!modal?.request?.id) return
    const { request, action } = modal
    setBusyId(request.id); setError(''); setSuccess('')
    const result = action === 'reject'
      ? await supabase.rpc('reject_account_request', { p_request_id: request.id, p_reason: reason.trim() || null })
      : await supabase.rpc('set_account_suspension', { p_request_id: request.id, p_suspended: action === 'suspend', p_reason: reason.trim() || null })
    if (result.error) setError(result.error.message)
    else {
      setModal(null)
      await load()
      setSuccess(action === 'reject' ? `La demande de ${request.full_name} a été refusée.` : action === 'suspend' ? `Le compte de ${request.full_name} a été suspendu.` : `Le compte de ${request.full_name} a été réactivé.`)
    }
    setBusyId('')
  }

  const pending = requests.filter(request => request.status === 'pending')
  const approved = requests.filter(request => request.status === 'approved')
  const invited = requests.filter(request => request.status === 'invited')
  const active = requests.filter(request => request.status === 'active' && request.id !== user.id)
  const suspended = requests.filter(request => request.status === 'suspended')
  const rejected = requests.filter(request => request.status === 'rejected')

  return <div className="platform-admin-page">
    <header className="platform-admin-header"><div><div className="access-flow-brand">NOVA<span>FORMA</span></div><p>Administration de la plateforme · aucun accès aux données métier des organisations</p></div><div><span className="topbar-admin-badge"><ShieldCheck size={14} /> Administrateur plateforme</span><button className="btn btn-secondary" onClick={logout}><LogOut size={16} /> Se déconnecter</button></div></header>
    <main className="platform-admin-content">
      <div className="workspace-page-header"><div><span className="workspace-kicker">ACCÈS ET DÉCISIONS</span><h1>Demandes de comptes</h1><p>Acceptez une demande pour envoyer automatiquement une invitation sécurisée, puis suivez l’activation et l’onboarding.</p></div><button className="btn btn-secondary" onClick={load} disabled={loading}><RefreshCw size={16} /> Actualiser</button></div>
      {error && <div className="auth-error" role="alert">{error}</div>}
      {success && <div className="auth-success" role="status">{success}</div>}
      <div className="account-request-summary"><article><strong>{pending.length}</strong><span>en attente</span></article><article><strong>{invited.length}</strong><span>invités</span></article><article><strong>{approved.length}</strong><span>onboarding</span></article><article><strong>{active.length}</strong><span>actifs</span></article><article><strong>{suspended.length}</strong><span>suspendus</span></article></div>

      <section className="workspace-card account-requests-panel"><div className="card-title"><div><span>À TRAITER</span><h2>Nouvelles demandes</h2></div></div>
        {loading ? <p>Chargement…</p> : pending.length ? <div className="account-request-list">{pending.map(request => <article key={request.id}><span className="center-monogram">{request.full_name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span><div><h3>{request.full_name}</h3><p>{request.organization_name}</p><small>{request.email}{request.phone ? ` · ${request.phone}` : ''} · {dateTime(request.created_at)}</small><span className="verification-chip"><Clock3 size={13} />Compte Auth non créé avant approbation</span></div><div className="account-request-actions"><button className="btn btn-secondary btn-sm" disabled={Boolean(busyId)} onClick={() => setModal({ request, action: 'reject' })}><UserX size={15} /> Refuser</button><button className="btn btn-primary btn-sm" disabled={Boolean(busyId)} onClick={() => approve(request)}><UserCheck size={15} /> {busyId === request.id ? 'Invitation…' : 'Accepter et inviter'}</button></div></article>)}</div> : <p>Aucune demande en attente.</p>}
      </section>

      <section className="workspace-card"><div className="card-title"><div><span>COMPTES</span><h2>Accès approuvés</h2></div></div><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Compte</th><th>Organisation demandée</th><th>État</th><th>Décision</th><th>Action</th></tr></thead><tbody>
        {[...invited, ...approved, ...active, ...suspended].map(request => <tr key={request.id}><td><strong>{request.full_name}</strong><br /><small>{request.email}</small>{request.invitation_error && <span className="invitation-error"><AlertTriangle size={12} /> {request.invitation_error}</span>}</td><td>{request.organization_name}</td><td><span className={`status-pill ${request.status === 'suspended' ? 'danger' : request.status === 'active' ? 'success' : 'warning'}`}>{request.status === 'active' ? 'Actif' : request.status === 'invited' ? 'Invitation envoyée' : request.status === 'approved' ? request.invitation_accepted_at ? 'Onboarding à terminer' : 'Envoi à relancer' : 'Suspendu'}</span></td><td>{dateTime(request.reviewed_at)}</td><td>{request.status === 'active' ? <button className="btn btn-secondary btn-sm" onClick={() => setModal({ request, action: 'suspend' })}><ShieldOff size={14} /> Suspendre</button> : request.status === 'suspended' ? <button className="btn btn-primary btn-sm" onClick={() => setModal({ request, action: 'reactivate' })}>Réactiver</button> : request.status === 'invited' || (request.status === 'approved' && !request.invitation_accepted_at) ? <button className="btn btn-secondary btn-sm" disabled={Boolean(busyId)} onClick={() => resend(request)}>{request.status === 'invited' ? <MailCheck size={14} /> : <Send size={14} />} {busyId === request.id ? 'Envoi…' : 'Renvoyer'}</button> : '—'}</td></tr>)}
      </tbody></table></div>{![...invited, ...approved, ...active, ...suspended].length && <p>Aucun accès approuvé.</p>}</section>

      <section className="workspace-card"><div className="card-title"><div><span>HISTORIQUE IMMUABLE</span><h2>Décisions de plateforme</h2></div></div><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Date</th><th>Compte</th><th>Décision</th><th>Transition</th><th>Motif</th></tr></thead><tbody>{audit.map(event => { const request = requests.find(item => item.id === event.request_id); return <tr key={event.id}><td>{dateTime(event.created_at)}</td><td>{request?.email || 'Compte supprimé'}</td><td>{event.action}</td><td>{event.previous_status || '—'} → {event.new_status}</td><td>{event.reason || '—'}</td></tr> })}</tbody></table></div>{!audit.length && <p>Aucune décision enregistrée.</p>}
        {rejected.length > 0 && <div style={{ marginTop: 14 }}><p className="nf-help">{rejected.length} demande{rejected.length > 1 ? 's' : ''} refusée{rejected.length > 1 ? 's' : ''}, conservée{rejected.length > 1 ? 's' : ''} dans l’historique.</p><div className="nf-actions" style={{ marginTop: 8 }}>{rejected.map(req => <button key={req.id} className="btn btn-secondary btn-sm" disabled={Boolean(busyId)} onClick={() => approve(req)}><UserCheck size={14} /> Accepter finalement {req.full_name}</button>)}</div></div>}
      </section>
    </main>
    {modal && <DecisionModal {...modal} busy={busyId === modal.request.id} onClose={() => setModal(null)} onSubmit={decide} />}
  </div>
}
