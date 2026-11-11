import { useState } from 'react'
import { useAuth } from '../context'
import { Bell, Shield, Palette, Globe, Moon, Sun, Zap, Check } from 'lucide-react'

const THEMES = [
  { id: 'indigo', label: 'Indigo', color: '#6366f1' },
  { id: 'violet', label: 'Violet', color: '#8b5cf6' },
  { id: 'cyan', label: 'Cyan', color: '#06b6d4' },
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
  { id: 'orange', label: 'Orange', color: '#f97316' },
  { id: 'rose', label: 'Rose', color: '#f43f5e' },
]

export default function Settings() {
  const { user } = useAuth()
  const [activeSection, setActiveSection] = useState('profile')
  const [saved, setSaved] = useState(false)
  const [selectedTheme, setSelectedTheme] = useState('indigo')
  const [notifications, setNotifications] = useState({
    email: true, push: true, invoices: true, projects: true, team: false,
  })
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    company: 'EasyBusiness Inc.',
    timezone: 'UTC-5 (Eastern)',
    language: 'English',
  })

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const sections = [
    { id: 'profile', label: 'Profile', icon: Zap },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'security', label: 'Security & Privacy', icon: Shield },
    { id: 'billing', label: 'Billing', icon: Globe },
  ]

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            Manage your account and workspace preferences
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} style={{ gap: 8 }}>
          {saved ? <><Check size={16} /> Saved!</> : 'Save Changes'}
        </button>
      </div>

      <div className="settings-layout">
        {/* Sidebar */}
        <div className="settings-sidebar">
          {sections.map(s => {
            const Icon = s.icon
            return (
              <button
                key={s.id}
                className={`settings-nav-item ${activeSection === s.id ? 'active' : ''}`}
                onClick={() => setActiveSection(s.id)}
              >
                <Icon size={16} />
                {s.label}
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="settings-content card">
          {activeSection === 'profile' && (
            <div>
              <h3 style={{ marginBottom: 6 }}>Profile Settings</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Update your personal information</p>

              {/* Avatar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
                <div className="avatar avatar-xl" style={{ background: user?.color || '#6366f1', color: '#fff', fontSize: 24, boxShadow: 'var(--shadow-glow)' }}>
                  {user?.avatar}
                </div>
                <div>
                  <button className="btn btn-secondary btn-sm" style={{ marginBottom: 6 }}>Change photo</button>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>PNG, JPG up to 5MB</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input className="form-input" type="email" value={profile.email} onChange={e => setProfile({...profile, email: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input className="form-input" value={profile.company} onChange={e => setProfile({...profile, company: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Timezone</label>
                  <select className="form-input" value={profile.timezone} onChange={e => setProfile({...profile, timezone: e.target.value})}>
                    <option>UTC-8 (Pacific)</option>
                    <option>UTC-7 (Mountain)</option>
                    <option>UTC-6 (Central)</option>
                    <option>UTC-5 (Eastern)</option>
                    <option>UTC+0 (London)</option>
                    <option>UTC+1 (Paris)</option>
                    <option>UTC+8 (Singapore)</option>
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Language</label>
                  <select className="form-input" style={{ maxWidth: 300 }} value={profile.language} onChange={e => setProfile({...profile, language: e.target.value})}>
                    <option>English</option>
                    <option>French</option>
                    <option>Spanish</option>
                    <option>German</option>
                    <option>Arabic</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'notifications' && (
            <div>
              <h3 style={{ marginBottom: 6 }}>Notifications</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Choose how and when you're notified</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {Object.entries(notifications).map(([key, val]) => {
                  const labels = {
                    email: { title: 'Email notifications', desc: 'Receive important updates via email' },
                    push: { title: 'Push notifications', desc: 'Browser push notifications' },
                    invoices: { title: 'Invoice alerts', desc: 'When invoices are paid, overdue, or created' },
                    projects: { title: 'Project updates', desc: 'Progress updates and deadline reminders' },
                    team: { title: 'Team activity', desc: 'When team members complete tasks or join projects' },
                  }
                  const info = labels[key] || { title: key, desc: '' }
                  return (
                    <div key={key} className="notif-setting">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{info.title}</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{info.desc}</div>
                      </div>
                      <button
                        className={`toggle ${val ? 'on' : ''}`}
                        onClick={() => setNotifications({...notifications, [key]: !val})}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {activeSection === 'appearance' && (
            <div>
              <h3 style={{ marginBottom: 6 }}>Appearance</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Customize your visual experience</p>

              <div style={{ marginBottom: 28 }}>
                <div className="form-label" style={{ marginBottom: 12, display: 'block' }}>Color Theme</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {THEMES.map(t => (
                    <button
                      key={t.id}
                      className={`theme-swatch ${selectedTheme === t.id ? 'selected' : ''}`}
                      style={{ '--swatch-color': t.color }}
                      onClick={() => setSelectedTheme(t.id)}
                      title={t.label}
                    >
                      <div className="swatch-color" style={{ background: t.color }} />
                      {selectedTheme === t.id && <Check size={14} className="swatch-check" />}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 24 }}>
                <div className="form-label" style={{ marginBottom: 12, display: 'block' }}>Mode</div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {[{ label: 'Dark', icon: Moon }, { label: 'Light', icon: Sun }].map(m => {
                    const Icon = m.icon
                    const isDark = m.label === 'Dark'
                    return (
                      <button
                        key={m.label}
                        className={`mode-btn ${isDark ? 'active' : ''}`}
                        style={{ cursor: 'default', opacity: isDark ? 1 : 0.5 }}
                      >
                        <Icon size={18} />
                        {m.label}
                        {isDark && <span style={{ fontSize: 11, color: 'var(--success)', marginLeft: 4 }}>Active</span>}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <div className="form-label" style={{ marginBottom: 12, display: 'block' }}>Density</div>
                <div className="filter-tabs" style={{ width: 'fit-content' }}>
                  {['Compact', 'Normal', 'Comfortable'].map(d => (
                    <button key={d} className={`filter-tab ${d === 'Normal' ? 'active' : ''}`}>{d}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'security' && (
            <div>
              <h3 style={{ marginBottom: 6 }}>Security & Privacy</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Keep your account secure</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div className="security-card">
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Password</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Last changed 3 months ago</div>
                  </div>
                  <button className="btn btn-secondary btn-sm">Change Password</button>
                </div>

                <div className="security-card">
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Two-Factor Authentication</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Add extra security to your account</div>
                  </div>
                  <button className="btn btn-primary btn-sm">Enable 2FA</button>
                </div>

                <div className="security-card">
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Active Sessions</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>2 active sessions</div>
                  </div>
                  <button className="btn btn-danger btn-sm">Revoke All</button>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'billing' && (
            <div>
              <h3 style={{ marginBottom: 6 }}>Billing & Subscription</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Manage your plan and payment details</p>

              <div className="billing-plan-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--primary-light)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Current Plan</div>
                    <div style={{ fontSize: 24, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>Pro Business</div>
                  </div>
                  <span className="badge badge-primary">Active</span>
                </div>
                <div style={{ fontSize: 32, fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: 4 }}>
                  <span className="text-gradient">$49</span>
                  <span style={{ fontSize: 16, color: 'var(--text-muted)', fontWeight: 400 }}>/month</span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
                  Next billing date: January 10, 2025
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-secondary btn-sm">Change Plan</button>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }}>Cancel Plan</button>
                </div>
              </div>

              <div style={{ marginTop: 24 }}>
                <h4 style={{ marginBottom: 14 }}>Plan Includes</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {['Unlimited clients', 'Unlimited projects', 'Invoice generation', 'Team collaboration', 'Advanced analytics', 'Priority support'].map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--text-secondary)' }}>
                      <Check size={14} style={{ color: 'var(--success)' }} />
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .settings-layout {
          display: grid;
          grid-template-columns: 220px 1fr;
          gap: 20px;
          align-items: start;
        }

        .settings-sidebar {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 2px;
          position: sticky;
          top: calc(var(--header-height) + 20px);
        }

        .settings-nav-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: var(--radius-md);
          font-size: 14px;
          font-weight: 500;
          color: var(--text-secondary);
          border: none;
          background: none;
          cursor: pointer;
          text-align: left;
          font-family: var(--font-sans);
          transition: all var(--transition-fast);
        }

        .settings-nav-item:hover { background: var(--bg-hover); color: var(--text-primary); }
        .settings-nav-item.active { background: var(--primary-bg); color: var(--primary-light); border: 1px solid rgba(99,102,241,0.2); }

        /* Notification toggle */
        .notif-setting {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          border-radius: var(--radius-md);
          transition: background var(--transition-fast);
          border-bottom: 1px solid var(--border-subtle);
        }

        .notif-setting:last-child { border-bottom: none; }
        .notif-setting:hover { background: var(--bg-hover); }

        .toggle {
          width: 44px;
          height: 24px;
          background: var(--bg-hover);
          border: 2px solid var(--border);
          border-radius: 12px;
          cursor: pointer;
          position: relative;
          transition: all var(--transition-base);
        }

        .toggle::after {
          content: '';
          position: absolute;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: var(--text-muted);
          top: 2px;
          left: 2px;
          transition: all var(--transition-base);
        }

        .toggle.on {
          background: var(--primary);
          border-color: var(--primary);
        }

        .toggle.on::after {
          left: 22px;
          background: white;
        }

        /* Theme swatches */
        .theme-swatch {
          width: 44px;
          height: 44px;
          border-radius: var(--radius-md);
          background: var(--bg-elevated);
          border: 2px solid var(--border);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          transition: all var(--transition-fast);
          overflow: hidden;
          padding: 0;
        }

        .theme-swatch.selected { border-color: var(--swatch-color); }
        .theme-swatch:hover { transform: scale(1.1); }

        .swatch-color {
          width: 100%;
          height: 100%;
          border-radius: 6px;
          opacity: 0.8;
        }

        .swatch-check {
          position: absolute;
          color: white;
        }

        /* Mode buttons */
        .mode-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          border-radius: var(--radius-md);
          background: var(--bg-elevated);
          border: 2px solid var(--border);
          color: var(--text-secondary);
          font-size: 14px;
          font-weight: 500;
          transition: all var(--transition-fast);
          font-family: var(--font-sans);
        }

        .mode-btn.active {
          border-color: var(--primary);
          color: var(--text-primary);
          background: var(--primary-bg);
        }

        /* Security cards */
        .security-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px;
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          gap: 12px;
        }

        /* Billing */
        .billing-plan-card {
          padding: 24px;
          background: linear-gradient(135deg, rgba(99,102,241,0.1), rgba(6,182,212,0.05));
          border: 1px solid rgba(99,102,241,0.3);
          border-radius: var(--radius-xl);
        }

        @media (max-width: 768px) {
          .settings-layout { grid-template-columns: 1fr; }
          .settings-sidebar { position: static; display: grid; grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  )
}
