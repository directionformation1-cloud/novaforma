import { useMemo, useState } from 'react'
import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react'
import { mapCsvRows, parseCsv } from '../business'

export function CsvImportModal({ title, targetFields, requiredKeys = [], dedupKey = null, existingValues = [], onImport, onClose }) {
  const [rawText, setRawText] = useState('')
  const [parsed, setParsed] = useState(null)
  const [mapping, setMapping] = useState({})
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  const loadCsvText = text => {
    setError('')
    setReport(null)
    const result = parseCsv(text)
    if (!result.headers.length || !result.rows.length) {
      setError('Le fichier CSV est vide ou ne contient aucune ligne de données.')
      return
    }
    const autoMapping = {}
    targetFields.forEach(([key, label, aliases = []]) => {
      const candidates = [key, label, ...aliases].map(item => item.toLowerCase())
      const found = result.headers.find(header => candidates.some(cand => header.toLowerCase().includes(cand)))
      if (found) autoMapping[key] = found
    })
    setRawText(text)
    setParsed(result)
    setMapping(autoMapping)
  }

  const handleFile = async event => {
    const file = event.target.files?.[0]
    if (!file) return
    const text = await file.text()
    loadCsvText(text)
    event.target.value = ''
  }

  const preview = useMemo(() => {
    if (!parsed) return null
    return mapCsvRows(parsed, mapping, { requiredKeys, dedupKey, existingValues })
  }, [dedupKey, existingValues, mapping, parsed, requiredKeys])

  const runImport = async () => {
    if (!preview?.valid?.length) return
    setBusy(true)
    setError('')
    let imported = 0
    const failed = []
    for (const record of preview.valid) {
      const result = await onImport(record)
      if (result?.error) failed.push(result.error.message || 'Erreur insertion')
      else imported += 1
    }
    setReport({
      imported,
      skipped: preview.skipped.length,
      invalid: preview.errors.length,
      failed: failed.length,
      sampleError: failed[0] || '',
    })
    setBusy(false)
  }

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="workspace-modal nf-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="workspace-modal-head">
          <div>
            <h2><FileSpreadsheet size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />{title}</h2>
            <p>Détection automatique du séparateur (; ou ,), prévisualisation, dédoublonnage et neutralisation des formules.</p>
          </div>
          <button className="icon-button" aria-label="Fermer" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="workspace-form">
          <div className="nf-actions">
            <label className="btn btn-secondary btn-sm">
              <Upload size={15} /> Choisir un fichier CSV
              <input type="file" accept=".csv,text/csv,text/plain" hidden onChange={handleFile} />
            </label>
            {parsed && <small className="nf-help">{parsed.rows.length} ligne(s) détectée(s) · séparateur « {parsed.delimiter === '\t' ? 'TAB' : parsed.delimiter} »</small>}
          </div>

          {!parsed && (
            <label className="workspace-field">
              <span>Ou collez votre CSV directement</span>
              <textarea
                className="form-input"
                rows={5}
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                placeholder={targetFields.map(([, label]) => label).join(';')}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadCsvText(rawText)}>Analyser le CSV</button>
            </label>
          )}

          {parsed && (
            <>
              <div className="ops-form-grid">
                {targetFields.map(([key, label]) => (
                  <label className="workspace-field" key={key}>
                    <span>{label}{requiredKeys.includes(key) ? ' *' : ''}</span>
                    <select
                      className="form-input"
                      value={mapping[key] || ''}
                      onChange={e => setMapping(current => ({ ...current, [key]: e.target.value }))}
                    >
                      <option value="">— Ignorer —</option>
                      {parsed.headers.map(header => <option key={header} value={header}>{header}</option>)}
                    </select>
                  </label>
                ))}
              </div>

              {preview && (
                <div className="nf-summary">
                  <strong>{preview.valid.length} prête(s)</strong>
                  <span>{preview.skipped.length} doublon(s) ignoré(s) · {preview.errors.length} ligne(s) invalide(s)</span>
                </div>
              )}

              {preview?.errors?.length > 0 && (
                <div className="nf-error">
                  <strong>Lignes ignorées (erreurs) :</strong> {preview.errors.slice(0, 4).map(err => `L${err.line}: ${err.reason}`).join(' | ')}
                </div>
              )}

              {preview?.valid?.length > 0 && (
                <div className="workspace-table-wrap">
                  <table className="workspace-table">
                    <thead><tr>{targetFields.slice(0, 4).map(([k, l]) => <th key={k}>{l}</th>)}</tr></thead>
                    <tbody>
                      {preview.valid.slice(0, 5).map((row, idx) => (
                        <tr key={idx}>{targetFields.slice(0, 4).map(([k]) => <td key={k}>{row[k] || '—'}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {error && <div className="nf-error" role="alert">{error}</div>}
          {report && (
            <div className="auth-success" role="status">
              <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Import terminé : {report.imported} ajoutée(s), {report.skipped} doublon(s) ignoré(s), {report.invalid} invalide(s)
              {report.failed > 0 ? `, ${report.failed} refusée(s) (${report.sampleError})` : ''}.
            </div>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Fermer</button>
            <button type="button" className="btn btn-primary" disabled={busy || !preview?.valid?.length} onClick={runImport}>
              {busy ? 'Import en cours…' : `Importer ${preview?.valid?.length || 0} ligne(s)`}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
