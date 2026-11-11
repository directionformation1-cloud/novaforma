import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)
const AppContext = createContext(null)

const DEMO_USERS = [
  {
    id: 'u-1', email: 'direction@novaforma.fr', password: 'Demo2026!', name: 'Maya Laurent',
    role: 'Super administratrice', avatar: 'ML', color: '#6d5dfc', organization: 'NovaForma',
  },
  {
    id: 'u-2', email: 'formateur@novaforma.fr', password: 'Demo2026!', name: 'Thomas Bernard',
    role: 'Formateur', avatar: 'TB', color: '#ff7a59', organization: 'NovaForma',
  },
]

function safeRead(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => safeRead('nf_user', null))

  const persistUser = useCallback((nextUser) => {
    setUser(nextUser)
    if (nextUser) localStorage.setItem('nf_user', JSON.stringify(nextUser))
    else localStorage.removeItem('nf_user')
  }, [])

  const login = useCallback((email, password) => {
    const found = DEMO_USERS.find(
      (candidate) => candidate.email.toLowerCase() === email.trim().toLowerCase() && candidate.password === password,
    )
    if (!found) return { success: false, error: 'Adresse e-mail ou mot de passe incorrect.' }
    const { password: _password, ...sessionUser } = found
    persistUser(sessionUser)
    return { success: true }
  }, [persistUser])

  const register = useCallback(({ name, email, organization }) => {
    const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
    persistUser({
      id: `u-${Date.now()}`, name, email, organization, role: 'Super administrateur',
      avatar: initials || 'NF', color: '#6d5dfc',
    })
    return { success: true }
  }, [persistUser])

  const logout = useCallback(() => persistUser(null), [persistUser])

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

const INITIAL_DATA = {
  learners: [
    { id: 'ap-1', name: 'Yasmine Benali', email: 'yasmine.benali@email.fr', phone: '06 12 34 56 78', company: 'Atelier Rive Gauche', status: 'Actif', program: 'Excel avancé', progress: 72, funding: 'OPCO' },
    { id: 'ap-2', name: 'Lucas Martin', email: 'lucas.martin@email.fr', phone: '06 22 18 40 31', company: 'Indépendant', status: 'Actif', program: 'Manager une équipe', progress: 45, funding: 'CPF' },
    { id: 'ap-3', name: 'Sofia Mendes', email: 'sofia.mendes@email.fr', phone: '07 48 29 13 05', company: 'Studio Miroir', status: 'Prospect', program: 'No-code & automatisation', progress: 0, funding: 'À définir' },
    { id: 'ap-4', name: 'Nassim Haddad', email: 'nassim.haddad@email.fr', phone: '06 73 09 17 42', company: 'Novatek', status: 'Actif', program: 'Soudure TIG', progress: 88, funding: 'France Travail' },
    { id: 'ap-5', name: 'Claire Dubois', email: 'claire.dubois@email.fr', phone: '07 11 56 82 30', company: 'Coopérative Atlas', status: 'Ancien', program: 'Référent qualité', progress: 100, funding: 'Entreprise' },
  ],
  companies: [
    { id: 'co-1', name: 'Atelier Rive Gauche', contact: 'Élodie Perrin', email: 'rh@atelier-rg.fr', learners: 8, revenue: 18400, status: 'Cliente' },
    { id: 'co-2', name: 'Studio Miroir', contact: 'Marc Fabre', email: 'marc@studiomiroir.fr', learners: 3, revenue: 6200, status: 'Prospect' },
    { id: 'co-3', name: 'Novatek', contact: 'Aïcha Saïd', email: 'formation@novatek.fr', learners: 12, revenue: 31600, status: 'Cliente' },
    { id: 'co-4', name: 'Coopérative Atlas', contact: 'Inès Roy', email: 'ines@atlas.coop', learners: 5, revenue: 12800, status: 'Cliente' },
  ],
  opportunities: [
    { id: 'op-1', title: 'Parcours Excel — 8 salariés', company: 'Atelier Rive Gauche', value: 14400, stage: 'Proposition', owner: 'Maya', next: '2026-11-13' },
    { id: 'op-2', title: 'Formation managers', company: 'Novatek', value: 21800, stage: 'Négociation', owner: 'Maya', next: '2026-11-12' },
    { id: 'op-3', title: 'Audit blanc Qualiopi', company: 'Studio Miroir', value: 3200, stage: 'Qualification', owner: 'Samir', next: '2026-11-18' },
    { id: 'op-4', title: 'No-code — équipe marketing', company: 'Coopérative Atlas', value: 9600, stage: 'Nouveau', owner: 'Samir', next: '2026-11-21' },
    { id: 'op-5', title: 'Soudure TIG — alternants', company: 'Novatek', value: 28000, stage: 'Gagné', owner: 'Maya', next: '2026-11-03' },
  ],
  programs: [
    { id: 'fo-1', title: 'Excel avancé & tableaux de bord', category: 'Bureautique', duration: 21, format: 'Hybride', learners: 16, modules: 8, published: true, color: '#6d5dfc' },
    { id: 'fo-2', title: 'Manager une équipe au quotidien', category: 'Management', duration: 28, format: 'Présentiel', learners: 11, modules: 6, published: true, color: '#ff7a59' },
    { id: 'fo-3', title: 'No-code & automatisation', category: 'Numérique', duration: 14, format: 'Distanciel', learners: 9, modules: 7, published: true, color: '#23b5a9' },
    { id: 'fo-4', title: 'Soudure TIG — perfectionnement', category: 'Industrie', duration: 35, format: 'Présentiel', learners: 7, modules: 5, published: false, color: '#f5b942' },
  ],
  sessions: [
    { id: 'se-1', title: 'Excel avancé — Groupe A', program: 'Excel avancé & tableaux de bord', trainer: 'Thomas Bernard', start: '2026-11-12', end: '2026-11-14', place: 'Salle Horizon', learners: 8, attendance: 86, status: 'Planifiée' },
    { id: 'se-2', title: 'No-code — Novembre', program: 'No-code & automatisation', trainer: 'Lina Moreau', start: '2026-11-16', end: '2026-11-18', place: 'Classe virtuelle', learners: 9, attendance: 0, status: 'Planifiée' },
    { id: 'se-3', title: 'Management — Équipe 2', program: 'Manager une équipe au quotidien', trainer: 'Thomas Bernard', start: '2026-11-05', end: '2026-11-07', place: 'Salle Atlas', learners: 6, attendance: 100, status: 'Terminée' },
    { id: 'se-4', title: 'Soudure TIG — Atelier 4', program: 'Soudure TIG — perfectionnement', trainer: 'Karim Louati', start: '2026-11-23', end: '2026-11-27', place: 'Atelier 2', learners: 7, attendance: 0, status: 'Brouillon' },
  ],
  invoices: [
    { id: 'FAC-2026-041', customer: 'Novatek', amount: 12800, due: '2026-11-08', status: 'En retard', type: 'Facture' },
    { id: 'FAC-2026-042', customer: 'Atelier Rive Gauche', amount: 7200, due: '2026-11-20', status: 'Envoyée', type: 'Facture' },
    { id: 'DEV-2026-019', customer: 'Studio Miroir', amount: 3200, due: '2026-11-25', status: 'À signer', type: 'Devis' },
    { id: 'FAC-2026-040', customer: 'Coopérative Atlas', amount: 9600, due: '2026-10-30', status: 'Payée', type: 'Facture' },
  ],
  alerts: [
    { id: 'al-1', title: 'Facture FAC-2026-041 en retard', detail: 'Novatek · 12 800 € · échéance dépassée de 3 jours', level: 'Critique', module: 'Finance', resolved: false },
    { id: 'al-2', title: 'Émargement incomplet', detail: 'Excel avancé — Groupe A · 2 signatures manquantes', level: 'Important', module: 'Agenda', resolved: false },
    { id: 'al-3', title: 'Preuve Qualiopi à renouveler', detail: 'Indicateur 11 · échéance dans 12 jours', level: 'À surveiller', module: 'Qualité', resolved: false },
  ],
  audit: [
    { id: 'au-1', action: 'Émargement signé', actor: 'Yasmine Benali', at: '2026-11-11 09:02', hash: '9f3c…e81a' },
    { id: 'au-2', action: 'Facture générée', actor: 'Maya Laurent', at: '2026-11-10 17:41', hash: '3bb8…1c0f' },
    { id: 'au-3', action: 'Programme publié', actor: 'Thomas Bernard', at: '2026-11-10 11:26', hash: 'c127…73de' },
  ],
}

