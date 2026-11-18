import { CheckCircle2, Clock3, MailCheck, ShieldAlert, ShieldX } from 'lucide-react'
import { useAuth } from '../context'

const STATUS = {
  pending: {
    icon: Clock3,
    eyebrow: 'DEMANDE EN COURS',
    title: 'Votre demande est en attente',
    body: 'Votre adresse e-mail est vérifiée. Un administrateur de la plateforme doit maintenant examiner votre demande. Vous retrouverez cet écran à chaque connexion tant qu’aucune décision n’a été prise.',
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
  const definition = STATUS[user?.accountStatus] || STATUS.pending
  const Icon = definition.icon
  const reason = user?.accountStatus === 'rejected' ? user.rejectionReason : user?.suspensionReason

  return <main className="access-flow-page">
    <section className="access-flow-card">
      <div className="access-flow-brand">NOVA<span>FORMA</span></div>
      <span className="access-flow-icon"><Icon size={30} /></span>
      <p className="workspace-kicker">{definition.eyebrow}</p>
      <h1>{definition.title}</h1>
      <p>{definition.body}</p>
      {reason && <div className="access-flow-reason"><strong>Motif communiqué</strong><span>{reason}</span></div>}
      <ol className="access-flow-steps">
        <li className="done"><MailCheck size={17} /><span>Adresse e-mail vérifiée</span></li>
        <li className={user?.accountStatus === 'pending' ? 'current' : 'done'}><CheckCircle2 size={17} /><span>Décision de la plateforme</span></li>
        <li><CheckCircle2 size={17} /><span>Configuration de l’organisation</span></li>
      </ol>
      <div className="form-actions">
        {user?.accountStatus === 'pending' && <button className="btn btn-secondary" onClick={refreshUser}>Actualiser mon statut</button>}
        <button className="btn btn-primary" onClick={logout}>Se déconnecter</button>
      </div>
      <small>Compte connecté : {user?.email}</small>
    </section>
  </main>
}
