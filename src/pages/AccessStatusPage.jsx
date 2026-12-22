import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, MailCheck, RefreshCw, ShieldAlert, ShieldX } from 'lucide-react'
import { useAuth } from '../context'

const STATUS = {
  pending: {
    icon: Clock3,
    eyebrow: 'DEMANDE EN COURS',
    title: 'Votre demande est en attente',
    body: 'Un administrateur de la plateforme va examiner votre demande. Dès qu’elle sera acceptée, cet écran passera automatiquement à la configuration de votre organisation et à l’accès complet à tous les modules.',
  },
  rejected: {
    icon: ShieldX,
    eyebrow: 'DEMANDE REFUSÉE',
    title: 'Votre demande n’a pas été acceptée',
    body: 'Aucun espace métier ni aucune organisation n’a été créé pour ce compte.',
  },
  suspended: {
    icon: ShieldAlert,
    eyebrow: 'COMPTE SUSPENDU',
    title: 'Votre accès est suspendu',
    body: 'L’accès aux données et aux modules de votre organisation a été révoqué. Contactez l’administration de Novaforma pour obtenir des précisions.',
  },
}

export default function AccessStatusPage() {
  const { user, refreshUser, logout } = useAuth()
  const [checking, setChecking] = useState(false)
  const [feedback, setFeedback] = useState('')
  const isPending = user?.accountStatus === 'pending'
  const definition = STATUS[user?.accountStatus] || STATUS.pending
  const Icon = definition.icon
  const reason = user?.accountStatus === 'rejected' ? user.rejectionReason : user?.suspensionReason

  // Automatically check whether an admin has approved the account.
  useEffect(() => {
    if (!isPending) return undefined
    const timer = setInterval(() => {
      refreshUser().catch(() => {})
    }, 6000)
    return () => clearInterval(timer)
  }, [isPending, refreshUser])

  const handleRefresh = async () => {
    setChecking(true)
    setFeedback('')
    await refreshUser()
    setChecking(false)
    setFeedback('Statut actualisé. Dès acceptation par l’administrateur, vous passerez automatiquement à l’étape suivante.')
  }

  return (
    <main className="access-flow-page">
      <section className="access-flow-card">
        <div className="access-flow-brand">NOVA<span>FORMA</span></div>
        <span className="access-flow-icon"><Icon size={30} /></span>
        <p className="workspace-kicker">{definition.eyebrow}</p>
        <h1>{definition.title}</h1>
        <p>{definition.body}</p>
        {reason && <div className="access-flow-reason"><strong>Motif communiqué</strong><span>{reason}</span></div>}
        {feedback && isPending && <p className="nf-help" role="status">{feedback}</p>}
        <ol className="access-flow-steps">
          <li className={user?.emailVerified ? 'done' : 'current'}>
            <MailCheck size={17} />
            <span>{user?.emailVerified ? 'Adresse e-mail vérifiée' : 'Demande enregistrée (e-mail en attente)'}</span>
          </li>
          <li className={isPending ? 'current' : 'done'}>
            <CheckCircle2 size={17} />
            <span>Décision de l’administrateur</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span>Finalisation du compte & accès complet</span>
          </li>
        </ol>
        <div className="form-actions">
          {isPending && (
            <button className="btn btn-secondary" disabled={checking} onClick={handleRefresh}>
              <RefreshCw size={15} /> {checking ? 'Vérification…' : 'Actualiser mon statut'}
            </button>
          )}
          <button className="btn btn-primary" onClick={logout}>Se déconnecter</button>
        </div>
        <small>Compte connecté : {user?.email}</small>
      </section>
    </main>
  )
}
