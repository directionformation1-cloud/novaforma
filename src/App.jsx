import { useEffect, useState } from 'react'
import { AuthProvider, AppProvider, useAuth } from './context'
import { Layout } from './Layout'
import Login from './pages/Login'
import WorkspacePage from './pages/WorkspacePage'
import './App.css'

function AppInner() {
  const { user } = useAuth()
  const [page, setPage] = useState(() => localStorage.getItem('nf_page') || 'dashboard')

  useEffect(() => {
    localStorage.setItem('nf_page', page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [page])

  if (!user) return <Login />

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

