import { useEffect, useState } from 'react'
import { AuthProvider, AppProvider, useAuth } from './context'
import { Layout } from './Layout'
import Login from './pages/Login'
import WorkspacePage from './pages/WorkspacePage'
import './App.css'

function AppInner() {
  const { user, authLoading } = useAuth()
  const [page, setPage] = useState(() => localStorage.getItem('nf_page') || 'dashboard')
  const isAdminRoute = window.location.pathname.startsWith('/admin')

  useEffect(() => {
    localStorage.setItem('nf_page', page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [page])

  useEffect(() => {
    if (authLoading) return
    if (user && !isAdminRoute) window.history.replaceState({}, '', '/admin')
  }, [authLoading, isAdminRoute, user])

  if (authLoading) return <div className="app-loading">Chargement de votre espace…</div>
  if (!user) return <Login initialMode={isAdminRoute ? 'login' : null} />

  return (
    <Layout page={page} onNavigate={setPage}>
      <WorkspacePage page={page} onNavigate={setPage} />
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <AppInner />
      </AppProvider>
    </AuthProvider>
  )
}

