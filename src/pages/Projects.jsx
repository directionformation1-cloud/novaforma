import { useState } from 'react'
import { useApp } from '../context'
import {
  Plus, Search, Calendar, TrendingUp, DollarSign, Users,
  MoreHorizontal, Edit2, AlertCircle, CheckCircle, Clock, Zap
} from 'lucide-react'

const STATUS_MAP = {
  'planning': { label: 'Planning', cls: 'badge-primary', icon: Clock },
  'in-progress': { label: 'In Progress', cls: 'badge-warning', icon: Zap },
  'completed': { label: 'Completed', cls: 'badge-success', icon: CheckCircle },
  'on-hold': { label: 'On Hold', cls: 'badge-muted', icon: AlertCircle },
}

const PRIORITY_MAP = {
  'high': { cls: 'priority-high', label: 'High' },
  'medium': { cls: 'priority-medium', label: 'Medium' },
  'low': { cls: 'priority-low', label: 'Low' },
}

export default function Projects() {
  const { projects, clients, addProject, updateProject } = useApp()
  const [view, setView] = useState('grid')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [editProject, setEditProject] = useState(null)
  const [form, setForm] = useState({
    name: '', description: '', clientId: '', status: 'planning',
    priority: 'medium', budget: '', deadline: '', team: []
  })

  const filtered = projects.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.client.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || p.status === statusFilter
    return matchSearch && matchStatus
  })

  const openAdd = () => {
    setEditProject(null)
    setForm({ name: '', description: '', clientId: '', status: 'planning', priority: 'medium', budget: '', deadline: '', team: [] })
    setShowModal(true)
  }

  const openEdit = (p) => {
    setEditProject(p)
    setForm({ name: p.name, description: p.description, clientId: p.clientId, status: p.status, priority: p.priority, budget: p.budget, deadline: p.deadline, team: p.team })
    setShowModal(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const client = clients.find(c => c.id === parseInt(form.clientId))
    const data = { ...form, budget: parseFloat(form.budget) || 0, clientId: parseInt(form.clientId), client: client?.name || '' }
    if (editProject) {
      updateProject(editProject.id, data)
    } else {
      addProject(data)
    }
    setShowModal(false)
  }

  const totalBudget = projects.reduce((s, p) => s + p.budget, 0)
  const inProgress = projects.filter(p => p.status === 'in-progress').length
  const completed = projects.filter(p => p.status === 'completed').length

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Projects</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            {projects.length} total · {inProgress} active · {completed} completed
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="view-toggle">
            <button className={`view-btn ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')}>⊞</button>
            <button className={`view-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>≡</button>
          </div>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} />
            New Project
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="project-stats-row">
        <div className="project-mini-stat">
          <DollarSign size={16} style={{ color: 'var(--primary)' }} />
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              ${(totalBudget / 1000).toFixed(0)}k
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Budget</div>
          </div>
        </div>
        <div className="project-mini-stat">
          <TrendingUp size={16} style={{ color: 'var(--success)' }} />
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length)}%
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Avg Progress</div>
          </div>
        </div>
        <div className="project-mini-stat">
          <Zap size={16} style={{ color: 'var(--warning)' }} />
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {inProgress}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>In Progress</div>
          </div>
        </div>
        <div className="project-mini-stat">
          <CheckCircle size={16} style={{ color: 'var(--success)' }} />
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {completed}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Completed</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-row">
        <div className="search-bar" style={{ maxWidth: 300 }}>
          <Search size={16} className="search-icon" />
          <input className="search-input" placeholder="Search projects..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-tabs">
          {['all', 'planning', 'in-progress', 'completed', 'on-hold'].map(s => (
            <button key={s} className={`filter-tab ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
              {s === 'all' ? 'All' : STATUS_MAP[s]?.label || s}
            </button>
          ))}
        </div>
      </div>

      {/* Projects */}
      {view === 'grid' ? (
        <div className="projects-grid">
          {filtered.map(p => {
            const statusInfo = STATUS_MAP[p.status] || {}
            const priorityInfo = PRIORITY_MAP[p.priority] || {}
            const days = Math.ceil((new Date(p.deadline) - new Date()) / 86400000)
            const budgetUsed = Math.round((p.spent / p.budget) * 100)

            return (
              <div key={p.id} className="project-card card">
                <div className="project-card-header">
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span className={`badge ${statusInfo.cls}`}>{statusInfo.label}</span>
                      <span className={`priority-badge ${priorityInfo.cls}`}>{priorityInfo.label}</span>
                    </div>
                    <h4 style={{ marginBottom: 4 }}>{p.name}</h4>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>{p.client}</p>
                  </div>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(p)}>
                    <Edit2 size={14} />
                  </button>
                </div>

                <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 16 }}>{p.description}</p>

                {/* Progress */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Progress</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{p.progress}%</span>
                  </div>
                  <div className="progress">
                    <div className="progress-bar" style={{ width: `${p.progress}%` }} />
                  </div>
                </div>

                {/* Budget */}
                <div className="project-budget">
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>Budget Used</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: budgetUsed > 90 ? 'var(--danger)' : 'var(--text-primary)' }}>
                      ${(p.spent / 1000).toFixed(0)}k / ${(p.budget / 1000).toFixed(0)}k
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>Deadline</div>
                    <div style={{ fontSize: 13, color: days <= 14 ? 'var(--danger)' : 'var(--text-secondary)', fontWeight: 600 }}>
                      {days <= 0 ? 'Overdue' : `${days}d left`}
                    </div>
                  </div>
                </div>

                {/* Team */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12 }}>
                  <div style={{ display: 'flex' }}>
                    {p.team.slice(0, 3).map((m, i) => (
                      <div
                        key={i}
                        className="avatar avatar-sm"
                        style={{
                          background: ['#6366f1', '#06b6d4', '#10b981'][i],
                          color: '#fff',
                          marginLeft: i > 0 ? -8 : 0,
                          border: '2px solid var(--bg-card)',
                          zIndex: 3 - i,
                          position: 'relative',
                        }}
                      >
                        {m}
                      </div>
                    ))}
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.team.length} members</span>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Client</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Progress</th>
                <th>Budget</th>
                <th>Deadline</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => {
                const statusInfo = STATUS_MAP[p.status] || {}
                const days = Math.ceil((new Date(p.deadline) - new Date()) / 86400000)
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{p.description?.slice(0, 40)}...</div>
                    </td>
                    <td>{p.client}</td>
                    <td><span className={`badge ${statusInfo.cls}`}>{statusInfo.label}</span></td>
                    <td><span className={`priority-badge priority-${p.priority}`}>{p.priority}</span></td>
                    <td style={{ minWidth: 120 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress" style={{ flex: 1, height: 4 }}>
                          <div className="progress-bar" style={{ width: `${p.progress}%` }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{p.progress}%</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>${(p.budget / 1000).toFixed(0)}k</td>
                    <td style={{ color: days <= 14 ? 'var(--danger)' : 'var(--text-secondary)', fontWeight: 500, fontSize: 13 }}>
                      {days <= 0 ? 'Overdue' : `${days}d`}
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(p)}>
                        <Edit2 size={14} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editProject ? 'Edit Project' : 'New Project'}</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Project Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g. Website Redesign" required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Brief description..." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Client *</label>
                  <select className="form-input" value={form.clientId} onChange={e => setForm({...form, clientId: e.target.value})} required>
                    <option value="">Select client...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="planning">Planning</option>
                    <option value="in-progress">In Progress</option>
                    <option value="on-hold">On Hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Budget ($)</label>
                  <input className="form-input" type="number" value={form.budget} onChange={e => setForm({...form, budget: e.target.value})} placeholder="50000" />
                </div>
                <div className="form-group">
                  <label className="form-label">Deadline</label>
                  <input className="form-input" type="date" value={form.deadline} onChange={e => setForm({...form, deadline: e.target.value})} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editProject ? 'Save Changes' : 'Create Project'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .project-stats-row {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .project-mini-stat {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 20px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          flex: 1;
          min-width: 140px;
        }

        .projects-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 16px;
        }

        .project-card { cursor: default; }
        .project-card:hover { transform: translateY(-2px); }
        .project-card-header { display: flex; gap: 10px; }

        .project-budget {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding: 10px 12px;
          background: var(--bg-elevated);
          border-radius: var(--radius-md);
        }

        .priority-badge {
          padding: 2px 8px;
          border-radius: var(--radius-full);
          font-size: 11px;
          font-weight: 600;
        }

        .priority-high { background: var(--danger-bg); color: var(--danger); border: 1px solid rgba(239,68,68,0.2); }
        .priority-medium { background: var(--warning-bg); color: var(--warning); border: 1px solid rgba(245,158,11,0.2); }
        .priority-low { background: var(--success-bg); color: var(--success); border: 1px solid rgba(16,185,129,0.2); }

        .view-toggle {
          display: flex;
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 3px;
        }

        .view-btn {
          padding: 6px 12px;
          border-radius: var(--radius-sm);
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          font-size: 16px;
          transition: all var(--transition-fast);
        }

        .view-btn.active {
          background: var(--primary);
          color: #fff;
        }
      `}</style>
    </div>
  )
}
