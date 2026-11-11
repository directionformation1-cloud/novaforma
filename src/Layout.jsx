import { useMemo, useState } from 'react'
import { useApp, useAuth } from './context'
import {
  Bell, BookOpen, BriefcaseBusiness, Building2, CalendarDays, ChevronLeft,
  ClipboardCheck, Euro, FileClock, FileText, GraduationCap, Landmark,
  LayoutDashboard, LogOut, Menu, MessageCircle, Search, Settings, ShieldCheck,
  Sparkles, UserRoundCheck, Users, X,
} from 'lucide-react'

const NAV_GROUPS = [
  {
    title: 'Pilotage',
    items: [
      { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
      { id: 'alerts', label: 'Alertes', icon: Bell },
    ],
  },
  {
    title: 'Commercial',
    items: [
      { id: 'pipeline', label: 'Pipeline', icon: BriefcaseBusiness },
      { id: 'contacts', label: 'Contacts', icon: Users },
      { id: 'companies', label: 'Entreprises', icon: Building2 },
      { id: 'funding', label: 'Financements', icon: Landmark },
      { id: 'billing', label: 'Devis & factures', icon: Euro },
    ],
  },
  {
    title: 'Pédagogie',
    items: [
      { id: 'programs', label: 'Formations & LMS', icon: BookOpen },
      { id: 'references', label: 'RNCP / RS', icon: GraduationCap },
      { id: 'agenda', label: 'Agenda', icon: CalendarDays },
      { id: 'sessions', label: 'Sessions & émargement', icon: ClipboardCheck },
      { id: 'cfa', label: 'Apprentissage', icon: UserRoundCheck },
      { id: 'trainers', label: 'Intervenants', icon: Users },
    ],
  },
  {
    title: 'Conformité',
    items: [
      { id: 'quality', label: 'Accompagnement Qualiopi', icon: ShieldCheck },
      { id: 'bpf', label: 'BPF', icon: FileText },
      { id: 'audit', label: "Journal d'audit", icon: FileClock },
    ],
  },
  {
    title: 'Espace',
    items: [
      { id: 'messages', label: 'Messages', icon: MessageCircle },
      { id: 'settings', label: 'Paramètres', icon: Settings },
    ],
  },
]

export function Layout({ children, page, onNavigate }) {
  const { user, logout } = useAuth()
  const { alerts } = useApp()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const navResults = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return []
    return NAV_GROUPS.flatMap((group) => group.items).filter((item) => item.label.toLowerCase().includes(query)).slice(0, 6)
  }, [search])

  const navigate = (nextPage) => {
    onNavigate(nextPage)
    setMobileOpen(false)
    setSearch('')
  }

  const openAlerts = alerts.filter((alert) => !alert.resolved)

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)} />}

      <aside className={`workspace-sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`}>
        <div className="workspace-brand">
          <div className="workspace-mark"><Sparkles size={19} /></div>
          {!collapsed && (
            <div className="brand-copy">
              <strong>{user?.organization || 'NovaForma'}</strong>
              <span>CRM · LMS · Qualité</span>
            </div>
          )}
          <button className="sidebar-collapse" onClick={() => setCollapsed((value) => !value)} aria-label="Réduire le menu">
            <ChevronLeft size={16} />
          </button>
        </div>

        <div className="organization-switcher">
          <div className="organization-dot" />
          {!collapsed && <div><strong>{user?.organization || 'NovaForma'}</strong><span>{user?.role}</span></div>}
        </div>

        <nav className="workspace-nav" aria-label="Navigation principale">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.title}>
              {!collapsed && <div className="nav-group-title">{group.title}</div>}
              {group.items.map((item) => {
                const Icon = item.icon
                const active = page === item.id
                return (
                  <button
                    key={item.id}
                    className={`workspace-nav-item ${active ? 'active' : ''}`}
                    onClick={() => navigate(item.id)}
                    title={collapsed ? item.label : undefined}
                  >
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
          {!collapsed && <div className="sidebar-user-copy"><strong>{user?.name}</strong><span>{user?.email}</span></div>}
          <button className="icon-button" onClick={logout} aria-label="Se déconnecter"><LogOut size={17} /></button>
        </div>
      </aside>

      <section className={`workspace-main ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="workspace-topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen((value) => !value)} aria-label="Ouvrir le menu">
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          <div className="global-search-wrap">
            <div className="global-search">
              <Search size={17} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un module…" />
              <kbd>⌘ K</kbd>
            </div>
            {navResults.length > 0 && (
              <div className="search-results">
                {navResults.map((item) => (
                  <button key={item.id} onClick={() => navigate(item.id)}>
                    <item.icon size={16} />{item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="topbar-actions">
            <div className="topbar-status"><span /> Données démo locales</div>
            <div className="notification-wrap">
              <button className="icon-button notification-button" onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notifications">
                <Bell size={18} />
                {openAlerts.length > 0 && <b>{openAlerts.length}</b>}
              </button>
              {notificationsOpen && (
                <div className="notification-panel">
                  <div className="notification-heading"><strong>Alertes actives</strong><button onClick={() => { navigate('alerts'); setNotificationsOpen(false) }}>Tout voir</button></div>
                  {openAlerts.map((alert) => (
                    <button className="notification-row" key={alert.id} onClick={() => { navigate('alerts'); setNotificationsOpen(false) }}>
                      <span className={`notification-level ${alert.level === 'Critique' ? 'critical' : ''}`} />
                      <span><strong>{alert.title}</strong><small>{alert.module}</small></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="avatar avatar-sm" style={{ background: user?.color }}>{user?.avatar}</div>
          </div>
        </header>

        <main className="workspace-content">{children}</main>
      </section>
    </div>
  )
}
