import { Users, Mail, Calendar, CheckCircle2, Shield } from 'lucide-react';

export default function TeamDirectory({ users = [], tasks = [] }) {
  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Workspace Team Members</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
              All signed-up users are available for task assignment and real-time collaboration.
            </p>
          </div>
          <span className="column-count" style={{ fontSize: '13px', padding: '4px 12px' }}>
            {users.length} Active Member{users.length === 1 ? '' : 's'}
          </span>
        </div>

        {users.length === 0 ? (
          <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No registered users found.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
            {users.map((u) => {
              const assignedTasks = tasks.filter((t) => t.assigneeId === u.id);
              const completedTasks = assignedTasks.filter((t) => t.status === 'DONE');

              return (
                <div
                  key={u.id}
                  className="glass-card"
                  style={{
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      className="avatar-bubble lg"
                      style={{ backgroundColor: u.avatarColor || '#38bdf8' }}
                    >
                      {getInitials(u.name)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-main)' }}>
                        {u.name}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Shield size={12} color="var(--accent-primary)" />
                        {u.role || 'Team Member'}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      fontSize: '12px',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Mail size={13} color="var(--text-faint)" />
                      <span>{u.email}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CheckCircle2 size={13} color="#34d399" />
                      <span>
                        {assignedTasks.length} tasks assigned ({completedTasks.length} completed)
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
