import { useState } from 'react'
import { useApp } from '../context'
import {
  Plus, Search, Download, Send, CheckCircle, Clock,
  AlertTriangle, DollarSign, FileText, Eye, MoreHorizontal
} from 'lucide-react'

const STATUS_MAP = {
  paid: { label: 'Paid', cls: 'badge-success', icon: CheckCircle },
  pending: { label: 'Pending', cls: 'badge-warning', icon: Clock },
  overdue: { label: 'Overdue', cls: 'badge-danger', icon: AlertTriangle },
}

export default function Invoices() {
  const { invoices, clients, addInvoice } = useApp()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [viewInvoice, setViewInvoice] = useState(null)
  const [form, setForm] = useState({ clientId: '', amount: '', status: 'pending', due: '', items: [{ desc: '', qty: 1, price: '' }] })

  const filtered = invoices.filter(inv => {
    const matchSearch = !search || inv.client.toLowerCase().includes(search.toLowerCase()) || inv.id.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0)
  const pendingTotal = invoices.filter(i => i.status === 'pending').reduce((s, i) => s + i.amount, 0)
  const overdueTotal = invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.amount, 0)

  const addItem = () => setForm({ ...form, items: [...form.items, { desc: '', qty: 1, price: '' }] })
  const updateItem = (i, field, val) => {
    const items = [...form.items]
    items[i] = { ...items[i], [field]: val }
    setForm({ ...form, items })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const client = clients.find(c => c.id === parseInt(form.clientId))
    const amount = form.items.reduce((s, item) => s + (parseFloat(item.price) || 0) * (parseInt(item.qty) || 1), 0)
    addInvoice({
      clientId: parseInt(form.clientId),
      client: client?.name || '',
      amount,
      status: form.status,
      due: form.due,
      items: form.items.map(item => ({ ...item, price: parseFloat(item.price) || 0, qty: parseInt(item.qty) || 1 })),
    })
    setShowModal(false)
    setForm({ clientId: '', amount: '', status: 'pending', due: '', items: [{ desc: '', qty: 1, price: '' }] })
  }

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1>Invoices</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            {invoices.length} invoices · ${totalRevenue.toLocaleString()} collected
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          New Invoice
        </button>
      </div>

      {/* Summary cards */}
      <div className="invoice-summary">
        <div className="invoice-summary-card success">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Total Collected</div>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                ${(totalRevenue / 1000).toFixed(1)}k
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={20} style={{ color: 'var(--success)' }} />
            </div>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            {invoices.filter(i => i.status === 'paid').length} paid invoices
          </div>
        </div>

        <div className="invoice-summary-card warning">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Pending</div>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                ${(pendingTotal / 1000).toFixed(1)}k
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--warning-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={20} style={{ color: 'var(--warning)' }} />
            </div>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            {invoices.filter(i => i.status === 'pending').length} awaiting payment
          </div>
        </div>

        <div className="invoice-summary-card danger">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Overdue</div>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                ${(overdueTotal / 1000).toFixed(1)}k
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--danger-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={20} style={{ color: 'var(--danger)' }} />
            </div>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            {invoices.filter(i => i.status === 'overdue').length} need attention
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-row">
        <div className="search-bar" style={{ maxWidth: 300 }}>
          <Search size={16} className="search-icon" />
          <input className="search-input" placeholder="Search by client or ID..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-tabs">
          {['all', 'paid', 'pending', 'overdue'].map(s => (
            <button key={s} className={`filter-tab ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Invoice ID</th>
              <th>Client</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(inv => {
              const statusInfo = STATUS_MAP[inv.status] || {}
              const StatusIcon = statusInfo.icon
              const isOverdue = inv.status === 'overdue'
              return (
                <tr key={inv.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', background: 'var(--primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <FileText size={14} style={{ color: 'var(--primary-light)' }} />
                      </div>
                      <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>{inv.id}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{inv.client}</td>
                  <td>
                    <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', fontSize: 15 }}>
                      ${inv.amount.toLocaleString()}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${statusInfo.cls}`}>
                      {StatusIcon && <StatusIcon size={11} />}
                      {statusInfo.label}
                    </span>
                  </td>
                  <td>{new Date(inv.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                  <td style={{ color: isOverdue ? 'var(--danger)' : 'var(--text-secondary)' }}>
                    {new Date(inv.due).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-ghost btn-icon btn-sm" title="View" onClick={() => setViewInvoice(inv)}>
                        <Eye size={14} />
                      </button>
                      <button className="btn btn-ghost btn-icon btn-sm" title="Download">
                        <Download size={14} />
                      </button>
                      {inv.status === 'pending' && (
                        <button className="btn btn-ghost btn-icon btn-sm" title="Send reminder" style={{ color: 'var(--primary)' }}>
                          <Send size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* New Invoice Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 580, maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Invoice</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="date" value={form.due} onChange={e => setForm({...form, due: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: 10 }}>Line Items</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {form.items.map((item, i) => (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 8 }}>
                      <input className="form-input" placeholder="Description" value={item.desc} onChange={e => updateItem(i, 'desc', e.target.value)} />
                      <input className="form-input" type="number" placeholder="Qty" value={item.qty} onChange={e => updateItem(i, 'qty', e.target.value)} />
                      <input className="form-input" type="number" placeholder="Price ($)" value={item.price} onChange={e => updateItem(i, 'price', e.target.value)} />
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={addItem}>
                  <Plus size={14} /> Add Line Item
                </button>
              </div>

              <div style={{ padding: 14, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Total</span>
                <span style={{ fontWeight: 800, fontSize: 18, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                  ${form.items.reduce((s, item) => s + (parseFloat(item.price) || 0) * (parseInt(item.qty) || 1), 0).toLocaleString()}
                </span>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Invoice Modal */}
      {viewInvoice && (
        <div className="modal-overlay" onClick={() => setViewInvoice(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title" style={{ fontFamily: 'var(--font-mono)' }}>{viewInvoice.id}</h3>
                <span className={`badge ${STATUS_MAP[viewInvoice.status]?.cls}`}>{STATUS_MAP[viewInvoice.status]?.label}</span>
              </div>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setViewInvoice(null)}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
              {[
                { label: 'Client', value: viewInvoice.client },
                { label: 'Amount', value: `$${viewInvoice.amount.toLocaleString()}` },
                { label: 'Issue Date', value: new Date(viewInvoice.date).toLocaleDateString() },
                { label: 'Due Date', value: new Date(viewInvoice.due).toLocaleDateString() },
              ].map(item => (
                <div key={item.label}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{item.label}</div>
                  <div style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 600 }}>{item.value}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Items</div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {viewInvoice.items?.map((item, i) => (
                    <tr key={i}>
                      <td>{item.desc}</td>
                      <td>{item.qty}</td>
                      <td>${(item.price || item.qty ? item.price : item.total)?.toLocaleString()}</td>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>${(item.qty * item.price).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewInvoice(null)}>Close</button>
              <button className="btn btn-primary">
                <Download size={15} /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .invoice-summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .invoice-summary-card {
          padding: 20px 24px;
          border-radius: var(--radius-lg);
          border: 1px solid;
        }

        .invoice-summary-card.success {
          background: rgba(16, 185, 129, 0.05);
          border-color: rgba(16, 185, 129, 0.2);
        }

        .invoice-summary-card.warning {
          background: rgba(245, 158, 11, 0.05);
          border-color: rgba(245, 158, 11, 0.2);
        }

        .invoice-summary-card.danger {
          background: rgba(239, 68, 68, 0.05);
          border-color: rgba(239, 68, 68, 0.2);
        }

        @media (max-width: 768px) {
          .invoice-summary { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  )
}
