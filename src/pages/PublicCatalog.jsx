import { useEffect, useState } from 'react'
import { BookOpen, CheckCircle2, Clock3, MapPin, Search, Send, X } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { money } from '../business'

export function PublicCatalogSection() {
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [formatFilter, setFormatFilter] = useState('Tous')
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', company_name: '', funder_type: 'CPF', message: '' })
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    supabase.rpc('list_public_catalog_programs').then(({ data }) => {
      if (!active) return
      setPrograms(Array.isArray(data) ? data : [])
      setLoading(false)
    }).catch(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  const filtered = programs.filter(item => {
    const matchesFormat = formatFilter === 'Tous' || item.format === formatFilter
    const matchesQuery = `${item.title} ${item.category} ${item.organization_name} ${item.certification_code}`.toLowerCase().includes(query.toLowerCase())
    return matchesFormat && matchesQuery
  })

  const submitRequest = async event => {
    event.preventDefault()
    if (!selected) return
    setBusy(true); setError(''); setSuccess('')
    const { error: rpcError } = await supabase.rpc('submit_catalog_request', {
      p_program_id: selected.id,
      p_full_name: form.full_name,
      p_email: form.email,
      p_phone: form.phone,
      p_company_name: form.company_name,
      p_funder_type: form.funder_type,
      p_message: form.message,
    })
    if (rpcError) setError(rpcError.message)
    else {
      setSuccess('Votre demande d’inscription a été transmise à l’organisme de formation. Aucun paiement n’est demandé en ligne.')
      setForm({ full_name: '', email: '', phone: '', company_name: '', funder_type: 'CPF', message: '' })
    }
    setBusy(false)
  }

  return (
    <section className="marketing-section" id="catalogue">
      <div className="section-heading">
        <div>
          <span className="section-number">Catalogue en ligne</span>
          <h2>Découvrez les formations publiées et demandez une inscription.</h2>
        </div>
        <p>Chaque organisme peut ouvrir son catalogue public. Les demandes alimentent directement son CRM commercial sans paiement en ligne.</p>
      </div>

      <div className="table-toolbar" style={{ marginBottom: 22 }}>
        <div className="table-search">
          <Search size={16} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une formation, un code RNCP/RS, un organisme…" />
        </div>
        <div className="nf-actions">
          {['Tous', 'Présentiel', 'Distanciel', 'Hybride'].map(format => (
            <button key={format} type="button" className={`btn btn-sm ${formatFilter === format ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFormatFilter(format)}>
              {format}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="nf-help">Chargement du catalogue…</p>
      ) : filtered.length ? (
        <div className="journey-grid">
          {filtered.map(program => (
            <article className="journey-card" key={program.id}>
              <span><BookOpen size={20} /></span>
              <small>{program.organization_name} · {program.category || 'Formation'}</small>
              <h3>{program.title}</h3>
              <p>{program.description || program.objectives || 'Programme détaillé disponible sur demande.'}</p>
              <div className="ops-program-meta" style={{ marginTop: 10 }}>
                <span><Clock3 size={13} /> {program.duration} h</span>
                <span><MapPin size={13} /> {program.format}</span>
                <strong>{program.price_label || money(program.price)}</strong>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: 14 }}
                onClick={() => { setSelected(program); setSuccess(''); setError('') }}
              >
                Demander une inscription
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="workspace-card" style={{ padding: 28, textAlign: 'center' }}>
          <BookOpen size={24} style={{ color: 'var(--primary)', marginBottom: 8 }} />
          <h3>Catalogue en cours d’alimentation</h3>
          <p className="nf-help">Les formations publiées par les organismes approuvés apparaîtront ici automatiquement.</p>
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && setSelected(null)}>
          <section className="workspace-modal" role="dialog" aria-modal="true" aria-label={selected.title}>
            <div className="workspace-modal-head">
              <div>
                <small>{selected.organization_name}</small>
                <h2>{selected.title}</h2>
                <p>{selected.duration} h · {selected.format} · {selected.price_label || money(selected.price)}</p>
              </div>
              <button className="icon-button" aria-label="Fermer" onClick={() => setSelected(null)}><X size={18} /></button>
            </div>
            {selected.objectives && <p className="nf-help" style={{ marginBottom: 14 }}><strong>Objectifs :</strong> {selected.objectives}</p>}
            {success ? (
              <div className="auth-success" role="status"><CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{success}</div>
            ) : (
              <form className="workspace-form" onSubmit={submitRequest}>
                {error && <div className="auth-error">{error}</div>}
                <div className="form-grid">
                  <label className="workspace-field"><span>Nom complet *</span><input className="form-input" required value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></label>
                  <label className="workspace-field"><span>E-mail *</span><input className="form-input" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
                </div>
                <div className="form-grid">
                  <label className="workspace-field"><span>Téléphone</span><input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
                  <label className="workspace-field"><span>Entreprise</span><input className="form-input" value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} /></label>
                </div>
                <label className="workspace-field">
                  <span>Financement envisagé</span>
                  <select className="form-input" value={form.funder_type} onChange={e => setForm({ ...form, funder_type: e.target.value })}>
                    <option>CPF</option><option>OPCO</option><option>France Travail</option><option>Apprentissage</option><option>Direct</option>
                  </select>
                </label>
                <label className="workspace-field"><span>Message / besoins</span><textarea className="form-input" rows={3} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} /></label>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)}>Fermer</button>
                  <button className="btn btn-primary" disabled={busy}><Send size={15} /> {busy ? 'Envoi…' : 'Envoyer la demande'}</button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
