import { useApp } from '../context'
import {
  TrendingUp, TrendingDown, Users, Briefcase, FileText, CheckSquare,
  ArrowUpRight, DollarSign, Clock, AlertCircle, BarChart3, Activity
} from 'lucide-react'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const REVENUE_DATA = [38000, 42000, 35000, 58000, 62000, 55000, 71000, 84000, 78000, 92000, 87000, 103000]

function MiniBarChart({ data, color = '#6366f1' }) {
  const max = Math.max(...data)
  return (
    <div className="mini-chart">
      {data.map((v, i) => (
        <div
          key={i}
          className="mini-bar"
          style={{
            height: `${(v / max) * 100}%`,
            background: i === data.length - 1
              ? `linear-gradient(to top, ${color}, #8b5cf6)`
              : `rgba(99, 102, 241, 0.3)`,
          }}
          title={`$${v.toLocaleString()}`}
        />
      ))}
    </div>
  )
}

function RevenueChart() {
  const max = Math.max(...REVENUE_DATA)
  const points = REVENUE_DATA.map((v, i) => ({
    x: (i / (REVENUE_DATA.length - 1)) * 100,
    y: 100 - (v / max) * 85,
  }))
  const pathD = `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}`
  const areaD = `M ${points[0].x},100 L ${points.map(p => `${p.x},${p.y}`).join(' L ')} L ${points[points.length - 1].x},100 Z`

  return (
    <div className="revenue-chart-wrapper">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="revenue-svg">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#areaGrad)" />
        <path d={pathD} fill="none" stroke="url(#lineGrad)" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="1" fill={i === points.length - 1 ? '#06b6d4' : '#6366f1'} opacity={i === points.length - 1 ? 1 : 0} />
        ))}
      </svg>
      <div className="chart-labels">
        {MONTHS.filter((_, i) => i % 2 === 0).map((m, i) => (
          <span key={i}>{m}</span>
        ))}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { stats, clients, projects, invoices, tasks } = useApp()

  const statCards = [
    {
      label: 'Total Revenue',
      value: `$${(stats.totalRevenue / 1000).toFixed(0)}k`,
      sub: `+12.4% vs last month`,
      trend: 'up',
      icon: DollarSign,
      color: '#6366f1',
      bg: 'rgba(99, 102, 241, 0.1)',
    },
    {
      label: 'Active Clients',
      value: stats.activeClients,
      sub: `${stats.totalClients} total`,
      trend: 'up',
      icon: Users,
      color: '#06b6d4',
      bg: 'rgba(6, 182, 212, 0.1)',
    },
    {
      label: 'Active Projects',
      value: stats.activeProjects,
      sub: `${stats.completedProjects} completed`,
      trend: 'up',
      icon: Briefcase,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.1)',
    },
    {
      label: 'Pending Revenue',
      value: `$${(stats.pendingRevenue / 1000).toFixed(0)}k`,
      sub: 'Awaiting payment',
      trend: 'neutral',
      icon: Clock,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.1)',
    },
  ]

  const recentActivity = [
    { text: 'Invoice INV-005 sent to Nexus Corp', time: '2h ago', type: 'invoice' },
    { text: 'QuantumBit AI Engine reached 85%', time: '5h ago', type: 'project' },
    { text: 'New client TerraGreen onboarded', time: '1d ago', type: 'client' },
    { text: 'Task "CMS migration" updated', time: '2d ago', type: 'task' },
    { text: 'INV-004 payment received ($36.1k)', time: '3d ago', type: 'payment' },
  ]

  const activityColors = {
    invoice: '#6366f1',
    project: '#10b981',
    client: '#06b6d4',
    task: '#f59e0b',
    payment: '#10b981',
  }

  const upcomingDeadlines = projects
    .filter(p => p.status !== 'completed')
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 4)

  const overdueInvoices = invoices.filter(i => i.status === 'overdue')

  return (
    <div className="dashboard">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            Welcome back! Here's what's happening with your business.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary btn-sm">
            <BarChart3 size={15} />
            Export Report
          </button>
          <button className="btn btn-primary btn-sm">
            <Activity size={15} />
            View Analytics
          </button>
        </div>
      </div>

      {/* Alert bar */}
      {overdueInvoices.length > 0 && (
        <div className="alert-bar">
          <AlertCircle size={16} />
          <span>
            {overdueInvoices.length} invoice{overdueInvoices.length > 1 ? 's' : ''} overdue —{' '}
            <strong>Total: ${overdueInvoices.reduce((s, i) => s + i.amount, 0).toLocaleString()}</strong>
          </span>
          <button className="btn btn-sm" style={{ marginLeft: 'auto', background: 'rgba(239,68,68,0.15)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)' }}>
            View Invoices
          </button>
        </div>
      )}

      {/* Stat cards */}
      <div className="stats-grid">
        {statCards.map((s, i) => {
          const Icon = s.icon
          return (
            <div className="stat-card animate-fade-in" key={i} style={{ animationDelay: `${i * 0.08}s`, opacity: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div className="stat-icon" style={{ background: s.bg }}>
                  <Icon size={20} style={{ color: s.color }} />
                </div>
                <span className={`stat-trend ${s.trend === 'up' ? 'up' : ''}`}>
                  {s.trend === 'up' && <TrendingUp size={13} />}
                  {s.trend === 'down' && <TrendingDown size={13} />}
                </span>
              </div>
              <div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
              <div style={{ fontSize: 12, color: s.trend === 'up' ? 'var(--success)' : 'var(--text-muted)' }}>
                {s.sub}
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts row */}
      <div className="charts-grid">
        {/* Revenue chart */}
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3>Revenue Overview</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>Monthly revenue for 2024</p>
            </div>
            <div className="chart-total">
              <span className="text-gradient" style={{ fontSize: '1.6rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                $103k
              </span>
              <span style={{ fontSize: 12, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 3 }}>
                <TrendingUp size={12} /> +18.4%
              </span>
            </div>
          </div>
          <RevenueChart />
        </div>

        {/* Project progress */}
        <div className="card">
          <div className="card-header">
            <h3>Project Progress</h3>
            <a href="#" style={{ fontSize: 13, color: 'var(--primary-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
              All projects <ArrowUpRight size={13} />
            </a>
          </div>
          <div className="project-list">
            {projects.filter(p => p.status !== 'completed').slice(0, 4).map(p => (
              <div key={p.id} className="project-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.client}</div>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{p.progress}%</span>
                </div>
                <div className="progress">
                  <div
                    className="progress-bar"
                    style={{
                      width: `${p.progress}%`,
                      background: p.progress >= 80 ? 'linear-gradient(to right, #10b981, #06b6d4)'
                        : p.progress >= 50 ? 'var(--gradient-primary)'
                        : 'linear-gradient(to right, #f59e0b, #ef4444)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="bottom-grid">
        {/* Recent clients */}
        <div className="card">
          <div className="card-header">
            <h3>Top Clients</h3>
            <a href="#" style={{ fontSize: 13, color: 'var(--primary-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
              All clients <ArrowUpRight size={13} />
            </a>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {clients.filter(c => c.revenue > 0).sort((a, b) => b.revenue - a.revenue).slice(0, 5).map(c => (
              <div key={c.id} className="client-row">
                <div className="avatar avatar-sm" style={{ background: c.color, color: '#fff' }}>{c.avatar}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.industry}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>${(c.revenue / 1000).toFixed(0)}k</div>
                  <span className={`badge ${c.status === 'active' ? 'badge-success' : 'badge-muted'}`} style={{ fontSize: 10 }}>
                    {c.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming deadlines */}
        <div className="card">
          <div className="card-header">
            <h3>Upcoming Deadlines</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {upcomingDeadlines.map(p => {
              const days = Math.ceil((new Date(p.deadline) - new Date()) / 86400000)
              const urgent = days <= 14
              return (
                <div key={p.id} className="deadline-item">
                  <div className={`deadline-dot ${urgent ? 'urgent' : ''}`} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.client}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: urgent ? 'var(--danger)' : 'var(--text-muted)', fontWeight: 600 }}>
                      {days <= 0 ? 'Overdue' : `${days}d left`}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {new Date(p.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Activity feed */}
        <div className="card">
          <div className="card-header">
            <h3>Recent Activity</h3>
          </div>
          <div className="activity-feed">
            {recentActivity.map((a, i) => (
              <div key={i} className="activity-item">
                <div className="activity-dot" style={{ background: activityColors[a.type] }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{a.text}</p>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .dashboard { display: flex; flex-direction: column; gap: 24px; }

        .page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }

        .alert-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          background: var(--danger-bg);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: var(--radius-md);
          color: var(--danger);
          font-size: 14px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }

        .charts-grid {
          display: grid;
          grid-template-columns: 1.6fr 1fr;
          gap: 16px;
        }

        .bottom-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 16px;
        }

        .card-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 20px;
          gap: 12px;
        }

        .chart-card {}

        .chart-total {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 4px;
        }

        /* Revenue chart */
        .revenue-chart-wrapper {
          height: 160px;
          display: flex;
          flex-direction: column;
        }

        .revenue-svg {
          flex: 1;
          width: 100%;
        }

        .chart-labels {
          display: flex;
          justify-content: space-between;
          margin-top: 8px;
        }

        .chart-labels span {
          font-size: 11px;
          color: var(--text-muted);
        }

        /* Mini bar chart */
        .mini-chart {
          display: flex;
          align-items: flex-end;
          gap: 3px;
          height: 40px;
        }

        .mini-bar {
          flex: 1;
          border-radius: 2px;
          transition: height var(--transition-slow);
        }

        /* Project list */
        .project-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .project-item {}

        /* Clients */
        .client-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px;
          border-radius: var(--radius-md);
          transition: background var(--transition-fast);
          cursor: pointer;
        }
        .client-row:hover { background: var(--bg-hover); }

        /* Deadlines */
        .deadline-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px;
          border-radius: var(--radius-md);
          transition: background var(--transition-fast);
        }
        .deadline-item:hover { background: var(--bg-hover); }

        .deadline-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: var(--primary);
          flex-shrink: 0;
        }
        .deadline-dot.urgent { background: var(--danger); box-shadow: 0 0 6px var(--danger); }

        /* Activity feed */
        .activity-feed { display: flex; flex-direction: column; }

        .activity-item {
          display: flex;
          gap: 12px;
          padding: 10px 0;
          border-bottom: 1px solid var(--border-subtle);
        }
        .activity-item:last-child { border-bottom: none; }

        .activity-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-top: 5px;
          flex-shrink: 0;
        }

        @media (max-width: 1200px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .bottom-grid { grid-template-columns: 1fr 1fr; }
        }

        @media (max-width: 900px) {
          .charts-grid { grid-template-columns: 1fr; }
          .bottom-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 600px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  )
}
