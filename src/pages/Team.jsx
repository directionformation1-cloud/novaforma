import { useApp } from '../context'
import { Mail, Briefcase, CheckSquare, Building2, UserPlus } from 'lucide-react'

const DEPT_COLORS = {
  Engineering: '#6366f1',
  Management: '#06b6d4',
  Design: '#10b981',
  Sales: '#8b5cf6',
  Marketing: '#f59e0b',
}

export default function Team() {
  const { team } = useApp()

  const departments = [...new Set(team.map(m => m.department))]

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1>Team</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            {team.length} team members · {departments.length} departments
          </p>
        </div>
        <button className="btn btn-primary">
          <UserPlus size={16} />
          Invite Member
        </button>
      </div>

      {/* Dept breakdown */}
      <div className="dept-cards">
        {departments.map(dept => {
          const members = team.filter(m => m.department === dept)
          const color = DEPT_COLORS[dept] || '#6366f1'
          return (
            <div key={dept} className="dept-card card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, boxShadow: `0 0 8px ${color}` }} />
                <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{dept}</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', marginBottom: 4 }}>
                {members.length}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>members</div>
              <div style={{ display: 'flex', marginTop: 10 }}>
                {members.map((m, i) => (
                  <div
                    key={m.id}
                    className="avatar avatar-sm"
                    style={{
                      background: m.color,
                      color: '#fff',
                      marginLeft: i > 0 ? -6 : 0,
                      border: '2px solid var(--bg-card)',
                      zIndex: members.length - i,
                      position: 'relative',
                      fontSize: 10,
                    }}
                    title={m.name}
                  >
                    {m.avatar}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Team grid */}
      <div className="team-grid">
        {team.map(member => (
          <div key={member.id} className="member-card card">
            <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <div
                className="avatar avatar-xl"
                style={{ background: member.color, color: '#fff', fontSize: 22, boxShadow: `0 0 20px ${member.color}44` }}
              >
                {member.avatar}
              </div>
              <div className={`status-dot ${member.status}`} />
            </div>

            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <h4 style={{ marginBottom: 4 }}>{member.name}</h4>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>{member.role}</p>
              <span style={{
                fontSize: 11,
                padding: '3px 10px',
                borderRadius: 'var(--radius-full)',
                background: `${DEPT_COLORS[member.department]}20`,
                color: DEPT_COLORS[member.department] || 'var(--primary-light)',
                border: `1px solid ${DEPT_COLORS[member.department]}40`,
                fontWeight: 600,
              }}>
                {member.department}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div style={{ textAlign: 'center', padding: '10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{member.projects}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Projects</div>
              </div>
              <div style={{ textAlign: 'center', padding: '10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{member.tasks}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Tasks</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                <Mail size={13} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{member.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                <Building2 size={13} />
                <span>Joined {new Date(member.joined).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
              </div>
            </div>

            <button className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center', marginTop: 14 }}>
              <Mail size={13} /> Message
            </button>
          </div>
        ))}
      </div>

      <style>{`
        .dept-cards {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: 14px;
        }

        .dept-card {
          cursor: default;
        }

        .team-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 16px;
        }

        .member-card {
          cursor: default;
          position: relative;
          overflow: hidden;
        }

        .member-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 60px;
          background: var(--gradient-primary);
          opacity: 0.08;
        }

        .status-dot {
          position: absolute;
          bottom: 2px;
          right: calc(50% - 36px);
          width: 12px;
          height: 12px;
          border-radius: 50%;
          border: 2px solid var(--bg-card);
        }

        .status-dot.active { background: var(--success); }
        .status-dot.away { background: var(--warning); }
        .status-dot.offline { background: var(--text-muted); }
      `}</style>
    </div>
  )
}
