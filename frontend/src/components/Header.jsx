import { useState, useRef, useEffect } from 'react';
import { Bell, Plus, KanbanSquare, ListFilter, LayoutDashboard, CheckCheck, Inbox } from 'lucide-react';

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
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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
      </div>
    </header>
  );
}
