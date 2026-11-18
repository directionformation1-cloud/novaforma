import { useState } from 'react'
import { Building2, CheckCircle2, LogOut } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context'

const initialForm = {
  legal_name: '', display_name: '', activity_type: '', siret: '', nda: '', uai: '',
  address: '', email: '', phone: '', legal_form: '', naf_code: '', director_name: '',
  director_title: '', pedagogical_contact: '', quality_contact: '', disability_contact: '',
  billing_email: '', vat_status: '', vat_rate: '', invoice_prefix: 'FA', quote_prefix: 'DV',
}

function Field({ label, required, children }) {
  return <label className="workspace-field"><span>{label}{required ? ' *' : ''}</span>{children}</label>
}

export default function OrganizationOnboarding() {
  const { user, refreshUser, logout } = useAuth()
  const [form, setForm] = useState({ ...initialForm, email: user?.email || '', billing_email: user?.email || '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const update = (key, value) => setForm(current => ({ ...current, [key]: value }))

  const submit = async event => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const organization = { ...form, vat_rate: form.vat_rate === '' ? null : Number(form.vat_rate) }
    const { error: onboardingError } = await supabase.rpc('complete_organization_onboarding', { p_organization: organization })
    if (onboardingError) setError(onboardingError.message)
    else await refreshUser()
    setBusy(false)
  }

  return <main className="onboarding-page">
    <header className="onboarding-header"><div><div className="access-flow-brand">NOVA<span>FORMA</span></div><p>Votre demande a été acceptée. Configurez maintenant votre propre organisation.</p></div><button className="btn btn-secondary" onClick={logout}><LogOut size={16} /> Se déconnecter</button></header>
    <form className="onboarding-form" onSubmit={submit}>
      <section className="workspace-card onboarding-intro"><span><CheckCircle2 /></span><div><p className="workspace-kicker">ACCÈS APPROUVÉ</p><h1>Configuration de votre organisation</h1><p>Aucune donnée fictive n’est ajoutée. Les champs réglementaires et la TVA restent sous votre responsabilité et ne sont jamais déduits automatiquement.</p></div></section>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <section className="workspace-card"><div className="card-title"><div><span>IDENTITÉ</span><h2>Informations légales et activité</h2></div><Building2 /></div>
        <div className="form-grid"><Field label="Raison sociale" required><input className="form-input" required value={form.legal_name} onChange={e => update('legal_name', e.target.value)} /></Field><Field label="Nom affiché"><input className="form-input" placeholder="Identique à la raison sociale si vide" value={form.display_name} onChange={e => update('display_name', e.target.value)} /></Field></div>
        <div className="form-grid"><Field label="Activité" required><select className="form-input" required value={form.activity_type} onChange={e => update('activity_type', e.target.value)}><option value="">Sélectionner…</option><option value="organisme_formation">Organisme de formation</option><option value="cfa">CFA</option><option value="organisme_formation_cfa">Organisme de formation et CFA</option></select></Field><Field label="Forme juridique"><input className="form-input" placeholder="SAS, association, EI…" value={form.legal_form} onChange={e => update('legal_form', e.target.value)} /></Field></div>
        <div className="form-grid three"><Field label="SIRET"><input className="form-input" inputMode="numeric" pattern="[0-9 ]{14,}" placeholder="14 chiffres" value={form.siret} onChange={e => update('siret', e.target.value)} /></Field><Field label="NDA"><input className="form-input" placeholder="Si attribué" value={form.nda} onChange={e => update('nda', e.target.value)} /></Field><Field label="UAI"><input className="form-input" placeholder="Si pertinent" value={form.uai} onChange={e => update('uai', e.target.value)} /></Field></div>
        <div className="form-grid"><Field label="Code NAF"><input className="form-input" value={form.naf_code} onChange={e => update('naf_code', e.target.value)} /></Field><Field label="Adresse"><input className="form-input" value={form.address} onChange={e => update('address', e.target.value)} /></Field></div>
        <div className="form-grid"><Field label="E-mail"><input className="form-input" type="email" value={form.email} onChange={e => update('email', e.target.value)} /></Field><Field label="Téléphone"><input className="form-input" value={form.phone} onChange={e => update('phone', e.target.value)} /></Field></div>
      </section>
      <section className="workspace-card"><div className="card-title"><div><span>RESPONSABILITÉS</span><h2>Direction et référents</h2></div></div>
        <div className="form-grid"><Field label="Dirigeant"><input className="form-input" value={form.director_name} onChange={e => update('director_name', e.target.value)} /></Field><Field label="Qualité du dirigeant"><input className="form-input" placeholder="Président, gérant…" value={form.director_title} onChange={e => update('director_title', e.target.value)} /></Field></div>
        <div className="form-grid three"><Field label="Référent pédagogique"><input className="form-input" value={form.pedagogical_contact} onChange={e => update('pedagogical_contact', e.target.value)} /></Field><Field label="Référent qualité"><input className="form-input" value={form.quality_contact} onChange={e => update('quality_contact', e.target.value)} /></Field><Field label="Référent handicap"><input className="form-input" value={form.disability_contact} onChange={e => update('disability_contact', e.target.value)} /></Field></div>
      </section>
      <section className="workspace-card"><div className="card-title"><div><span>FACTURATION</span><h2>Paramètres initiaux</h2></div></div>
        <div className="form-grid"><Field label="E-mail de facturation"><input className="form-input" type="email" value={form.billing_email} onChange={e => update('billing_email', e.target.value)} /></Field><Field label="Situation TVA"><select className="form-input" value={form.vat_status} onChange={e => update('vat_status', e.target.value)}><option value="">Non renseignée</option><option value="assujetti">Assujetti</option><option value="exonere_confirme">Exonération confirmée par l’organisme</option><option value="non_applicable_confirme">TVA non applicable confirmée</option></select></Field></div>
        <div className="form-grid three"><Field label="Taux de TVA (%)"><input className="form-input" type="number" min="0" max="100" step="0.01" value={form.vat_rate} onChange={e => update('vat_rate', e.target.value)} /></Field><Field label="Préfixe factures"><input className="form-input" maxLength="12" value={form.invoice_prefix} onChange={e => update('invoice_prefix', e.target.value)} /></Field><Field label="Préfixe devis"><input className="form-input" maxLength="12" value={form.quote_prefix} onChange={e => update('quote_prefix', e.target.value)} /></Field></div>
        <p className="nf-help">Choisir une situation de TVA ne vaut pas validation réglementaire. Novaforma n’applique aucune exonération par défaut.</p>
      </section>
      <div className="onboarding-submit"><button className="btn btn-primary" disabled={busy}>{busy ? 'Création sécurisée…' : 'Créer mon organisation et ouvrir mon espace'}</button></div>
    </form>
  </main>
}