export function AppProvider({ children }) {
  const [data, setData] = useState(() => safeRead('nf_workspace_data', INITIAL_DATA))

  const commit = useCallback((updater) => {
    setData((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater
      localStorage.setItem('nf_workspace_data', JSON.stringify(next))
      return next
    })
  }, [])

  const addRecord = useCallback((collection, record) => {
    const created = { ...record, id: `${collection.slice(0, 2)}-${Date.now()}` }
    commit((current) => ({ ...current, [collection]: [created, ...current[collection]] }))
    return created
  }, [commit])

  const updateRecord = useCallback((collection, id, updates) => {
    commit((current) => ({
      ...current,
      [collection]: current[collection].map((item) => item.id === id ? { ...item, ...updates } : item),
    }))
  }, [commit])

  const deleteRecord = useCallback((collection, id) => {
    commit((current) => ({
      ...current,
      [collection]: current[collection].filter((item) => item.id !== id),
    }))
  }, [commit])

  const resetDemo = useCallback(() => commit(INITIAL_DATA), [commit])

  const stats = useMemo(() => ({
    activeLearners: data.learners.filter((learner) => learner.status === 'Actif').length,
    upcomingSessions: data.sessions.filter((session) => session.status === 'Planifiée').length,
    pipeline: data.opportunities.filter((opportunity) => opportunity.stage !== 'Gagné').reduce((sum, opportunity) => sum + opportunity.value, 0),
    invoiced: data.invoices.filter((invoice) => invoice.type === 'Facture').reduce((sum, invoice) => sum + invoice.amount, 0),
    overdue: data.invoices.filter((invoice) => invoice.status === 'En retard').reduce((sum, invoice) => sum + invoice.amount, 0),
    qualityCoverage: 82,
  }), [data])

  return (
    <AppContext.Provider value={{ ...data, stats, addRecord, updateRecord, deleteRecord, resetDemo }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
