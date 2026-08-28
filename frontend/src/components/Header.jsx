import { useState, useRef, useEffect } from 'react';
import { Bell, Plus, KanbanSquare, ListFilter, LayoutDashboard, CheckCheck, Inbox, LogOut, ShieldCheck } from 'lucide-react';

export default function Header({
  title,
  subtitle,
  activeView,
  setActiveView,
  notifications = [],
  onMarkAsRead,
  onMarkAllAsRead,
  onSelectTaskId,
  onAddTask,
  user,
  onLogout,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const userDropdownRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    if (notification.taskId && onSelectTaskId) {
      onSelectTaskId(notification.taskId);
      setShowDropdown(false);
    }
  };

  return (
    <header className="app-header glass-panel">
      <div className="header-title-group">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="header-controls">
        {/* View Switcher Pills */}
        <div className="view-switcher">
          <button
            type="button"
            className={`view-btn ${activeView === 'board' ? 'active' : ''}`}
            onClick={() => setActiveView('board')}
            title="Kanban Board View"
          >
            <KanbanSquare size={14} />
            <span>Board</span>
          </button>
          <button
            type="button"
            className={`view-btn ${activeView === 'list' ? 'active' : ''}`}
            onClick={() => setActiveView('list')}
            title="List / Table View"
          >
            <ListFilter size={14} />
            <span>List</span>
          </button>
          <button
            type="button"
            className={`view-btn ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveView('dashboard')}
            title="Analytics Dashboard"
          >
            <LayoutDashboard size={14} />
            <span>Analytics</span>
          </button>
        </div>

        {/* Add Task Primary Action */}
        <button className="btn btn-primary" onClick={onAddTask}>
          <Plus size={16} /> Add Task
        </button>

        {/* Notifications Dropdown */}
        <div className="notifications-wrapper" ref={dropdownRef}>
          <button
            className="notification-btn"
            onClick={() => setShowDropdown(!showDropdown)}
            title="Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="notification-badge">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showDropdown && (
            <div className="notifications-dropdown">
              <div className="notifications-header">
                <h3>Activity & Alerts</h3>
                {unreadCount > 0 && (
                  <button className="mark-read-all" onClick={onMarkAllAsRead}>
                    <CheckCheck size={12} style={{ display: 'inline', marginRight: '4px' }} />
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-faint)', fontSize: '13px' }}>
                    <Inbox size={24} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                    No notifications yet
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`notification-item ${!notification.isRead ? 'unread' : ''}`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <p className="notification-msg">{notification.message}</p>
                      <span className="notification-time">
                        {formatTime(notification.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile / Account Menu */}
        {user && (
          <div className="user-header-wrapper" ref={userDropdownRef}>
            <button
              type="button"
              className="user-header-btn"
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              title={`${user.name} (${user.role || 'Member'})`}
            >
              <div
                className="avatar-bubble sm"
                style={{ backgroundColor: user.avatarColor || '#38bdf8' }}
              >
                {getInitials(user.name)}
              </div>
              <span className="user-header-name">{user.name}</span>
            </button>

            {showUserDropdown && (
              <div className="user-header-dropdown">
                <div className="user-header-dropdown-info">
                  <div
                    className="avatar-bubble"
                    style={{ backgroundColor: user.avatarColor || '#38bdf8' }}
                  >
                    {getInitials(user.name)}
                  </div>
                  <div className="user-header-dropdown-text">
                    <span className="user-dropdown-name">{user.name}</span>
                    <span className="user-dropdown-email">{user.email}</span>
                    <span className="user-dropdown-role">
                      <ShieldCheck size={12} style={{ display: 'inline', marginRight: '3px' }} />
                      {user.role || 'Team Member'}
                    </span>
                  </div>
                </div>

                <div className="user-header-dropdown-actions">
                  <button
                    type="button"
                    className="user-dropdown-logout-btn"
                    onClick={() => {
                      setShowUserDropdown(false);
                      if (onLogout) onLogout();
                    }}
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
