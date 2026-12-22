import { useMemo, useState } from 'react'
import {
  AlertTriangle, BarChart3, ChevronRight, CircleDollarSign,
  ClipboardCheck, Download, FileSpreadsheet, GraduationCap, Plus, ShieldCheck, TrendingUp,
} from 'lucide-react'
import { useApp } from '../context'
import { buildFecRows, computeDashboardMetrics, exportCsv, exportFile, money } from '../business'

const TODAY_ISO = new Date().toISOString().slice(0, 10)
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const dateParts = value => {
  const [, month, day] = String(value || '').slice(0, 10).split('-')
  return { day: day || '—', month: MONTHS[Number(month) - 1] || '' }
}

export function AnalyticsDashboard({ onNavigate, mode = 'dashboard' }) {
  const data = useApp()
  const { invoices, payments, opportunities, enrollments, attendance, sessions, trainers, satisfactionResponses, students, alerts, fundingCases, audit, organizationSettings } = data
  const [year, setYear] = useState(() => String(new Date().getFullYear()))

  const metrics = useMemo(() => computeDashboardMetrics({
    invoices, payments, opportunities, enrollments, attendance, sessions, trainers, satisfactionResponses, students,
  }, year, TODAY_ISO), [attendance, enrollments, invoices, opportunities, payments, satisfactionResponses, sessions, students, trainers, year])

  const nextSessions = sessions
    .filter(session => session.start && session.start >= TODAY_ISO)
    .sort((a, b) => String(a.start).localeCompare(String(b.start)))
    .slice(0, 5)
  const openAlerts = alerts.filter(alert => !alert.resolved).slice(0, 5)

  const bpfRows = useMemo(() => {
    const byFunder = {}
    fundingCases.forEach(fc => {
      const key = fc.funder || 'Direct'
      byFunder[key] = byFunder[key] || { funder: key, dossiers: 0, requested: 0, granted: 0 }
      byFunder[key].dossiers += 1
      byFunder[key].requested += Number(fc.requested || 0)
      byFunder[key].granted += Number(fc.granted || 0)
    })
    return Object.values(byFunder)
  }, [fundingCases])

  const exportFec = () => {
    const rows = buildFecRows(invoices, payments)
    const columns = [
      ['JournalCode', 'JournalCode'], ['JournalLib', 'JournalLib'],
      ['EcritureNum', 'EcritureNum'], ['EcritureDate', 'EcritureDate'],
      ['CompteNum', 'CompteNum'], ['CompteLib', 'CompteLib'],
      ['CompAuxNum', 'CompAuxNum'], ['CompAuxLib', 'CompAuxLib'],
      ['PieceRef', 'PieceRef'], ['PieceDate', 'PieceDate'],
      ['EcritureLib', 'EcritureLib'], ['Debit', 'Debit'], ['Credit', 'Credit'],
      ['ValidDate', 'ValidDate'],
    ]
    const siren = String(organizationSettings[0]?.siret || '000000000').slice(0, 9)
    exportCsv(`${siren}FEC${year}1231.csv`, columns, rows)
  }

  const exportBpf = () => {
    exportFile(
      `bpf-apercu-${year}.json`,
      JSON.stringify({ year, organization: organizationSettings[0]?.legal_name || '', metrics, byFunder: bpfRows }, null, 2),
    )
  }

  const agingItems = [
    ['À échoir', metrics.aging.current, '#23b5a9'],
    ['1 – 30 j', metrics.aging.d1_30, '#f5b942'],
    ['31 – 60 j', metrics.aging.d31_60, '#ff9a52'],
    ['61 – 90 j', metrics.aging.d61_90, '#ff7a59'],
    ['> 90 j', metrics.aging.d90plus, '#e95267'],
  ]
  const maxAging = Math.max(1, ...agingItems.map(([, val]) => val))

  return (
    <div className="workspace-page ops-page nf-suite">
      <div className="workspace-page-header">
        <div>
          <span className="workspace-kicker">{mode === 'reports' ? 'PILOTAGE, BPF & COMPTABILITÉ' : 'VUE EXÉCUTIVE'}</span>
          <h1>{mode === 'reports' ? 'Pilotage, BPF & export FEC' : 'Tableau de bord'}</h1>
          <p>Indicateurs temps réel calculés sur les données persistées de votre organisme.</p>
        </div>
        <div className="page-actions">
          <input
            aria-label="Année d’analyse"
            type="number"
            min="2020"
            max="2035"
            className="form-input"
            style={{ width: 96, minHeight: 38 }}
            value={year}
            onChange={e => setYear(e.target.value)}
          />
          <button className="btn btn-secondary btn-sm" onClick={exportFec}><FileSpreadsheet size={15} /> Export FEC</button>
          <button className="btn btn-secondary btn-sm" onClick={exportBpf}><Download size={15} /> Aperçu BPF</button>
          {mode !== 'reports' && (
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('students')}><Plus size={15} /> Nouvel apprenant</button>
          )}
        </div>
      </div>

      <div className="ops-metric-grid">
        <article className="metric-card" style={{ '--metric-color': '#6d5dfc' }}>
          <div className="metric-card-head"><span><CircleDollarSign size={19} /></span></div>
          <strong>{money(metrics.revenueEmitted)}</strong>
          <p>CA émis ({year})</p>
          <small>Encaissé : {money(metrics.revenueCollected)}</small>
        </article>
        <article className="metric-card" style={{ '--metric-color': '#23b5a9' }}>
          <div className="metric-card-head"><span><TrendingUp size={19} /></span></div>
          <strong>{money(metrics.estimatedMargin)}</strong>
          <p>Marge brute estimée</p>
          <small>Taux : {metrics.marginRate} % (coût form. {money(metrics.trainerCost)})</small>
        </article>
        <article className="metric-card" style={{ '--metric-color': '#e95267' }}>
          <div className="metric-card-head"><span><AlertTriangle size={19} /></span></div>
          <strong>{money(metrics.overdueTotal)}</strong>
          <p>Impayés échus</p>
          <small>À échoir : {money(metrics.aging.current)}</small>
        </article>
        <article className="metric-card" style={{ '--metric-color': '#4f8cff' }}>
          <div className="metric-card-head"><span><BarChart3 size={19} /></span></div>
          <strong>{money(metrics.pipelineWeighted)}</strong>
          <p>Pipeline pondéré</p>
          <small>{metrics.activeOppsCount} actives · conversion {metrics.conversionRate} %</small>
        </article>
        <article className="metric-card" style={{ '--metric-color': '#f5b942' }}>
          <div className="metric-card-head"><span><ClipboardCheck size={19} /></span></div>
          <strong>{metrics.attendanceRate} %</strong>
          <p>Taux d’assiduité</p>
          <small>{attendance.length} émargement(s) saisi(s)</small>
        </article>
        <article className="metric-card" style={{ '--metric-color': '#c86dd7' }}>
          <div className="metric-card-head"><span><GraduationCap size={19} /></span></div>
          <strong>{metrics.successRate} %</strong>
          <p>Taux de réussite</p>
          <small>Abandon : {metrics.dropoutRate} % · Note : {metrics.satisfactionAvg || '—'}/10</small>
        </article>
      </div>

      <div className="ops-dashboard-grid">
        <section className="workspace-card">
          <div className="card-title"><div><span>BALANCE ÂGÉE</span><h2>Créances par ancienneté</h2></div><CircleDollarSign size={18} /></div>
          <div className="ops-progress-list">
            {agingItems.map(([label, val, color]) => (
              <div key={label}>
                <span><strong>{label}</strong><small>{val > 0 ? money(val) : 'Aucun'}</small></span>
                <i><b style={{ width: `${Math.round((val / maxAging) * 100)}%`, background: color }} /></i>
                <em>{money(val)}</em>
              </div>
            ))}
          </div>
        </section>

        <section className="workspace-card">
          <div className="card-title"><div><span>FINANCEMENTS / BPF</span><h2>Répartition par dispositif</h2></div><ShieldCheck size={18} /></div>
          {bpfRows.length ? (
            <div className="workspace-table-wrap">
              <table className="workspace-table">
                <thead><tr><th>Dispositif</th><th>Dossiers</th><th>Demandé</th><th>Accordé</th></tr></thead>
                <tbody>
                  {bpfRows.map(row => (
                    <tr key={row.funder}>
                      <td><strong>{row.funder}</strong></td>
                      <td>{row.dossiers}</td>
                      <td>{money(row.requested)}</td>
                      <td>{money(row.granted)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="nf-help">Ajoutez des dossiers dans le module Financements pour pré-remplir la répartition BPF.</p>
          )}
        </section>
      </div>

      {mode !== 'reports' && (
        <div className="ops-dashboard-grid">
          <section className="workspace-card">
            <div className="card-title"><div><span>PLANNING</span><h2>Prochaines sessions</h2></div><button className="text-button" onClick={() => onNavigate('sessions')}>Tout voir <ChevronRight size={15} /></button></div>
            {nextSessions.length ? (
              <div className="ops-list">
                {nextSessions.map(session => {
                  const parts = dateParts(session.start)
                  return (
                    <button key={session.id} onClick={() => onNavigate('sessions')}>
                      <span className="ops-date"><b>{parts.day}</b>{parts.month}</span>
                      <span><strong>{session.title}</strong><small>{session.trainer || 'Formateur à affecter'} · {session.place || session.mode}</small></span>
                      <span className="status-pill warning">{session.status}</span>
                    </button>
                  )
                })}
              </div>
            ) : <p className="nf-help">Aucune session à venir.</p>}
          </section>

          <section className="workspace-card">
            <div className="card-title"><div><span>ALERTES</span><h2>Actions prioritaires</h2></div><button className="text-button" onClick={() => onNavigate('alerts')}>Tout voir <ChevronRight size={15} /></button></div>
            {openAlerts.length ? (
              <div className="ops-list compact">
                {openAlerts.map(alert => (
                  <button key={alert.id} onClick={() => onNavigate('alerts')}>
                    <span className="ops-alert-icon"><AlertTriangle size={17} /></span>
                    <span><strong>{alert.title}</strong><small>{alert.detail || alert.module}</small></span>
                    <span className="status-pill danger">{alert.level}</span>
                  </button>
                ))}
              </div>
            ) : <p className="nf-help">Aucune alerte active.</p>}
          </section>
        </div>
      )}

      {mode !== 'reports' && (
        <div className="ops-dashboard-grid">
          <section className="workspace-card">
            <div className="card-title"><div><span>APPRENANTS</span><h2>Effectif & suivi ({metrics.totalStudents})</h2></div><button className="text-button" onClick={() => onNavigate('students')}>Voir <ChevronRight size={15} /></button></div>
            <div className="ops-progress-list">
              {students.slice(0, 5).map(student => (
                <div key={student.id}>
                  <span><strong>{student.name}</strong><small>{student.program || student.enrollment_status}</small></span>
                  <i><b style={{ width: `${student.progress || 0}%` }} /></i>
                  <em>{student.progress || 0} %</em>
                </div>
              ))}
              {!students.length && <p className="nf-help">Ajoutez votre premier apprenant ou importez un CSV.</p>}
            </div>
          </section>
          <section className="workspace-card">
            <div className="card-title"><div><span>ACTIVITÉ RÉCENTE</span><h2>Journal d’opérations</h2></div><button className="text-button" onClick={() => onNavigate('audit')}>Voir <ChevronRight size={15} /></button></div>
            {audit.length ? (
              <div className="ops-activity">
                {audit.slice(0, 6).map(entry => (
                  <div key={entry.id}><span /><p><strong>{entry.action}</strong><small>{entry.actor || 'Système'} · {String(entry.at || '').slice(0, 10)}</small></p></div>
                ))}
              </div>
            ) : <p className="nf-help">Aucune opération enregistrée pour le moment.</p>}
          </section>
        </div>
      )}
    </div>
  )
}
