import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Copy, MailPlus, RefreshCw, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { useApp, useAuth } from '../context'
import { ROLE_LABELS } from '../permissions'

const INVITABLE_ROLES = ['administrator', 'commercial', 'pedagogical_quality', 'trainer', 'learner', 'company', 'funder']

export function TeamPage() {
  const { user } = useAuth()
  const { invitations, addRecord, updateRecord, deleteRecord, reloadData } = useApp()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ email: '', role: 'trainer' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadTeam = useCallback(async () => {
    if (!user?.organizationId) return
    setLoading(true)
    const { data, error: rpcError } = await supabase.rpc('list_organization_team', { p_organization_id: user.organizationId })
    if (rpcError) setError(rpcError.message)
    else setMembers(data || [])
    setLoading(false)
  }, [user?.organizationId])

  useEffect(() => {
    loadTeam()
  }, [loadTeam])

  const invite = async event => {
    event.preventDefault()
    setBusy(true); setError(''); setSuccess('')
    const { data, error: rpcError } = await supabase.rpc('invite_organization_member', {
      p_organization_id: user.organizationId,
      p_email: form.email,
      p_role: form.role,
    })
    if (rpcError) {
      // Fallback to direct table insert if RPC not deployed yet
      const fallback = await addRecord('invitations', { email: form.email.trim().toLowerCase(), role: form.role })
      if (fallback.error) setError(rpcError.message)
      else {
        setSuccess(`Invitation créée pour ${form.email}.`)
        setForm({ email: '', role: 'trainer' })
      }
    } else {
      const link = `${window.location.origin}/?invite=${data.token}`
      setSuccess(`Invitation créée ! Lien à transmettre : ${link}`)
      setForm({ email: '', role: 'trainer' })
      await reloadData()
    }
    setBusy(false)
  }

  const copyLink = async token => {
    const link = `${window.location.origin}/?invite=${token}`
    await navigator.clipboard?.writeText(link)
    setSuccess(`Lien copié : ${link}`)
  }

  const revoke = async id => {
    const result = await updateRecord('invitations', id, { revoked_at: new Date().toISOString() })
    if (result.error) setError(result.error.message)
  }

  const changeRole = async (member, newRole) => {
    setError('')
    const { error: updateError } = await supabase
      .from('organization_members')
      .update({ role: newRole })
      .eq('organization_id', user.organizationId)
      .eq('user_id', member.user_id)
    if (updateError) setError(updateError.message)
    else await loadTeam()
  }

  const removeMember = async member => {
    if (!window.confirm(`Retirer ${member.full_name || member.email} de l’organisation ?`)) return
    setError('')
    const { error: deleteError } = await supabase
      .from('organization_members')
      .delete()
      .eq('organization_id', user.organizationId)
      .eq('user_id', member.user_id)
    if (deleteError) setError(deleteError.message)
    else await loadTeam()
  }

  return (
    <div className="workspace-page ops-page nf-suite">
      <div className="workspace-page-header">
        <div>
          <span className="workspace-kicker">ÉQUIPE & ACCÈS</span>
          <h1>Équipe, rôles & invitations</h1>
          <p>Invitez des collaborateurs, formateurs, apprenants, entreprises ou financeurs avec des permissions isolées.</p>
        </div>
        <button className="btn btn-secondary" onClick={loadTeam}><RefreshCw size={15} /> Actualiser</button>
      </div>

      {error && <div className="auth-error" role="alert">{error}</div>}
      {success && <div className="auth-success" role="status">{success}</div>}

      <section className="workspace-card">
        <div className="card-title"><div><span>NOUVELLE INVITATION</span><h2>Inviter un membre ou un portail externe</h2></div><MailPlus size={19} /></div>
        <form className="workspace-form" onSubmit={invite}>
          <div className="ops-form-grid">
            <label className="workspace-field">
              <span>Adresse e-mail *</span>
              <input className="form-input" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="prenom.nom@domaine.fr" />
            </label>
            <label className="workspace-field">
              <span>Rôle attribué</span>
              <select className="form-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                {INVITABLE_ROLES.map(role => <option key={role} value={role}>{ROLE_LABELS[role] || role}</option>)}
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={busy}><UserPlus size={15} /> {busy ? 'Création…' : 'Générer l’invitation'}</button>
          </div>
        </form>
      </section>

      <section className="workspace-card">
        <div className="card-title"><div><span>MEMBRES ACTIFS</span><h2>Utilisateurs de l’organisation</h2></div><ShieldCheck size={19} /></div>
        {loading ? <p className="nf-help">Chargement…</p> : (
          <div className="workspace-table-wrap">
            <table className="workspace-table">
              <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Actions</th></tr></thead>
              <tbody>
                {members.map(member => (
                  <tr key={member.user_id}>
                    <td><strong>{member.full_name || '—'}</strong></td>
                    <td>{member.email}</td>
                    <td>
                      {member.user_id === user.id || member.role === 'owner' ? (
                        <span className="status-pill success">{ROLE_LABELS[member.role] || member.role}</span>
                      ) : (
                        <select className="form-input" value={member.role} onChange={e => changeRole(member, e.target.value)}>
                          {INVITABLE_ROLES.map(role => <option key={role} value={role}>{ROLE_LABELS[role] || role}</option>)}
                        </select>
                      )}
                    </td>
                    <td>
                      {member.user_id !== user.id && member.role !== 'owner' && (
                        <button className="icon-button danger" title="Retirer" onClick={() => removeMember(member)}><Trash2 size={15} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="workspace-card">
        <div className="card-title"><div><span>INVITATIONS</span><h2>Liens émis (valides 14 jours)</h2></div></div>
        {invitations.length ? (
          <div className="workspace-table-wrap">
            <table className="workspace-table">
              <thead><tr><th>E-mail</th><th>Rôle</th><th>État</th><th>Expiration</th><th>Actions</th></tr></thead>
              <tbody>
                {invitations.map(inv => {
                  const expired = inv.expires_at && new Date(inv.expires_at) < new Date()
                  const state = inv.accepted_at ? 'Acceptée' : inv.revoked_at ? 'Révoquée' : expired ? 'Expirée' : 'En attente'
                  return (
                    <tr key={inv.id}>
                      <td>{inv.email}</td>
                      <td>{ROLE_LABELS[inv.role] || inv.role}</td>
                      <td><span className={`status-pill ${state === 'Acceptée' ? 'success' : state === 'En attente' ? 'warning' : 'muted'}`}>{state}</span></td>
                      <td>{inv.expires_at ? new Intl.DateTimeFormat('fr-FR').format(new Date(inv.expires_at)) : '—'}</td>
                      <td>
                        <div className="nf-actions">
                          {state === 'En attente' && (
                            <>
                              <button className="btn btn-secondary btn-sm" onClick={() => copyLink(inv.token)}><Copy size={13} /> Copier le lien</button>
                              <button className="btn btn-secondary btn-sm" onClick={() => revoke(inv.id)}>Révoquer</button>
                            </>
                          )}
                          {state !== 'Acceptée' && <button className="icon-button danger" onClick={() => deleteRecord('invitations', inv.id)}><Trash2 size={14} /></button>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="nf-help">Aucune invitation envoyée.</p>}
      </section>
    </div>
  )
}

export function CatalogRequestsPage() {
  const { catalogRequests, programs, addRecord, updateRecord } = useApp()
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const convertToCrm = async req => {
    setBusyId(req.id); setError(''); setMessage('')
    const program = programs.find(p => p.id === req.program_id)
    const contactResult = await addRecord('students', {
      name: req.full_name,
      email: req.email,
      phone: req.phone,
      company: req.company_name,
      enrollment_status: 'Prospect',
      program: program?.title || '',
      funding: req.funder_type,
      source: 'Catalogue en ligne',
      notes: req.message,
      progress: 0,
    })
    if (contactResult.error) { setError(contactResult.error.message); setBusyId(''); return }
    const oppResult = await addRecord('opportunities', {
      title: `${program?.title || 'Formation'} — ${req.full_name}`,
      contact_id: contactResult.data.id,
      program_id: req.program_id,
      company: req.company_name,
      value: Number(program?.price || 0),
      probability: 30,
      stage: 'Qualification',
      notes: req.message,
    })
    await updateRecord('catalogRequests', req.id, {
      status: 'Converti',
      converted_contact_id: contactResult.data.id,
      converted_opportunity_id: oppResult.data?.id || null,
    })
    setMessage(`${req.full_name} a été converti en prospect + opportunité dans le CRM.`)
    setBusyId('')
  }

  return (
    <div className="workspace-page ops-page nf-suite">
      <div className="workspace-page-header">
        <div>
          <span className="workspace-kicker">CATALOGUE EN LIGNE</span>
          <h1>Demandes d’inscription reçues</h1>
          <p>Convertissez les demandes issues de votre catalogue public en prospects et opportunités dans le pipeline CRM.</p>
        </div>
      </div>
      {error && <div className="auth-error">{error}</div>}
      {message && <div className="auth-success" role="status"><CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />{message}</div>}
      <section className="workspace-card">
        {catalogRequests.length ? (
          <div className="workspace-table-wrap">
            <table className="workspace-table">
              <thead><tr><th>Candidat</th><th>Formation</th><th>Financement</th><th>Statut</th><th>Actions</th></tr></thead>
              <tbody>
                {catalogRequests.map(req => {
                  const program = programs.find(p => p.id === req.program_id)
                  return (
                    <tr key={req.id}>
                      <td><strong>{req.full_name}</strong><br /><small>{req.email}{req.phone ? ` · ${req.phone}` : ''}{req.company_name ? ` · ${req.company_name}` : ''}</small></td>
                      <td>{program?.title || '—'}</td>
                      <td>{req.funder_type}</td>
                      <td><span className={`status-pill ${req.status === 'Converti' ? 'success' : 'warning'}`}>{req.status}</span></td>
                      <td>
                        {req.status !== 'Converti' && (
                          <button className="btn btn-primary btn-sm" disabled={busyId === req.id} onClick={() => convertToCrm(req)}>
                            {busyId === req.id ? 'Conversion…' : 'Convertir en CRM'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="nf-help">Aucune demande reçue depuis le catalogue public.</p>}
      </section>
    </div>
  )
}

export function AcceptInvitationView({ token, onDone }) {
  const { user, refreshUser } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [accepted, setAccepted] = useState(false)

  const accept = async () => {
    setBusy(true); setError('')
    const { error: rpcError } = await supabase.rpc('accept_organization_invitation', { p_token: token })
    if (rpcError) setError(rpcError.message)
    else {
      setAccepted(true)
      await refreshUser()
      setTimeout(onDone, 900)
    }
    setBusy(false)
  }

  return (
    <main className="access-flow-page">
      <section className="access-flow-card">
        <div className="access-flow-brand">NOVA<span>FORMA</span></div>
        <p className="workspace-kicker">INVITATION D’ÉQUIPE</p>
        <h1>Rejoindre votre organisation</h1>
        <p>Connecté en tant que <strong>{user?.email}</strong>. Cliquez ci-dessous pour accepter l’invitation et activer vos accès.</p>
        {error && <div className="auth-error">{error}</div>}
        {accepted && <div className="auth-success">Invitation acceptée ! Redirection…</div>}
        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy || accepted} onClick={accept}>{busy ? 'Validation…' : 'Accepter l’invitation'}</button>
          <button className="btn btn-secondary" onClick={onDone}>Ignorer</button>
        </div>
      </section>
    </main>
  )
}
