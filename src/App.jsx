import { useEffect, useState } from 'react'
import { AuthProvider, AppProvider, useAuth } from './context'
import { Layout } from './Layout'
import Login from './pages/Login'
import WorkspacePage from './pages/WorkspacePage'
import ResetPassword from './pages/ResetPassword'
import AccessStatusPage from './pages/AccessStatusPage'
import OrganizationOnboarding from './pages/OrganizationOnboarding'
import PlatformAdminPage from './pages/PlatformAdminPage'
import { canAccessPage, firstPageForRole, ROLE_LABELS } from './permissions'
import './App.css'

function AppInner() {
  const { user, authLoading, recoveryMode, logout } = useAuth()
  const [page, setPage] = useState(() => localStorage.getItem('nf_page') || 'dashboard')
  const isAdminRoute = window.location.pathname.startsWith('/admin')

  useEffect(() => {
    localStorage.setItem('nf_page', page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [page])

  useEffect(() => {
    if (authLoading) return
    if (user && !isAdminRoute && !recoveryMode) window.history.replaceState({}, '', '/admin')
  }, [authLoading, isAdminRoute, recoveryMode, user])

  if (authLoading) return <div className="app-loading">Chargement de votre espace…</div>
  if (recoveryMode) return <ResetPassword />
  if (!user) return <Login initialMode={isAdminRoute ? 'login' : null} />
  if (user.isPlatformAdmin) return <PlatformAdminPage />
  if (['pending', 'rejected', 'suspended'].includes(user.accountStatus)) return <AccessStatusPage />
  if (user.accountStatus === 'approved' && !user.organizationId) return <OrganizationOnboarding />
  if (user.accountStatus !== 'active' || !user.organizationId) return <AccessStatusPage />
  const firstPage = firstPageForRole(user.role)
  if (!firstPage) return <div className="access-denied"><div><span>PORTAIL À FINALISER</span><h1>{ROLE_LABELS[user.role] || 'Espace utilisateur'}</h1><p>Votre compte est actif, mais aucun portail adapté à ce rôle n’est encore disponible. Les écrans d’administration et les données privées de l’organisation restent inaccessibles.</p><button className="btn btn-primary" onClick={logout}>Se déconnecter</button></div></div>
  const authorizedPage = canAccessPage(user.role, page) ? page : firstPage

  return (
    <AppProvider key={`${user.id}:${user.organizationId}`}>
      <Layout page={authorizedPage} onNavigate={setPage}>
        <WorkspacePage page={authorizedPage} onNavigate={setPage} />
      </Layout>
    </AppProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  )
}

