import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, MailCheck, RefreshCw, ShieldAlert, ShieldX } from 'lucide-react'
import { useAuth } from '../context'

const STATUS = {
  pending: {
    icon: Clock3,
    eyebrow: 'DEMANDE EN COURS',
    title: 'Votre demande est en attente',
    body: 'Un administrateur de la plateforme va examiner votre demande. Après validation, une invitation sécurisée sera envoyée par e-mail.',
  },
  invited: {
    icon: MailCheck,
    eyebrow: 'INVITATION ENVOYÉE',
    title: 'Consultez votre messagerie',
    body: 'Ouvrez le lien sécurisé reçu par e-mail pour choisir votre mot de passe. Si le lien a expiré, un administrateur peut renvoyer l’invitation.',
  },
  approved: {
    icon: Clock3,
    eyebrow: 'COMPTE APPROUVÉ',
    title: 'Votre invitation est en préparation',
    body: 'Votre demande a été approuvée, mais l’invitation doit encore être envoyée. Un administrateur peut relancer l’envoi.',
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
  const isPending = ['pending', 'approved'].includes(user?.accountStatus)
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
    setFeedback('Statut actualisé. Consultez également votre messagerie et vos courriers indésirables.')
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
            <span>{user?.emailVerified ? 'Adresse e-mail vérifiée' : 'Demande enregistrée'}</span>
          </li>
          <li className={user?.accountStatus === 'pending' ? 'current' : 'done'}>
            <CheckCircle2 size={17} />
            <span>Décision de l’administrateur</span>
          </li>
          <li className={user?.accountStatus === 'invited' ? 'current' : user?.invitationAccepted ? 'done' : ''}>
            <CheckCircle2 size={17} />
            <span>Invitation acceptée et mot de passe défini</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span>Entreprise configurée et accès au tableau de bord</span>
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
