import { useState } from 'react'
import { CheckCircle2, Copy, MessageSquarePlus, Plus, Trash2, X } from 'lucide-react'
import { useApp, useAuth } from '../context'
import { FUNDER_REQUIRED_DOCS, findDuplicates } from '../business'

export function InteractionsModal({ title, contactId = null, companyId = null, opportunityId = null, onClose }) {
  const { user } = useAuth()
  const { contactInteractions, addRecord, deleteRecord } = useApp()
  const [form, setForm] = useState({ channel: 'Appel', direction: 'Sortant', subject: '', summary: '', follow_up_date: '' })
  const [busy, setBusy] = useState(false)

  const items = contactInteractions.filter(item =>
    (contactId && item.contact_id === contactId)
    || (companyId && item.company_id === companyId)
    || (opportunityId && item.opportunity_id === opportunityId),
  )

  const submit = async event => {
    event.preventDefault()
    setBusy(true)
    const result = await addRecord('contactInteractions', {
      contact_id: contactId || null,
      company_id: companyId || null,
      opportunity_id: opportunityId || null,
      channel: form.channel,
      direction: form.direction,
      subject: form.subject,
      summary: form.summary,
      follow_up_date: form.follow_up_date || null,
      author_id: user?.id || null,
      author_name: user?.name || '',
    })
    if (!result.error) setForm({ channel: 'Appel', direction: 'Sortant', subject: '', summary: '', follow_up_date: '' })
    setBusy(false)
  }

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="workspace-modal nf-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="workspace-modal-head">
          <div><h2><MessageSquarePlus size={19} style={{ verticalAlign: 'middle', marginRight: 8 }} />{title}</h2><p>Historique centralisé des échanges, appels, e-mails et relances.</p></div>
          <button className="icon-button" aria-label="Fermer" onClick={onClose}><X size={18} /></button>
        </div>

        <form className="workspace-form" onSubmit={submit}>
          <div className="ops-form-grid">
            <label className="workspace-field"><span>Canal</span><select className="form-input" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })}><option>Appel</option><option>E-mail</option><option>Rendez-vous</option><option>Note</option><option>SMS</option><option>Relance</option></select></label>
            <label className="workspace-field"><span>Direction</span><select className="form-input" value={form.direction} onChange={e => setForm({ ...form, direction: e.target.value })}><option>Sortant</option><option>Entrant</option><option>Interne</option></select></label>
            <label className="workspace-field"><span>Objet *</span><input className="form-input" required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Ex : Relance dossier OPCO" /></label>
            <label className="workspace-field"><span>Date de relance</span><input className="form-input" type="date" value={form.follow_up_date} onChange={e => setForm({ ...form, follow_up_date: e.target.value })} /></label>
            <label className="workspace-field wide"><span>Compte rendu</span><textarea className="form-input" rows={2} value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} /></label>
          </div>
          <button className="btn btn-primary btn-sm" disabled={busy}><Plus size={14} /> Ajouter l’échange</button>
        </form>

        <div style={{ marginTop: 18 }}>
          {items.length ? items.map(item => (
            <div className="nf-check-row" key={item.id}>
              <span>
                <span className="status-pill muted" style={{ marginRight: 8 }}>{item.channel} · {item.direction}</span>
                <strong>{item.subject}</strong>
                {item.summary && <p style={{ margin: '4px 0', color: 'var(--ink-2)', fontSize: 13 }}>{item.summary}</p>}
                <small>{item.author_name || 'Équipe'} · {String(item.created_at || '').slice(0, 10)}{item.follow_up_date ? ` · Relance le ${item.follow_up_date}` : ''}</small>
              </span>
              <button className="icon-button danger" onClick={() => deleteRecord('contactInteractions', item.id)}><Trash2 size={14} /></button>
            </div>
          )) : <p className="nf-help">Aucun échange enregistré.</p>}
        </div>
      </section>
    </div>
  )
}

