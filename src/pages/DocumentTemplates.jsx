import { Printer, X } from 'lucide-react'
import { invoiceTotals, money } from '../business'

const DEFAULT_DATE = new Date().toISOString()

const fmtDate = value => {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(+d) ? String(value) : new Intl.DateTimeFormat('fr-FR').format(d)
}

function OrgHeader({ org, docLabel, reference, date }) {
  return (
    <header className="doc-tpl-header">
      <div>
        <h2>{org?.legal_name || org?.name || 'Organisme de formation'}</h2>
        {org?.address && <p>{org.address}</p>}
        <p>
          {org?.siret ? `SIRET : ${org.siret}` : 'SIRET : à renseigner'}
          {org?.nda ? ` · NDA : ${org.nda}` : ''}
          {org?.uai ? ` · UAI : ${org.uai}` : ''}
        </p>
        <p>{[org?.email, org?.phone].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="doc-tpl-meta">
        <span>{docLabel}</span>
        <strong>{reference || 'BROUILLON'}</strong>
        <small>Date : {fmtDate(date || DEFAULT_DATE)}</small>
      </div>
    </header>
  )
}

export function DocumentPrintModal({ kind, payload, onClose }) {
  if (!kind || !payload) return null
  const { org, invoice, session, program, student, learners = [], enrollment, certificate, slots = [] } = payload

  const renderInvoice = () => {
    const lines = invoice.lines?.length ? invoice.lines : [{ description: invoice.reference, quantity: 1, unit_price: invoice.amount || 0 }]
    let totals = { subtotal: Number(invoice.amount || 0), tax: 0, total: Number(invoice.amount || 0) }
    try { totals = invoiceTotals(lines, Number(invoice.tax_rate || 0)) } catch { /* fallback to stored amount */ }
    const docLabel = invoice.type === 'Devis' ? 'DEVIS COMMERCIAL' : invoice.type === 'Avoir' ? 'AVOIR' : 'FACTURE'
    return (
      <div className="nf-print-document doc-tpl">
        <OrgHeader org={org} docLabel={docLabel} reference={invoice.reference} date={invoice.issued_at || invoice.created_at} />
        <section className="doc-tpl-recipient">
          <small>CLIENT / DESTINATAIRE</small>
          <strong>{invoice.customer}</strong>
          {invoice.funder_type && <p>Dispositif : {invoice.funder_type}</p>}
          {invoice.due && <p>Échéance : {fmtDate(invoice.due)}</p>}
        </section>
        <table className="doc-tpl-table">
          <thead><tr><th>Désignation</th><th>Qté</th><th>PU HT</th><th>Total HT</th></tr></thead>
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx}>
                <td>{line.description}</td>
                <td>{line.quantity}</td>
                <td>{money(line.unit_price)}</td>
                <td>{money(Number(line.quantity) * Number(line.unit_price))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="doc-tpl-totals">
          <div><span>Total HT</span><strong>{money(totals.subtotal)}</strong></div>
          <div><span>TVA ({Number(invoice.tax_rate || 0)} %)</span><strong>{money(totals.tax)}</strong></div>
          <div className="grand"><span>Total TTC</span><strong>{money(totals.total)}</strong></div>
        </div>
        {invoice.vat_exempt_reason && <p className="doc-tpl-note">{invoice.vat_exempt_reason}</p>}
        <footer className="doc-tpl-footer">
          <p>{org?.payment_terms || 'Paiement à 30 jours par virement bancaire.'}</p>
          {(org?.iban || org?.bic) && <p>Coordonnées bancaires : {[org?.iban && `IBAN ${org.iban}`, org?.bic && `BIC ${org.bic}`].filter(Boolean).join(' · ')}</p>}
          {org?.qualiopi_certified && <p>Organisme certifié Qualiopi{org?.qualiopi_certifier ? ` (${org.qualiopi_certifier})` : ''}.</p>}
        </footer>
      </div>
    )
  }

  const renderConvention = () => (
    <div className="nf-print-document doc-tpl">
      <OrgHeader org={org} docLabel="CONVENTION DE FORMATION" reference={`CONV-${String(session?.id || '').slice(0, 8).toUpperCase()}`} date={DEFAULT_DATE} />
      <p className="doc-tpl-note">Article L.6353-1 du Code du travail</p>
      <section className="doc-tpl-block">
        <h3>Entre les soussignés</h3>
        <p><strong>L’organisme de formation :</strong> {org?.legal_name || org?.name || '—'} (SIRET {org?.siret || '—'}, NDA {org?.nda || '—'}).</p>
        <p><strong>Le client / bénéficiaire :</strong> {student?.company || student?.name || '—'} {student?.email ? `(${student.email})` : ''}.</p>
      </section>
      <section className="doc-tpl-block">
        <h3>Article 1 — Objet et nature de l’action</h3>
        <p><strong>Formation :</strong> {program?.title || session?.title || '—'}</p>
        <p><strong>Objectifs :</strong> {program?.objectives || 'Conformément au programme transmis en annexe.'}</p>
        <p><strong>Modalité :</strong> {session?.mode || program?.format || 'Présentiel'} · <strong>Durée :</strong> {session?.total_hours || program?.duration || 0} heures.</p>
        <p><strong>Dates :</strong> du {fmtDate(session?.start)} au {fmtDate(session?.end)} · <strong>Lieu :</strong> {session?.place || 'À préciser'}.</p>
      </section>
      <section className="doc-tpl-block">
        <h3>Article 2 — Moyens pédagogiques et suivi</h3>
        <p>{program?.teaching_methods || 'Méthodes actives, supports pédagogiques et suivi d’assiduité par demi-journée.'}</p>
        <p><strong>Évaluation :</strong> {program?.evaluation_methods || 'Quiz, études de cas et attestation de réalisation.'}</p>
      </section>
      <section className="doc-tpl-block">
        <h3>Article 3 — Dispositions financières</h3>
        <p>Coût total de l’action : <strong>{money(program?.price || 0)}</strong>. {org?.payment_terms || 'Paiement à 30 jours.'}</p>
      </section>
      <div className="doc-tpl-signatures">
        <div><strong>Pour l’organisme de formation</strong><span>Nom, qualité et signature</span></div>
        <div><strong>Pour le client / stagiaire</strong><span>Date, cachet et signature</span></div>
      </div>
    </div>
  )

  const renderConvocation = () => (
    <div className="nf-print-document doc-tpl">
      <OrgHeader org={org} docLabel="CONVOCATION" reference={`SES-${String(session?.id || '').slice(0, 8).toUpperCase()}`} date={DEFAULT_DATE} />
      <section className="doc-tpl-recipient">
        <small>DESTINATAIRE</small>
        <strong>{student?.name || 'Stagiaire'}</strong>
        <p>{student?.email || ''} {student?.company ? `· ${student.company}` : ''}</p>
      </section>
      <section className="doc-tpl-block">
        <p>Madame, Monsieur,</p>
        <p>Nous avons le plaisir de vous confirmer votre inscription à la session <strong>{session?.title || '—'}</strong> ({program?.title || 'Formation'}).</p>
        <ul>
          <li><strong>Dates :</strong> du {fmtDate(session?.start)} au {fmtDate(session?.end)}</li>
          <li><strong>Durée totale :</strong> {session?.total_hours || program?.duration || 0} heures</li>
          <li><strong>Modalité :</strong> {session?.mode || 'Présentiel'}</li>
          <li><strong>Lieu / Lien d’accès :</strong> {session?.place || session?.meeting_url || 'À confirmer'}</li>
          <li><strong>Formateur référent :</strong> {session?.trainer || 'À confirmer'}</li>
        </ul>
        {session?.convocation_note && <p>{session.convocation_note}</p>}
        <p>Référent handicap : {org?.disability_contact || 'Nous contacter pour tout aménagement.'}</p>
      </section>
      <div className="doc-tpl-signatures">
        <div><strong>Direction pédagogique</strong><span>{org?.legal_name || org?.name || ''}</span></div>
      </div>
    </div>
  )

  const renderAttendanceSheet = () => {
    const columns = slots.length ? slots.slice(0, 8) : [{ title: 'Matin', starts_at: session?.start }, { title: 'Après-midi', starts_at: session?.start }]
    return (
      <div className="nf-print-document doc-tpl">
        <OrgHeader org={org} docLabel="FEUILLE D’ÉMARGEMENT" reference={`EM-${String(session?.id || '').slice(0, 8).toUpperCase()}`} date={session?.start || DEFAULT_DATE} />
        <p><strong>Session :</strong> {session?.title || '—'} · <strong>Dates :</strong> {fmtDate(session?.start)} → {fmtDate(session?.end)} · <strong>Formateur :</strong> {session?.trainer || '—'} · <strong>Durée :</strong> {session?.total_hours || 0} h</p>
        <table className="doc-tpl-table compact">
          <thead>
            <tr>
              <th>Apprenant</th>
              {columns.map((slot, idx) => <th key={idx}>{fmtDate(slot.starts_at)}<br /><small>{String(slot.title || '').includes('Après') ? 'AM' : 'Matin'}</small></th>)}
            </tr>
          </thead>
          <tbody>
            {learners.map(learner => (
              <tr key={learner.id}>
                <td><strong>{learner.name}</strong><br /><small>{learner.company || learner.email || ''}</small></td>
                {columns.map((_, idx) => <td key={idx} className="doc-tpl-sign-cell" />)}
              </tr>
            ))}
            <tr>
              <td><strong>Formateur : {session?.trainer || '—'}</strong></td>
              {columns.map((_, idx) => <td key={idx} className="doc-tpl-sign-cell" />)}
            </tr>
          </tbody>
        </table>
        <p className="doc-tpl-note">Document à signer par chaque participant et le formateur à chaque demi-journée, puis à numériser dans le module Émargement & preuves pour verrouillage.</p>
      </div>
    )
  }

  const renderCertificate = () => (
    <div className="nf-print-document doc-tpl">
      <OrgHeader org={org} docLabel="CERTIFICAT DE RÉALISATION" reference={certificate?.reference} date={certificate?.issued_on} />
      <section className="doc-tpl-block">
        <p>Je soussigné(e), {org?.director_name || 'la direction'} ({org?.director_title || 'représentant légal'}), atteste que :</p>
        <p className="doc-tpl-highlight"><strong>{student?.name || '—'}</strong>{student?.company ? ` — ${student.company}` : ''}</p>
        <p>a effectivement suivi l’action de formation <strong>{program?.title || '—'}</strong></p>
        <ul>
          <li><strong>Session :</strong> {session?.title || '—'}</li>
          <li><strong>Période :</strong> du {fmtDate(session?.start)} au {fmtDate(session?.end)}</li>
          <li><strong>Durée effectivement réalisée :</strong> {certificate?.total_hours || enrollment?.hours_completed || session?.total_hours || 0} heures</li>
          <li><strong>Date d’établissement :</strong> {fmtDate(certificate?.issued_on)}</li>
        </ul>
      </section>
      <div className="doc-tpl-signatures">
        <div><strong>Fait à {org?.address ? org.address.split(',').pop().trim() : '—'}, le {fmtDate(certificate?.issued_on)}</strong><span>Nom, qualité, cachet et signature</span></div>
      </div>
    </div>
  )

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="workspace-modal nf-dialog" role="dialog" aria-modal="true" aria-label="Aperçu avant impression">
        <div className="workspace-modal-head nf-no-print">
          <h2>Aperçu document officiel</h2>
          <div className="nf-actions">
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={15} /> Imprimer / PDF</button>
            <button className="icon-button" aria-label="Fermer" onClick={onClose}><X size={18} /></button>
          </div>
        </div>
        {kind === 'invoice' && renderInvoice()}
        {kind === 'convention' && renderConvention()}
        {kind === 'convocation' && renderConvocation()}
        {kind === 'attendance' && renderAttendanceSheet()}
        {kind === 'certificate' && renderCertificate()}
      </section>
    </div>
  )
}
