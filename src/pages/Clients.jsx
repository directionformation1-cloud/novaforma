import { useState } from 'react'
import { useApp } from '../context'
import {
  Plus, Search, Filter, MoreHorizontal, Mail, Phone,
  Briefcase, TrendingUp, Edit2, Trash2, Eye, Building2
} from 'lucide-react'

const STATUS_OPTIONS = ['all', 'active', 'prospect', 'inactive']

export default function Clients() {
  const { clients, addClient, updateClient, deleteClient } = useApp()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [editClient, setEditClient] = useState(null)
  const [openMenu, setOpenMenu] = useState(null)
  const [form, setForm] = useState({ name: '', contact: '', email: '', phone: '', industry: '', status: 'prospect' })
  const [viewClient, setViewClient] = useState(null)

  const filtered = clients.filter(c => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.contact.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || c.status === statusFilter
    return matchSearch && matchStatus
  })

  const openAdd = () => {
    setEditClient(null)
    setForm({ name: '', contact: '', email: '', phone: '', industry: '', status: 'prospect' })
    setShowModal(true)
  }

  const openEdit = (c) => {
    setEditClient(c)
    setForm({ name: c.name, contact: c.contact, email: c.email, phone: c.phone, industry: c.industry, status: c.status })
    setShowModal(true)
    setOpenMenu(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (editClient) {
      updateClient(editClient.id, form)
    } else {
      addClient(form)
    }
    setShowModal(false)
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this client?')) {
      deleteClient(id)
      setOpenMenu(null)
    }
  }

  const statusColors = { active: 'badge-success', prospect: 'badge-primary', inactive: 'badge-muted' }

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Clients</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            {clients.length} total clients · {clients.filter(c => c.status === 'active').length} active
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} />
          Add Client
        </button>
      </div>

      {/* Filters */}
      <div className="filters-row">
        <div className="search-bar" style={{ maxWidth: 320 }}>
          <Search size={16} className="search-icon" />
          <input
            className="search-input"
            placeholder="Search clients..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-tabs">
          {STATUS_OPTIONS.map(s => (
            <button
              key={s}
              className={`filter-tab ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Clients grid */}
      <div className="clients-grid">
        {filtered.map(c => (
          <div key={c.id} className="client-card card">
            <div className="client-card-header">
              <div className="avatar avatar-lg" style={{ background: c.color, color: '#fff' }}>
                {c.avatar}
              </div>
              <div className="dropdown">
                <button
                  className="btn btn-ghost btn-icon btn-sm"
                  onClick={() => setOpenMenu(openMenu === c.id ? null : c.id)}
                >
                  <MoreHorizontal size={16} />
                </button>
                {openMenu === c.id && (
                  <div className="dropdown-menu" onClick={e => e.stopPropagation()}>
                    <button className="dropdown-item" onClick={() => setViewClient(c)}>
                      <Eye size={14} /> View details
                    </button>
                    <button className="dropdown-item" onClick={() => openEdit(c)}>
                      <Edit2 size={14} /> Edit
                    </button>
                    <button className="dropdown-item danger" onClick={() => handleDelete(c.id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <h4 style={{ marginBottom: 2 }}>{c.name}</h4>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Building2 size={12} /> {c.industry}
              </div>
            </div>

            <span className={`badge ${statusColors[c.status]}`} style={{ alignSelf: 'flex-start', marginTop: 8 }}>
              {c.status}
            </span>

            <div className="client-info">
              <div className="client-info-item">
                <Mail size={13} />
                <span>{c.contact}</span>
              </div>
              <div className="client-info-item">
                <Mail size={13} />
                <span>{c.email}</span>
              </div>
              <div className="client-info-item">
                <Phone size={13} />
                <span>{c.phone}</span>
              </div>
            </div>

            <div className="client-stats">
              <div className="client-stat-item">
                <Briefcase size={14} />
                <span>{c.projects} projects</span>
              </div>
              <div className="client-stat-divider" />
              <div className="client-stat-item">
                <TrendingUp size={14} />
                <span>${(c.revenue / 1000).toFixed(0)}k revenue</span>
              </div>
            </div>

            <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
              Client since {new Date(c.since).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
            <Building2 size={48} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
            <h3>No clients found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        )}
      </div>

      {/* Client modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editClient ? 'Edit Client' : 'Add New Client'}</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Company Name *</label>
                  <input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Acme Corp" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Person *</label>
                  <input className="form-input" value={form.contact} onChange={e => setForm({...form, contact: e.target.value})} placeholder="John Doe" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="john@acme.com" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+1 555-0100" />
                </div>
                <div className="form-group">
                  <label className="form-label">Industry</label>
                  <input className="form-input" value={form.industry} onChange={e => setForm({...form, industry: e.target.value})} placeholder="Technology" />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="prospect">Prospect</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editClient ? 'Save Changes' : 'Add Client'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View client modal */}
      {viewClient && (
        <div className="modal-overlay" onClick={() => setViewClient(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="avatar avatar-xl" style={{ background: viewClient.color, color: '#fff' }}>{viewClient.avatar}</div>
                <div>
                  <h3 className="modal-title">{viewClient.name}</h3>
                  <span className={`badge ${statusColors[viewClient.status]}`}>{viewClient.status}</span>
                </div>
              </div>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setViewClient(null)}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {[
                { label: 'Contact', value: viewClient.contact },
                { label: 'Email', value: viewClient.email },
                { label: 'Phone', value: viewClient.phone },
                { label: 'Industry', value: viewClient.industry },
                { label: 'Projects', value: viewClient.projects },
                { label: 'Total Revenue', value: `$${viewClient.revenue.toLocaleString()}` },
                { label: 'Client Since', value: new Date(viewClient.since).toLocaleDateString() },
              ].map(item => (
                <div key={item.label}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{item.label}</div>
                  <div style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 500 }}>{item.value}</div>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewClient(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { openEdit(viewClient); setViewClient(null) }}>Edit Client</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .page-wrapper { display: flex; flex-direction: column; gap: 20px; }

        .filters-row {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .filter-tabs {
          display: flex;
          gap: 4px;
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 4px;
        }

        .filter-tab {
          padding: 6px 14px;
          border-radius: var(--radius-sm);
          font-size: 13px;
          font-weight: 500;
          border: none;
          background: none;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all var(--transition-fast);
          font-family: var(--font-sans);
        }

        .filter-tab:hover { color: var(--text-primary); }
        .filter-tab.active {
          background: var(--primary);
          color: #fff;
          box-shadow: var(--shadow-sm);
        }

        .clients-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
        }

        .client-card {
          display: flex;
          flex-direction: column;
          transition: all var(--transition-base);
          cursor: pointer;
        }

        .client-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--shadow-lg);
          border-color: var(--border-strong);
        }

        .client-card-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
        }

        .client-info {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-top: 14px;
          padding-top: 14px;
          border-top: 1px solid var(--border-subtle);
        }

        .client-info-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: var(--text-muted);
        }

        .client-stats {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 12px;
          padding: 10px 12px;
          background: var(--bg-elevated);
          border-radius: var(--radius-md);
        }

        .client-stat-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: var(--text-secondary);
          font-weight: 500;
        }

        .client-stat-divider {
          width: 1px;
          height: 16px;
          background: var(--border);
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 60px 24px;
          color: var(--text-muted);
        }

        .empty-state h3 { margin-bottom: 8px; color: var(--text-secondary); }
        .empty-state p { font-size: 14px; }
      `}</style>
    </div>
  )
}
