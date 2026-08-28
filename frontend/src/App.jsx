import { useState, useEffect, useCallback } from 'react';
import { api } from './utils/api';
import { initSocketConnection, disconnectSocket, getSocket } from './utils/socket';
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import KanbanBoard from './components/KanbanBoard';
import TaskListView from './components/TaskListView';
import TeamDirectory from './components/TeamDirectory';
import BulkActionBar from './components/BulkActionBar';
import TaskModal from './components/TaskModal';
import Toast from './components/Toast';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // App data state
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activeView, setActiveView] = useState('board'); // 'board' | 'list' | 'dashboard' | 'team'
  const [dataLoading, setDataLoading] = useState(false);

  // Multi-select state
  const [selectedTaskIds, setSelectedTaskIds] = useState([]);

  // Toast feedback state
  const [toasts, setToasts] = useState([]);

  // Modal state
  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    mode: 'create',
    task: null,
  });

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Check auth status on mount
  const checkAuth = useCallback(async () => {
    const token = api.getToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }

    try {
      const userData = await api.get('/auth/me');
      setUser(userData);
    } catch (err) {
      console.error('Session expired or invalid token:', err);
      api.removeToken();
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    const handleAuthChange = (e) => {
      // If it's a storage event across tabs, only handle token modifications
      if (e && e.key && e.key !== 'token') return;
      checkAuth();
    };

    window.addEventListener('auth_change', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);
    return () => {
      window.removeEventListener('auth_change', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, [checkAuth]);

  // Load user data & establish socket when user logs in
  const loadAppData = useCallback(async () => {
    if (!user) return;
    try {
      setDataLoading(true);
      const [tasksData, usersData, notificationsData] = await Promise.all([
        api.get('/tasks'),
        api.get('/auth/users'),
        api.get('/notifications'),
      ]);

      setTasks(tasksData || []);
      setUsers(usersData || []);
      setNotifications(notificationsData || []);
    } catch (err) {
      console.error('Failed to load application data:', err);
      addToast('Failed to load tasks data from server', 'error');
    } finally {
      setDataLoading(false);
    }
  }, [user, addToast]);

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setTasks([]);
      setUsers([]);
      setNotifications([]);
      setSelectedTaskIds([]);
      return;
    }

    loadAppData();

    // Connect Socket.io
    const socket = initSocketConnection(user.id);

    // Socket Event: Real-time user registered
    const handleUserRegistered = (newUser) => {
      setUsers((prev) => {
        if (prev.some((u) => u.id === newUser.id)) return prev;
        return [...prev, newUser].sort((a, b) => a.name.localeCompare(b.name));
      });
      addToast(`New team member joined: ${newUser.name}`, 'info');
    };

    // Socket Event: Task created
    const handleTaskCreated = (newTask) => {
      setTasks((prev) => {
        if (prev.some((t) => t.id === newTask.id)) return prev;
        return [newTask, ...prev];
      });
    };

    // Socket Event: Task updated
    const handleTaskUpdated = (updatedTask) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t))
      );
      setModalConfig((prev) => {
        if (prev.isOpen && prev.task && prev.task.id === updatedTask.id) {
          return { ...prev, task: updatedTask };
        }
        return prev;
      });
    };

    // Socket Event: Task deleted
    const handleTaskDeleted = (deletedId) => {
      setTasks((prev) => prev.filter((t) => t.id.toString() !== deletedId.toString()));
      setSelectedTaskIds((prev) => prev.filter((id) => id.toString() !== deletedId.toString()));
      setModalConfig((prev) => {
        if (prev.isOpen && prev.task && prev.task.id.toString() === deletedId.toString()) {
          return { isOpen: false, mode: 'create', task: null };
        }
        return prev;
      });
    };

    // Socket Event: Bulk updated
    const handleBulkUpdated = (updatedTasksList) => {
      if (!Array.isArray(updatedTasksList)) return;
      const updatedMap = new Map(updatedTasksList.map((t) => [t.id, t]));
      setTasks((prev) => prev.map((t) => updatedMap.get(t.id) || t));
    };

    // Socket Event: Bulk deleted
    const handleBulkDeleted = (deletedIds) => {
      if (!Array.isArray(deletedIds)) return;
      const idSet = new Set(deletedIds.map((id) => id.toString()));
      setTasks((prev) => prev.filter((t) => !idSet.has(t.id.toString())));
      setSelectedTaskIds((prev) => prev.filter((id) => !idSet.has(id.toString())));
    };

    // Socket Event: Real-time notification
    const handleNotification = (newNotification) => {
      setNotifications((prev) => [newNotification, ...prev]);
      addToast(newNotification.message, 'info');
    };

    socket.on('user_registered', handleUserRegistered);
    socket.on('task_created', handleTaskCreated);
    socket.on('task_updated', handleTaskUpdated);
    socket.on('task_deleted', handleTaskDeleted);
    socket.on('tasks_bulk_updated', handleBulkUpdated);
    socket.on('tasks_bulk_deleted', handleBulkDeleted);
    socket.on('notification', handleNotification);

    return () => {
      socket.off('user_registered', handleUserRegistered);
      socket.off('task_created', handleTaskCreated);
      socket.off('task_updated', handleTaskUpdated);
      socket.off('task_deleted', handleTaskDeleted);
      socket.off('tasks_bulk_updated', handleBulkUpdated);
      socket.off('tasks_bulk_deleted', handleBulkDeleted);
      socket.off('notification', handleNotification);
    };
  }, [user, loadAppData, addToast]);

  // Auth Handlers
  const handleAuthSuccess = (data) => {
    if (data.name) {
      setUser(data);
      addToast(`Welcome, ${data.name}!`, 'success');
    } else {
      checkAuth();
    }
  };

  const handleLogout = async () => {
    disconnectSocket();
    setTasks([]);
    setUsers([]);
    setNotifications([]);
    setSelectedTaskIds([]);
    setModalConfig({
      isOpen: false,
      mode: 'create',
      task: null,
    });
    setUser(null);
    await api.logout();
    addToast('Signed out successfully', 'info');
  };

  // Multi-Selection Handlers
  const handleToggleSelectTask = (taskId) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleSelectAllTasks = (taskIds) => {
    setSelectedTaskIds(taskIds);
  };

  const handleClearSelection = () => {
    setSelectedTaskIds([]);
  };

  // Bulk Actions
  const handleBulkUpdateStatus = async (status) => {
    if (selectedTaskIds.length === 0) return;
    try {
      const updatedTasks = await api.post('/tasks/bulk/status', {
        taskIds: selectedTaskIds,
        status,
      });
      const updatedMap = new Map(updatedTasks.map((t) => [t.id, t]));
      setTasks((prev) => prev.map((t) => updatedMap.get(t.id) || t));
      addToast(`Updated ${selectedTaskIds.length} tasks to ${status.replace('_', ' ')}`, 'success');
      setSelectedTaskIds([]);
    } catch (err) {
      console.error('Bulk update status failed:', err);
      addToast(err.message || 'Failed to update selected tasks', 'error');
    }
  };

  const handleBulkUpdatePriority = async (priority) => {
    if (selectedTaskIds.length === 0) return;
    try {
      const updatedTasks = await api.post('/tasks/bulk/priority', {
        taskIds: selectedTaskIds,
        priority,
      });
      const updatedMap = new Map(updatedTasks.map((t) => [t.id, t]));
      setTasks((prev) => prev.map((t) => updatedMap.get(t.id) || t));
      addToast(`Set priority of ${selectedTaskIds.length} tasks to ${priority}`, 'success');
      setSelectedTaskIds([]);
    } catch (err) {
      console.error('Bulk update priority failed:', err);
      addToast(err.message || 'Failed to update priority', 'error');
    }
  };

  const handleBulkAssign = async (assigneeId) => {
    if (selectedTaskIds.length === 0) return;
    try {
      const updatedTasks = await api.post('/tasks/bulk/assign', {
        taskIds: selectedTaskIds,
        assigneeId,
      });
      const updatedMap = new Map(updatedTasks.map((t) => [t.id, t]));
      setTasks((prev) => prev.map((t) => updatedMap.get(t.id) || t));
      
      const assigneeName = assigneeId
        ? users.find((u) => u.id === assigneeId)?.name || 'Member'
        : 'Unassigned';
      addToast(`Assigned ${selectedTaskIds.length} tasks to ${assigneeName}`, 'success');
      setSelectedTaskIds([]);
    } catch (err) {
      console.error('Bulk assign failed:', err);
      addToast(err.message || 'Failed to assign tasks', 'error');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTaskIds.length === 0) return;
    try {
      const count = selectedTaskIds.length;
      await api.post('/tasks/bulk/delete', { taskIds: selectedTaskIds });
      const idSet = new Set(selectedTaskIds);
      setTasks((prev) => prev.filter((t) => !idSet.has(t.id)));
      setSelectedTaskIds([]);
      addToast(`Deleted ${count} tasks successfully`, 'success');
    } catch (err) {
      console.error('Bulk delete failed:', err);
      addToast(err.message || 'Failed to delete selected tasks', 'error');
    }
  };

  // Task Handlers
  const handleOpenCreateModal = () => {
    setModalConfig({
      isOpen: true,
      mode: 'create',
      task: null,
    });
  };

  const handleOpenEditModal = (task) => {
    setModalConfig({
      isOpen: true,
      mode: 'edit',
      task,
    });
  };

  const handleOpenTaskById = async (taskId) => {
    let task = tasks.find((t) => t.id === taskId || t.id === Number(taskId));
    if (!task) {
      try {
        task = await api.get(`/tasks/${taskId}`);
      } catch (err) {
        console.error('Task not found:', err);
        addToast('Task not found or was deleted', 'error');
        return;
      }
    }
    if (task) {
      handleOpenEditModal(task);
    }
  };

  const handleCloseModal = () => {
    setModalConfig({
      isOpen: false,
      mode: 'create',
      task: null,
    });
  };

  const handleSaveTask = async (taskData) => {
    if (taskData.id) {
      const updated = await api.put(`/tasks/${taskData.id}`, taskData);
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
      );
      addToast('Task updated successfully', 'success');
    } else {
      const created = await api.post('/tasks', taskData);
      setTasks((prev) => [created, ...prev]);
      addToast('Task created successfully', 'success');
    }
  };

  const handleDeleteTask = async (taskId) => {
    await api.delete(`/tasks/${taskId}`);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setSelectedTaskIds((prev) => prev.filter((id) => id !== taskId));
    addToast('Task deleted', 'info');
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const updated = await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      loadAppData();
    }
  };

  // Notification Handlers
  const handleMarkAsRead = async (notificationId) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
    );
    try {
      await api.put(`/notifications/${notificationId}/read`);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await api.put('/notifications/read-all');
      addToast('All notifications marked as read', 'info');
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-primary)',
          color: 'var(--accent-primary)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              border: '3px solid rgba(56, 189, 248, 0.2)',
              borderTopColor: 'var(--accent-primary)',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <span style={{ fontWeight: 600, fontSize: '15px', letterSpacing: '0.2px' }}>
            Connecting to TaskFlow...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  const getViewTitle = () => {
    switch (activeView) {
      case 'board':
        return 'Kanban Workflow';
      case 'list':
        return 'Task Table';
      case 'dashboard':
        return 'Analytics & Insights';
      case 'team':
        return 'Team Directory';
      default:
        return 'Workspace';
    }
  };

  const getViewSubtitle = () => {
    switch (activeView) {
      case 'board':
        return 'Drag, organize priorities, multi-select, and track task progress live with your team';
      case 'list':
        return 'Detailed task data grid with batch operations, sorting, and inline editing';
      case 'dashboard':
        return 'Real-time project health, completion metrics, and team workload analytics';
      case 'team':
        return 'Registered team members available for task assignments and live updates';
      default:
        return '';
    }
  };

  return (
    <div className="app-container">
      {/* Toast Feedback */}
      <Toast toasts={toasts} onDismiss={removeToast} />

      {/* Navigation Sidebar */}
      <Sidebar
        user={user}
        activeView={activeView}
        setActiveView={setActiveView}
        onLogout={handleLogout}
        taskCount={tasks.length}
        teamCount={users.length}
      />

      {/* Main Workspace Area */}
      <main className="main-content">
        <Header
          title={getViewTitle()}
          subtitle={getViewSubtitle()}
          activeView={activeView}
          setActiveView={setActiveView}
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onSelectTaskId={handleOpenTaskById}
          onAddTask={handleOpenCreateModal}
          user={user}
          onLogout={handleLogout}
        />

        {activeView === 'board' && (
          <KanbanBoard
            tasks={tasks}
            users={users}
            selectedTaskIds={selectedTaskIds}
            onToggleSelectTask={handleToggleSelectTask}
            onSelectAllTasks={handleSelectAllTasks}
            onClearSelection={handleClearSelection}
            onSelectTask={handleOpenEditModal}
            onAddTask={handleOpenCreateModal}
            onUpdateTaskStatus={handleUpdateTaskStatus}
          />
        )}

        {activeView === 'list' && (
          <TaskListView
            tasks={tasks}
            users={users}
            selectedTaskIds={selectedTaskIds}
            onToggleSelectTask={handleToggleSelectTask}
            onSelectAllTasks={handleSelectAllTasks}
            onClearSelection={handleClearSelection}
            onSelectTask={handleOpenEditModal}
            onAddTask={handleOpenCreateModal}
            onDeleteTask={handleDeleteTask}
            onUpdateTaskStatus={handleUpdateTaskStatus}
          />
        )}

        {activeView === 'dashboard' && (
          <Dashboard tasks={tasks} users={users} />
        )}

        {activeView === 'team' && (
          <TeamDirectory users={users} tasks={tasks} />
        )}
      </main>

      {/* Floating Multi-Select Batch Action Bar */}
      <BulkActionBar
        selectedCount={selectedTaskIds.length}
        totalCount={tasks.length}
        onSelectAll={() => handleSelectAllTasks(tasks.map((t) => t.id))}
        onClearSelection={handleClearSelection}
        onBulkUpdateStatus={handleBulkUpdateStatus}
        onBulkUpdatePriority={handleBulkUpdatePriority}
        onBulkAssign={handleBulkAssign}
        onBulkDelete={handleBulkDelete}
        users={users}
      />

      {/* Task Create / Edit Modal */}
      <TaskModal
        isOpen={modalConfig.isOpen}
        mode={modalConfig.mode}
        task={modalConfig.task}
        users={users}
        currentUser={user}
        onClose={handleCloseModal}
        onSaveTask={handleSaveTask}
        onDeleteTask={handleDeleteTask}
      />
    </div>
  );
}
