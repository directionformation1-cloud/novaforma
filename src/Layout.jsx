import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp, useAuth } from './context'
import { canAccessPage, ROLE_LABELS } from './permissions'
import {
  Bell, BookOpen, BookOpenCheck, BriefcaseBusiness, Building2, CalendarClock, CalendarDays, ChevronDown,
  ChevronLeft, ClipboardCheck, Euro, FileBadge, Files, GraduationCap, Landmark, LayoutDashboard,
  LogOut, Menu, Search, Settings, ShieldCheck, Sparkles, UserPlus, UserRoundCheck, UserRoundCog, Users, X,
} from 'lucide-react'

const NAV_GROUPS = [
  {
    title: 'Pilotage',
    items: [
      { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
      { id: 'alerts', label: 'Alertes', icon: Bell },
      { id: 'reports', label: 'Pilotage & exports', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Commercial',
    items: [
      { id: 'pipeline', label: 'Pipeline admissions', icon: BriefcaseBusiness },
      { id: 'catalog-requests', label: 'Demandes catalogue', icon: UserPlus },
      { id: 'admissions', label: 'Parcours stagiaires', icon: ClipboardCheck },
      { id: 'funding', label: 'Financements', icon: Euro },
      { id: 'students', label: 'Apprenants & prospects', icon: Users },
      { id: 'companies', label: 'Entreprises', icon: Building2 },
      { id: 'billing', label: 'Devis & factures', icon: Euro },
    ],
  },
  {
    title: 'Pédagogie',
    items: [
      { id: 'programs', label: 'Formations & LMS', icon: BookOpen },
      { id: 'references', label: 'Référentiels RNCP / RS', icon: BookOpenCheck },
      { id: 'agenda', label: 'Agenda', icon: CalendarDays },
      { id: 'rooms', label: 'Salles', icon: Building2 },
      { id: 'assessments', label: 'Notes & corrections', icon: GraduationCap },
      { id: 'certificates', label: 'Certificats de réalisation', icon: FileBadge },
      { id: 'sessions', label: 'Sessions', icon: CalendarDays },
      { id: 'attendance', label: 'Émargement', icon: ClipboardCheck },
      { id: 'trainers', label: 'Formateurs', icon: UserRoundCheck },
    ],
  },
  {
    title: 'Conformité',
    items: [
      { id: 'compliance-dashboard', label: 'Vue conformité', icon: ShieldCheck },
      { id: 'quality', label: 'Préparation audit qualité', icon: ShieldCheck },
      { id: 'quality-actions', label: 'Réclamations & actions', icon: ClipboardCheck },
      { id: 'satisfaction', label: 'Satisfaction', icon: Users },
      { id: 'centers', label: 'Centres accompagnés', icon: Building2 },
      { id: 'company', label: '1. Entreprise & statuts', icon: BriefcaseBusiness },
      { id: 'nda', label: '2. NDA · DREETS', icon: FileBadge },
      { id: 'qualiopi', label: '3. Qualiopi & audits', icon: ShieldCheck },
      { id: 'uai', label: '4. UAI · CFA', icon: GraduationCap },
      { id: 'certification', label: '5. RNCP / RS', icon: BookOpenCheck },
      { id: 'edof', label: '6. EDOF · CPF', icon: Landmark },
      { id: 'compliance', label: '7. Pilotage continu', icon: ClipboardCheck },
      { id: 'deadlines', label: 'Échéances réglementaires', icon: CalendarClock },
      { id: 'compliance-documents', label: 'Pièces de conformité', icon: FileBadge },
    ],
  },
  {
    title: 'Administration',
    items: [
      { id: 'account-requests', label: 'Demandes de comptes', icon: UserPlus, requiresPlatformAdmin: true },
      { id: 'documents', label: 'Documents', icon: Files },
      { id: 'messages', label: 'Brouillons de messages', icon: Files },
      { id: 'team', label: 'Équipe & invitations', icon: Users },
      { id: 'audit', label: "Journal d’activité", icon: UserRoundCog },
      { id: 'settings', label: 'Paramètres', icon: Settings },
    ],
  },
]

export function Layout({ children, page, onNavigate }) {
  const { user, logout } = useAuth()
  const { centers, selectedCenter, selectedCenterId, selectCenter, alerts } = useApp()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [centerMenuOpen, setCenterMenuOpen] = useState(false)
  const searchInputRef = useRef(null)

  useEffect(() => {
    const onKeyDown = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const navResults = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return []
    return NAV_GROUPS.flatMap((group) => group.items)
      .filter((item) => canAccessPage(user?.role, item.id) && item.label.toLowerCase().includes(query))
      .slice(0, 7)
  }, [search, user?.role])

  const openAlerts = alerts.filter((alert) => !alert.resolved)
  const navigate = (nextPage) => {
    onNavigate(nextPage)
    setMobileOpen(false)
    setSearch('')
  }

  return (
    <div className="app-shell admin-workspace-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)} />}

      <aside className={`workspace-sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`}>
        <div className="workspace-brand">
          <div className="workspace-mark"><Sparkles size={19} /></div>
          {!collapsed && <div className="brand-copy"><strong>{user?.organization || 'NovaForma'}</strong><span>CRM · LMS · CONFORMITÉ</span></div>}
          <button className="sidebar-collapse" onClick={() => setCollapsed((value) => !value)} aria-label="Réduire le menu"><ChevronLeft size={16} /></button>
        </div>

        <div className="center-switcher-wrap">
          <button className="organization-switcher" onClick={() => !collapsed && setCenterMenuOpen((value) => !value)}>
            <div className="organization-dot" />
            {!collapsed && <div><strong>{user?.organization || 'Mon organisme'}</strong><span>{selectedCenter ? `Centre : ${selectedCenter.name}` : user?.role}</span></div>}
            {!collapsed && <ChevronDown size={14} />}
          </button>
          {centerMenuOpen && !collapsed && (
            <div className="center-switcher-menu">
              <span>CENTRE DE CONFORMITÉ</span>
              {centers.map((center) => (
                <button key={center.id} className={selectedCenterId === center.id ? 'active' : ''} onClick={() => { selectCenter(center.id); setCenterMenuOpen(false) }}>
                  <i>{center.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</i>
                  <span><strong>{center.name}</strong><small>{center.contactName}</small></span>
                </button>
              ))}
              <button className="new-center-link" onClick={() => { navigate('centers'); setCenterMenuOpen(false) }}>+ Gérer les centres</button>
            </div>
          )}
        </div>

        <nav className="workspace-nav" aria-label="Navigation principale">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.title}>
              {!collapsed && <div className="nav-group-title">{group.title}</div>}
              {group.items.map((item) => {
                if (!canAccessPage(user?.role, item.id)) return null
                const Icon = item.icon
                const active = page === item.id
                return (
                  <button key={item.id} className={`workspace-nav-item ${active ? 'active' : ''}`} onClick={() => navigate(item.id)} title={collapsed ? item.label : undefined}>
                    <span className="nav-icon"><Icon size={16} /></span>
                    {!collapsed && <span>{item.label}</span>}
                    {item.id === 'alerts' && openAlerts.length > 0 && !collapsed && <b>{openAlerts.length}</b>}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar avatar-sm" style={{ background: user?.color }}>{user?.avatar}</div>
          {!collapsed && <div className="sidebar-user-copy"><strong>{user?.name}</strong><span>{ROLE_LABELS[user?.role] || user?.role} · {user?.email}</span></div>}
          <button className="icon-button" onClick={logout} aria-label="Se déconnecter"><LogOut size={17} /></button>
        </div>
      </aside>

      <section className={`workspace-main ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="workspace-topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen((value) => !value)} aria-label="Ouvrir le menu">{mobileOpen ? <X size={19} /> : <Menu size={19} />}</button>
          <div className="global-search-wrap">
            <div className="global-search"><Search size={17} /><input ref={searchInputRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un module…" /><kbd>Ctrl K</kbd></div>
            {navResults.length > 0 && <div className="search-results">{navResults.map((item) => <button key={item.id} onClick={() => navigate(item.id)}><item.icon size={16} />{item.label}</button>)}</div>}
          </div>
          <div className="topbar-actions">
            <div className="topbar-admin-badge"><ShieldCheck size={14} /> {user?.isPlatformAdmin ? 'Admin plateforme' : 'Compte approuvé'}</div>
            <div className="notification-wrap">
              <button className="icon-button notification-button" onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notifications"><Bell size={18} />{openAlerts.length > 0 && <b>{openAlerts.length}</b>}</button>
              {notificationsOpen && <div className="notification-panel"><div className="notification-heading"><strong>Échéances à surveiller</strong><button onClick={() => { navigate('deadlines'); setNotificationsOpen(false) }}>Tout voir</button></div>{openAlerts.slice(0, 4).map((alert) => <button className="notification-row" key={alert.id} onClick={() => { selectCenter(alert.centerId); navigate('deadlines'); setNotificationsOpen(false) }}><span className={`notification-level ${alert.level === 'Important' ? 'critical' : ''}`} /><span><strong>{alert.title}</strong><small>{centers.find((center) => center.id === alert.centerId)?.name}</small></span></button>)}</div>}
            </div>
            <div className="avatar avatar-sm" style={{ background: user?.color }}>{user?.avatar}</div>
          </div>
        </header>
        <main className="workspace-content">{children}</main>
      </section>
    </div>
  )
}