export function DuplicatesModal({ records, keyName = 'email', label = 'e-mails', onDelete, onClose }) {
  const groups = findDuplicates(records, keyName)
  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="workspace-modal nf-dialog" role="dialog" aria-modal="true" aria-label="Détection des doublons">
        <div className="workspace-modal-head">
          <div><h2><Copy size={19} style={{ verticalAlign: 'middle', marginRight: 8 }} />Dédoublonnage ({label})</h2><p>{groups.length} groupe(s) de doublons détecté(s).</p></div>
          <button className="icon-button" aria-label="Fermer" onClick={onClose}><X size={18} /></button>
        </div>
        {groups.length ? groups.map(group => (
          <div className="workspace-card" style={{ marginBottom: 12, padding: 14 }} key={group.value}>
            <strong>{group.value}</strong>
            {group.items.map(item => (
              <div className="nf-check-row" key={item.id}>
                <span>{item.name || item.title} <small>({String(item.created_at || '').slice(0, 10)})</small></span>
                <button className="btn btn-danger btn-sm" onClick={() => onDelete(item.id)}><Trash2 size={13} /> Supprimer</button>
              </div>
            ))}
          </div>
        )) : <div className="auth-success"><CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />Aucun doublon détecté sur « {label} ».</div>}
      </section>
    </div>
  )
}

export function FundingChecklistModal({ fundingCase, onClose }) {
  const { fundingDocuments, addRecord, updateRecord, deleteRecord } = useApp()
  const [newName, setNewName] = useState('')
  const [busy, setBusy] = useState(false)

  const docs = fundingDocuments.filter(doc => doc.funding_case_id === fundingCase.id)

  const seedChecklist = async () => {
    setBusy(true)
    const template = FUNDER_REQUIRED_DOCS[fundingCase.funder] || FUNDER_REQUIRED_DOCS.Direct
    for (const name of template) {
      if (docs.some(d => d.name.toLowerCase() === name.toLowerCase())) continue
      await addRecord('fundingDocuments', { funding_case_id: fundingCase.id, name, required: true, status: 'À fournir', version: 1 })
    }
    setBusy(false)
  }

  const addCustom = async event => {
    event.preventDefault()
    if (!newName.trim()) return
    await addRecord('fundingDocuments', { funding_case_id: fundingCase.id, name: newName.trim(), required: true, status: 'À fournir', version: 1 })
    setNewName('')
  }

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="workspace-modal nf-dialog" role="dialog" aria-modal="true" aria-label={`Pièces · ${fundingCase.reference}`}>
        <div className="workspace-modal-head">
          <div><h2>Pièces attendues · {fundingCase.reference}</h2><p>Dispositif : {fundingCase.funder} · {docs.filter(d => d.status === 'Validé').length} / {docs.length} validée(s)</p></div>
          <button className="icon-button" aria-label="Fermer" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="nf-actions" style={{ marginBottom: 14 }}>
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={seedChecklist}>Générer la checklist {fundingCase.funder}</button>
        </div>
        {docs.map(doc => (
          <div className="nf-check-row" key={doc.id}>
            <span><strong>{doc.name}</strong><small> v{doc.version || 1}</small></span>
            <select className="form-input" style={{ width: 140, minHeight: 36 }} value={doc.status} onChange={e => updateRecord('fundingDocuments', doc.id, { status: e.target.value })}>
              <option>À fournir</option><option>Déposé</option><option>Validé</option><option>Refusé</option>
            </select>
            <button className="icon-button danger" onClick={() => deleteRecord('fundingDocuments', doc.id)}><Trash2 size={14} /></button>
          </div>
        ))}
        <form className="nf-actions" style={{ marginTop: 14 }} onSubmit={addCustom}>
          <input className="form-input" style={{ flex: 1 }} value={newName} onChange={e => setNewName(e.target.value)} placeholder="Ajouter une pièce spécifique…" />
          <button className="btn btn-secondary btn-sm"><Plus size={14} /> Ajouter</button>
        </form>
      </section>
    </div>
  )
}
