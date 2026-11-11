import { useState } from 'react'
import { useApp } from '../context'
import { Plus, Search, Trash2, CheckSquare, Square, Clock, Zap, AlertCircle, Tag } from 'lucide-react'

const PRIORITY_COLORS = {
  high: { bg: 'var(--danger-bg)', text: 'var(--danger)', border: 'rgba(239,68,68,0.3)' },
  medium: { bg: 'var(--warning-bg)', text: 'var(--warning)', border: 'rgba(245,158,11,0.3)' },
  low: { bg: 'var(--success-bg)', text: 'var(--success)', border: 'rgba(16,185,129,0.3)' },
}

const STATUS_COLUMNS = [
  { id: 'todo', label: 'To Do', icon: Square, color: '#6366f1' },
  { id: 'in-progress', label: 'In Progress', icon: Zap, color: '#f59e0b' },
  { id: 'done', label: 'Done', icon: CheckSquare, color: '#10b981' },
]

export default function Tasks() {
  const { tasks, projects, addTask, updateTask, deleteTask } = useApp()
  const [view, setView] = useState('kanban')
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: '', projectId: '', assignee: 'AJ', priority: 'medium', status: 'todo', due: '', tags: '' })

  const filtered = tasks.filter(t => {
    const matchSearch = !search || t.title.toLowerCase().includes(search.toLowerCase()) || t.project.toLowerCase().includes(search.toLowerCase())
    const matchPriority = priorityFilter === 'all' || t.priority === priorityFilter
    return matchSearch && matchPriority
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    const project = projects.find(p => p.id === parseInt(form.projectId))
    addTask({
      ...form,
      projectId: parseInt(form.projectId),
      project: project?.name || '',
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    })
    setShowModal(false)
    setForm({ title: '', projectId: '', assignee: 'AJ', priority: 'medium', status: 'todo', due: '', tags: '' })
  }

  const toggleDone = (task) => {
    updateTask(task.id, { status: task.status === 'done' ? 'todo' : 'done' })
  }

  const moveTask = (taskId, newStatus) => {
    updateTask(taskId, { status: newStatus })
  }

  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('taskId', taskId)
  }

  const handleDrop = (e, columnId) => {
    e.preventDefault()
    const taskId = parseInt(e.dataTransfer.getData('taskId'))
    moveTask(taskId, columnId)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const todoCount = tasks.filter(t => t.status === 'todo').length
  const inProgressCount = tasks.filter(t => t.status === 'in-progress').length
  const doneCount = tasks.filter(t => t.status === 'done').length

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1>Tasks</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            {todoCount} to do · {inProgressCount} in progress · {doneCount} done
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="view-toggle">
            <button className={`view-btn ${view === 'kanban' ? 'active' : ''}`} onClick={() => setView('kanban')} title="Kanban">⬛</button>
            <button className={`view-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')} title="List">≡</button>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> New Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-row">
        <div className="search-bar" style={{ maxWidth: 300 }}>
          <Search size={16} className="search-icon" />
          <input className="search-input" placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-tabs">
          {['all', 'high', 'medium', 'low'].map(p => (
            <button key={p} className={`filter-tab ${priorityFilter === p ? 'active' : ''}`} onClick={() => setPriorityFilter(p)}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban View */}
      {view === 'kanban' ? (
        <div className="kanban-board">
          {STATUS_COLUMNS.map(col => {
            const colTasks = filtered.filter(t => t.status === col.id)
            const ColIcon = col.icon
            return (
              <div
                key={col.id}
                className="kanban-column"
                onDrop={e => handleDrop(e, col.id)}
                onDragOver={handleDragOver}
              >
                <div className="kanban-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ColIcon size={16} style={{ color: col.color }} />
                    <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{col.label}</span>
                  </div>
                  <span className="kanban-count">{colTasks.length}</span>
                </div>

                <div className="kanban-cards">
                  {colTasks.map(task => {
                    const pColor = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.medium
                    const days = task.due ? Math.ceil((new Date(task.due) - new Date()) / 86400000) : null
                    return (
                      <div
                        key={task.id}
                        className="task-card"
                        draggable
                        onDragStart={e => handleDragStart(e, task.id)}
                      >
                        <div className="task-card-header">
                          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-full)', background: pColor.bg, color: pColor.text, border: `1px solid ${pColor.border}` }}>
                            {task.priority}
                          </span>
                          <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={() => deleteTask(task.id)}>
                            <Trash2 size={13} style={{ color: 'var(--text-muted)' }} />
                          </button>
                        </div>

                        <p style={{ fontSize: 14, fontWeight: 600, color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: task.status === 'done' ? 'line-through' : 'none', lineHeight: 1.4, margin: '10px 0 8px' }}>
                          {task.title}
                        </p>

                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>{task.project}</div>

                        {task.tags?.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 10 }}>
                            {task.tags.map((tag, i) => (
                              <span key={i} style={{ fontSize: 10, padding: '1px 7px', background: 'var(--primary-bg)', color: 'var(--primary-light)', borderRadius: 'var(--radius-full)', border: '1px solid rgba(99,102,241,0.2)' }}>
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="task-card-footer">
                          <div className="avatar avatar-sm" style={{ background: '#6366f1', color: '#fff', fontSize: 10 }}>
                            {task.assignee}
                          </div>
                          {days !== null && (
                            <span style={{ fontSize: 11, color: days < 0 ? 'var(--danger)' : days <= 7 ? 'var(--warning)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                              <Clock size={11} />
                              {days < 0 ? 'Overdue' : `${days}d`}
                            </span>
                          )}
                        </div>

                        {/* Quick status buttons */}
                        <div className="task-move-btns">
                          {STATUS_COLUMNS.filter(c => c.id !== col.id).map(c => (
                            <button key={c.id} className="move-btn" onClick={() => moveTask(task.id, c.id)} style={{ color: c.color }}>
                              → {c.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}

                  {colTasks.length === 0 && (
                    <div className="kanban-empty">
                      <span>No tasks here</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* List View */
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th></th>
                <th>Task</th>
                <th>Project</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Due</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(task => {
                const pColor = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.medium
                const days = task.due ? Math.ceil((new Date(task.due) - new Date()) / 86400000) : null
                const done = task.status === 'done'
                return (
                  <tr key={task.id} style={{ opacity: done ? 0.6 : 1 }}>
                    <td style={{ width: 40 }}>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => toggleDone(task)}>
                        {done ? <CheckSquare size={16} style={{ color: 'var(--success)' }} /> : <Square size={16} style={{ color: 'var(--text-muted)' }} />}
                      </button>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', textDecoration: done ? 'line-through' : 'none' }}>{task.title}</div>
                      <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                        {task.tags?.slice(0, 2).map((tag, i) => (
                          <span key={i} style={{ fontSize: 10, padding: '1px 6px', background: 'var(--primary-bg)', color: 'var(--primary-light)', borderRadius: 'var(--radius-full)' }}>#{tag}</span>
                        ))}
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>{task.project}</td>
                    <td>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-full)', background: pColor.bg, color: pColor.text, border: `1px solid ${pColor.border}` }}>
                        {task.priority}
                      </span>
                    </td>
                    <td>
                      <select
                        value={task.status}
                        onChange={e => updateTask(task.id, { status: e.target.value })}
                        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '4px 8px', color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                      >
                        <option value="todo">To Do</option>
                        <option value="in-progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>
                    </td>
                    <td>
                      <div className="avatar avatar-sm" style={{ background: '#6366f1', color: '#fff', fontSize: 10 }}>{task.assignee}</div>
                    </td>
                    <td style={{ color: days !== null && days < 0 ? 'var(--danger)' : 'var(--text-muted)', fontSize: 13 }}>
                      {days !== null ? (days < 0 ? 'Overdue' : `${days}d`) : '—'}
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => deleteTask(task.id)}>
                        <Trash2 size={14} style={{ color: 'var(--text-muted)' }} />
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
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Task</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Task Title *</label>
                <input className="form-input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="What needs to be done?" required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select className="form-input" value={form.projectId} onChange={e => setForm({...form, projectId: e.target.value})}>
                    <option value="">No project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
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
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="date" value={form.due} onChange={e => setForm({...form, due: e.target.value})} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Tags (comma separated)</label>
                  <input className="form-input" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} placeholder="design, frontend, review" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .kanban-board {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          align-items: start;
        }

        .kanban-column {
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 16px;
          min-height: 400px;
        }

        .kanban-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--border);
        }

        .kanban-count {
          width: 24px;
          height: 24px;
          border-radius: var(--radius-full);
          background: var(--bg-hover);
          font-size: 12px;
          font-weight: 700;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .kanban-cards {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .kanban-empty {
          text-align: center;
          padding: 24px;
          color: var(--text-muted);
          font-size: 13px;
          border: 2px dashed var(--border);
          border-radius: var(--radius-md);
          margin-top: 8px;
        }

        .task-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 14px;
          cursor: grab;
          transition: all var(--transition-fast);
          position: relative;
        }

        .task-card:hover {
          border-color: var(--border-strong);
          box-shadow: var(--shadow-md);
          transform: translateY(-1px);
        }

        .task-card:active { cursor: grabbing; }

        .task-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .task-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .task-move-btns {
          display: none;
          gap: 6px;
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px solid var(--border-subtle);
        }

        .task-card:hover .task-move-btns {
          display: flex;
        }

        .move-btn {
          font-size: 11px;
          padding: 3px 8px;
          background: var(--bg-hover);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all var(--transition-fast);
        }

        .move-btn:hover {
          background: var(--bg-active);
          border-color: var(--border-strong);
        }

        @media (max-width: 900px) {
          .kanban-board { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  )
}
