import { LayoutDashboard, KanbanSquare, ListFilter, Users, LogOut, CheckCircle2 } from 'lucide-react';
import { api } from '../utils/api';

export default function Sidebar({ user, activeView, setActiveView, onLogout, taskCount = 0, teamCount = 0 }) {
  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  };

  return (
    <aside className="sidebar">
      <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-logo-icon">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div className="sidebar-brand-text">
            <span className="sidebar-brand-name">TaskFlow</span>
            <span className="sidebar-brand-tag">Workspace Pro</span>
          </div>
        </div>

        {/* Nav Menu */}
        <nav className="sidebar-nav">
          <span className="sidebar-nav-label">Views</span>

          <button
            onClick={() => setActiveView('board')}
            className={`sidebar-link ${activeView === 'board' ? 'active' : ''}`}
          >
            <div className="sidebar-link-inner">
              <KanbanSquare size={18} />
              <span>Kanban Board</span>
            </div>
            <span className="sidebar-link-badge">{taskCount}</span>
          </button>

          <button
            onClick={() => setActiveView('list')}
            className={`sidebar-link ${activeView === 'list' ? 'active' : ''}`}
          >
            <div className="sidebar-link-inner">
              <ListFilter size={18} />
              <span>List Table</span>
            </div>
            <span className="sidebar-link-badge">{taskCount}</span>
          </button>

          <button
            onClick={() => setActiveView('dashboard')}
            className={`sidebar-link ${activeView === 'dashboard' ? 'active' : ''}`}
          >
            <div className="sidebar-link-inner">
              <LayoutDashboard size={18} />
              <span>Analytics</span>
            </div>
          </button>

          <span className="sidebar-nav-label" style={{ marginTop: '16px' }}>Organization</span>

          <button
            onClick={() => setActiveView('team')}
            className={`sidebar-link ${activeView === 'team' ? 'active' : ''}`}
          >
            <div className="sidebar-link-inner">
              <Users size={18} />
              <span>Team Directory</span>
            </div>
            <span className="sidebar-link-badge">{teamCount}</span>
          </button>
        </nav>
      </div>

      {/* User Profile Bar */}
      <div className="sidebar-profile">
        <div
          className="avatar-bubble"
          style={{ backgroundColor: user.avatarColor || '#38bdf8' }}
          title={user.name}
        >
          {getInitials(user.name)}
        </div>

        <div className="sidebar-profile-info">
          <span className="sidebar-profile-name">{user.name}</span>
          <span className="sidebar-profile-role">{user.role || 'Member'} • Active</span>
        </div>

        <button
          onClick={handleLogout}
          className="logout-btn"
          title="Sign Out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
