import { useCallback, useEffect, useState } from 'react'
import {
  BookOpen, Building2, CheckCircle2, ClipboardCheck, FileBadge, GraduationCap,
  Landmark, LogOut, Play, Printer, RefreshCw, ShieldCheck, Star,
} from 'lucide-react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context'
import { money, safeHttpUrl } from '../business'
import { DocumentPrintModal } from './DocumentTemplates'

function PortalShell({ badge, subtitle, children }) {
  const { user, logout } = useAuth()
  return (
    <div className="platform-admin-page">
      <header className="platform-admin-header">
        <div>
          <div className="access-flow-brand">NOVA<span>FORMA</span></div>
          <p>{subtitle}</p>
        </div>
        <div>
          <span className="topbar-admin-badge"><ShieldCheck size={14} /> {badge}</span>
          <span style={{ fontSize: 13, color: 'var(--ink-2)' }}>{user?.name}</span>
          <button className="btn btn-secondary btn-sm" onClick={logout}><LogOut size={15} /> Se déconnecter</button>
        </div>
      </header>
      <main className="platform-admin-content">{children}</main>
    </div>
  )
}

export function LearnerPortal() {
  const { user } = useAuth()
  const [enrollments, setEnrollments] = useState([])
  const [programs, setPrograms] = useState([])
  const [modules, setModules] = useState([])
  const [lessons, setLessons] = useState([])
  const [progress, setProgress] = useState([])
  const [attendance, setAttendance] = useState([])
  const [certificates, setCertificates] = useState([])
  const [assessments, setAssessments] = useState([])
  const [attempts, setAttempts] = useState([])
  const [activeEnrollment, setActiveEnrollment] = useState(null)
  const [activeLesson, setActiveLesson] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [survey, setSurvey] = useState({ score: 10, comment: '', phase: 'À chaud' })
  const [printDoc, setPrintDoc] = useState(null)
  const [statusMsg, setStatusMsg] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const [enrRes, progRes, modRes, lesRes, prRes, attRes, certRes, atmpRes] = await Promise.all([
      supabase.from('enrollments').select('*').order('created_at', { ascending: false }),
      supabase.from('programs').select('*'),
      supabase.from('course_modules').select('*').order('position', { ascending: true }),
      supabase.from('lessons').select('*').order('position', { ascending: true }),
      supabase.from('progress_records').select('*'),
      supabase.from('attendance_records').select('*').order('attendance_date', { ascending: false }),
      supabase.from('training_certificates').select('*'),
      supabase.from('assessment_attempts').select('*').order('created_at', { ascending: false }),
    ])
    setEnrollments(enrRes.data || [])
    setPrograms(progRes.data || [])
    setModules(modRes.data || [])
    setLessons(lesRes.data || [])
    setProgress(prRes.data || [])
    setAttendance(attRes.data || [])
    setCertificates(certRes.data || [])
    setAttempts(atmpRes.data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const openCourse = async enrollment => {
    setActiveEnrollment(enrollment)
    setActiveLesson(null)
    setQuiz(null)
    setStatusMsg('')
    const { data } = await supabase.rpc('list_learner_assessments', { p_program_id: enrollment.program_id })
    setAssessments(Array.isArray(data) ? data : [])
  }

  const markLessonDone = async lesson => {
    if (!activeEnrollment) return
    setError(''); setStatusMsg('')
    const { data, error: rpcError } = await supabase.rpc('record_lesson_progress', {
      p_enrollment_id: activeEnrollment.id,
      p_lesson_id: lesson.id,
      p_percent: 100,
    })
    if (rpcError) setError(rpcError.message)
    else {
      setStatusMsg(`Séquence validée ! Progression du parcours : ${data} %.`)
      await load()
    }
  }

  const submitQuiz = async event => {
    event.preventDefault()
    if (!quiz || !activeEnrollment) return
    setError(''); setStatusMsg('')
    const { data, error: rpcError } = await supabase.rpc('submit_assessment_attempt', {
      p_assessment_id: quiz.id,
      p_enrollment_id: activeEnrollment.id,
      p_answers: answers,
    })
    if (rpcError) setError(rpcError.message)
    else {
      setStatusMsg(`Tentative #${data.attempt_number} enregistrée : ${data.score_percent} % (${data.passed ? 'Réussi' : 'À retravailler'}).`)
      setQuiz(null)
      setAnswers({})
      await load()
    }
  }

  const submitSurvey = async event => {
    event.preventDefault()
    if (!enrollments[0]) return
    const { error: insError } = await supabase.from('satisfaction_responses').insert({
      organization_id: enrollments[0].organization_id,
      contact_id: enrollments[0].contact_id,
      session_id: enrollments[0].session_id || null,
      phase: survey.phase,
      score: Number(survey.score),
      comment: survey.comment,
    })
    if (insError) setError(insError.message)
    else { setStatusMsg('Merci pour votre retour d’évaluation !'); setSurvey({ ...survey, comment: '' }) }
  }

  const programOf = id => programs.find(p => p.id === id)
  const doneLessonIds = new Set(progress.filter(p => p.enrollment_id === activeEnrollment?.id && p.progress_percent >= 100).map(p => p.lesson_id))

  return (
    <PortalShell badge="Portail apprenant" subtitle="Vos formations e-learning, quiz, présences et certificats de réalisation">
      <div className="workspace-page-header">
        <div>
          <span className="workspace-kicker">ESPACE STAGIAIRE</span>
          <h1>Bonjour {user?.name}</h1>
          <p>Suivez vos modules publiés, passez vos évaluations et téléchargez vos certificats.</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={load}><RefreshCw size={15} /> Actualiser</button>
      </div>
      {error && <div className="auth-error">{error}</div>}
      {statusMsg && <div className="auth-success">{statusMsg}</div>}

      {loading ? <p className="nf-help">Chargement de vos parcours…</p> : (
        <>
          <section className="workspace-card">
            <div className="card-title"><div><span>MES PARCOURS</span><h2>Formations inscrites ({enrollments.length})</h2></div><GraduationCap size={20} /></div>
            {enrollments.length ? (
              <div className="ops-program-grid">
                {enrollments.map(enr => {
                  const prog = programOf(enr.program_id)
                  return (
                    <article className="workspace-card ops-program" key={enr.id}>
                      <span className="ops-program-color" style={{ background: prog?.color || '#6d5dfc' }} />
                      <div>
                        <span className={`status-pill ${enr.progress >= 100 ? 'success' : 'warning'}`}>{enr.progress || 0} %</span>
                        <h3>{prog?.title || 'Formation'}</h3>
                        <p>{prog?.objectives || prog?.description || 'Parcours accessible.'}</p>
                        <div className="ops-inline-progress"><i><b style={{ width: `${enr.progress || 0}%` }} /></i><span>{enr.status}</span></div>
                      </div>
                      <footer>
                        <button className="btn btn-primary btn-sm" onClick={() => openCourse(enr)}><Play size={14} /> Ouvrir le parcours</button>
                      </footer>
                    </article>
                  )
                })}
              </div>
            ) : <p className="nf-help">Aucune inscription active pour votre compte.</p>}
          </section>

          {activeEnrollment && (
            <section className="workspace-card">
              <div className="card-title">
                <div><span>LECTEUR LMS</span><h2>{programOf(activeEnrollment.program_id)?.title || 'Cours'}</h2></div>
                <button className="btn btn-secondary btn-sm" onClick={() => setActiveEnrollment(null)}>Fermer</button>
              </div>
              <div className="ops-module-list">
                {modules.filter(m => m.program_id === activeEnrollment.program_id).map(mod => (
                  <div key={mod.id}>
                    <div className="ops-module-head">
                      <span>{mod.position}</span>
                      <div><strong>{mod.title}</strong><small>{mod.description}</small></div>
                    </div>
                    {lessons.filter(l => l.module_id === mod.id).map(lesson => {
                      const isDone = doneLessonIds.has(lesson.id)
                      return (
                        <div className="ops-lesson" key={lesson.id}>
                          <BookOpen size={15} />
                          <span><strong>{lesson.title}</strong><small>{lesson.resource_type} · {lesson.duration_minutes} min</small></span>
                          <span className={`status-pill ${isDone ? 'success' : 'muted'}`}>{isDone ? 'Terminée' : 'À lire'}</span>
                          <button className="btn btn-secondary btn-sm" onClick={() => setActiveLesson(lesson)}>Lire</button>
                          {!isDone && <button className="btn btn-primary btn-sm" onClick={() => markLessonDone(lesson)}><CheckCircle2 size={13} /> Valider</button>}
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>

              {activeLesson && (
                <div className="workspace-card" style={{ marginTop: 18, background: 'var(--canvas)' }}>
                  <h3>{activeLesson.title}</h3>
                  <div className="nf-lesson-content">{activeLesson.content || 'Contenu accessible via la ressource externe.'}</div>
                  <div className="nf-actions">
                    {safeHttpUrl(activeLesson.resource_url) && (
                      <a className="btn btn-secondary btn-sm" href={safeHttpUrl(activeLesson.resource_url)} target="_blank" rel="noreferrer">Ouvrir la ressource</a>
                    )}
                    <button className="btn btn-primary btn-sm" onClick={() => markLessonDone(activeLesson)}><CheckCircle2 size={14} /> Marquer comme terminé</button>
                  </div>
                </div>
              )}

              {assessments.length > 0 && (
                <div style={{ marginTop: 22 }}>
                  <h3>Évaluations & Quiz</h3>
                  {assessments.map(a => {
                    const myAttempts = attempts.filter(t => t.assessment_id === a.id && t.enrollment_id === activeEnrollment.id)
                    const best = myAttempts.length ? Math.max(...myAttempts.map(t => Number(t.score_percent))) : null
                    return (
                      <div className="nf-check-row" key={a.id}>
                        <span><strong>{a.title}</strong><br /><small>{a.phase} · Seuil {a.passing_score} % · {myAttempts.length}/{a.max_attempts} tentative(s){best !== null ? ` · Meilleur : ${best} %` : ''}</small></span>
                        {myAttempts.length < a.max_attempts && (
                          <button className="btn btn-primary btn-sm" onClick={() => { setQuiz(a); setAnswers({}) }}>Démarrer le quiz</button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {quiz && (
                <form className="workspace-form" style={{ marginTop: 18 }} onSubmit={submitQuiz}>
                  <h3>{quiz.title}</h3>
                  <p className="nf-help">{quiz.instructions}</p>
                  {(quiz.questions || []).map((q, idx) => (
                    <fieldset key={q.id || idx}>
                      <legend>{idx + 1}. {q.prompt}</legend>
                      {(q.choices || []).map((choice, cIdx) => (
                        <label className="nf-check-row" key={cIdx}>
                          <input type="radio" name={`q-${idx}`} required checked={answers[String(idx)] === cIdx} onChange={() => setAnswers({ ...answers, [String(idx)]: cIdx })} />
                          {choice}
                        </label>
                      ))}
                    </fieldset>
                  ))}
                  <div className="form-actions">
                    <button type="button" className="btn btn-secondary" onClick={() => setQuiz(null)}>Annuler</button>
                    <button className="btn btn-primary">Soumettre mes réponses</button>
                  </div>
                </form>
              )}
            </section>
          )}

          <div className="ops-dashboard-grid">
            <section className="workspace-card">
              <div className="card-title"><div><span>ASSIDUITÉ</span><h2>Mes émargements</h2></div><ClipboardCheck size={18} /></div>
              {attendance.length ? (
                <div className="workspace-table-wrap">
                  <table className="workspace-table">
                    <thead><tr><th>Date</th><th>Période</th><th>Statut</th></tr></thead>
                    <tbody>
                      {attendance.map(row => (
                        <tr key={row.id}><td>{row.attendance_date}</td><td>{row.period}</td><td><span className="status-pill success">{row.status}</span></td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="nf-help">Aucune présence enregistrée.</p>}
            </section>

            <section className="workspace-card">
              <div className="card-title"><div><span>ATTESTATIONS</span><h2>Mes certificats</h2></div><FileBadge size={18} /></div>
              {certificates.length ? certificates.map(cert => {
                const enr = enrollments.find(e => e.id === cert.enrollment_id)
                return (
                  <div className="nf-check-row" key={cert.id}>
                    <span><strong>{cert.reference}</strong><br /><small>{programOf(enr?.program_id)?.title || 'Formation'} · {cert.total_hours} h</small></span>
                    <button className="btn btn-secondary btn-sm" onClick={() => setPrintDoc({ kind: 'certificate', payload: { certificate: cert, student: { name: user?.name }, program: programOf(enr?.program_id), enrollment: enr } })}>
                      <Printer size={14} /> PDF
                    </button>
                  </div>
                )
              }) : <p className="nf-help">Aucun certificat délivré pour le moment.</p>}
            </section>
          </div>

          {enrollments.length > 0 && (
            <section className="workspace-card">
              <div className="card-title"><div><span>QUALITÉ</span><h2>Donner mon avis sur la formation</h2></div><Star size={18} /></div>
              <form className="workspace-form" onSubmit={submitSurvey}>
                <div className="ops-form-grid">
                  <label className="workspace-field"><span>Moment</span><select className="form-input" value={survey.phase} onChange={e => setSurvey({ ...survey, phase: e.target.value })}><option>À chaud</option><option>À froid</option></select></label>
                  <label className="workspace-field"><span>Note (0 à 10)</span><input className="form-input" type="number" min="0" max="10" value={survey.score} onChange={e => setSurvey({ ...survey, score: Number(e.target.value) })} /></label>
                  <label className="workspace-field wide"><span>Commentaire</span><textarea className="form-input" rows={2} value={survey.comment} onChange={e => setSurvey({ ...survey, comment: e.target.value })} /></label>
                </div>
                <button className="btn btn-primary btn-sm">Envoyer mon évaluation</button>
              </form>
            </section>
          )}
        </>
      )}
      {printDoc && <DocumentPrintModal kind={printDoc.kind} payload={printDoc.payload} onClose={() => setPrintDoc(null)} />}
    </PortalShell>
  )
}

export function CompanyPortal() {
  const [companies, setCompanies] = useState([])
  const [employees, setEmployees] = useState([])
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      supabase.from('companies').select('*'),
      supabase.from('contacts').select('*'),
      supabase.from('enrollments').select('*'),
    ]).then(([co, st, enr]) => {
      setCompanies(co.data || [])
      setEmployees(st.data || [])
      setEnrollments(enr.data || [])
      setLoading(false)
    })
  }, [])

  return (
    <PortalShell badge="Portail entreprise" subtitle="Suivi de vos collaborateurs inscrits, progression et assiduité">
      <div className="workspace-page-header">
        <div>
          <span className="workspace-kicker">ESPACE EMPLOYEUR / TUTEUR</span>
          <h1>{companies[0]?.name || 'Mon entreprise'}</h1>
          <p>Consultez l’avancement pédagogique et les inscriptions de vos salariés.</p>
        </div>
      </div>
      <section className="workspace-card">
        <div className="card-title"><div><span>COLLABORATEURS</span><h2>Salariés suivis ({employees.length})</h2></div><Building2 size={18} /></div>
        {loading ? <p className="nf-help">Chargement…</p> : employees.length ? (
          <div className="workspace-table-wrap">
            <table className="workspace-table">
              <thead><tr><th>Salarié</th><th>Formation</th><th>Progression</th><th>Statut</th></tr></thead>
              <tbody>
                {employees.map(emp => {
                  const empEnr = enrollments.find(e => e.contact_id === emp.id)
                  const pct = empEnr?.progress ?? emp.progress ?? 0
                  return (
                    <tr key={emp.id}>
                      <td><strong>{emp.name}</strong><br /><small>{emp.email}</small></td>
                      <td>{emp.program || '—'}</td>
                      <td><div className="ops-inline-progress"><i><b style={{ width: `${pct}%` }} /></i><span>{pct} %</span></div></td>
                      <td><span className="status-pill warning">{empEnr?.status || emp.enrollment_status}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="nf-help">Aucun collaborateur rattaché à votre entreprise pour le moment.</p>}
      </section>
    </PortalShell>
  )
}

export function FunderPortal() {
  const [cases, setCases] = useState([])
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      supabase.from('funding_cases').select('*').order('created_at', { ascending: false }),
      supabase.from('funding_documents').select('*').order('created_at', { ascending: false }),
    ]).then(([fc, fd]) => {
      setCases(fc.data || [])
      setDocs(fd.data || [])
      setLoading(false)
    })
  }, [])

  return (
    <PortalShell badge="Portail financeur (lecture seule)" subtitle="Consultation sécurisée des dossiers de prise en charge et justificatifs">
      <div className="workspace-page-header">
        <div>
          <span className="workspace-kicker">OPCO · CPF · FRANCE TRAVAIL</span>
          <h1>Dossiers financés</h1>
          <p>Accès en lecture seule aux demandes, montants accordés et pièces justificatives déposées.</p>
        </div>
      </div>
      <section className="workspace-card">
        <div className="card-title"><div><span>PRISES EN CHARGE</span><h2>Dossiers ({cases.length})</h2></div><Landmark size={18} /></div>
        {loading ? <p className="nf-help">Chargement…</p> : cases.length ? (
          <div className="workspace-table-wrap">
            <table className="workspace-table">
              <thead><tr><th>Référence</th><th>Dispositif</th><th>Demandé</th><th>Accordé</th><th>Statut</th><th>Pièces</th></tr></thead>
              <tbody>
                {cases.map(fc => {
                  const caseDocs = docs.filter(d => d.funding_case_id === fc.id)
                  const okCount = caseDocs.filter(d => d.status === 'Validé' || d.status === 'Déposé').length
                  return (
                    <tr key={fc.id}>
                      <td><strong>{fc.reference}</strong></td>
                      <td>{fc.funder}</td>
                      <td>{money(fc.requested)}</td>
                      <td>{money(fc.granted)}</td>
                      <td><span className="status-pill warning">{fc.status}</span></td>
                      <td>{okCount} / {caseDocs.length}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="nf-help">Aucun dossier de financement visible.</p>}
      </section>
    </PortalShell>
  )
}
