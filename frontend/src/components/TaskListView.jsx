import { useState } from 'react';
import {
  Calendar,
  User as UserIcon,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Edit2,
  Inbox,
  ArrowUpDown,
  Plus
} from 'lucide-react';

export default function TaskListView({
  tasks = [],
  users = [],
  selectedTaskIds = [],
  onToggleSelectTask,
  onSelectAllTasks,
  onClearSelection,
  onSelectTask,
  onAddTask,
  onDeleteTask,
  onUpdateTaskStatus,
}) {
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    const matchesPriority = priorityFilter === 'ALL' || task.priority === priorityFilter;
    const matchesStatus = statusFilter === 'ALL' || task.status === statusFilter;
    const matchesAssignee =
      assigneeFilter === 'ALL' ||
      (assigneeFilter === 'UNASSIGNED' && !task.assigneeId) ||
      (task.assigneeId && task.assigneeId.toString() === assigneeFilter);
    const matchesSearch =
      !searchQuery.trim() ||
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (task.assignee && task.assignee.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesPriority && matchesStatus && matchesAssignee && matchesSearch;
  });

  // Sort tasks
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    let valA = a[sortBy] || '';
    let valB = b[sortBy] || '';
    if (sortBy === 'assignee') {
      valA = a.assignee?.name || '';
      valB = b.assignee?.name || '';
    }
    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const allFilteredSelected =
    sortedTasks.length > 0 && sortedTasks.every((t) => selectedTaskIds.includes(t.id));

  const isIndeterminate =
    sortedTasks.some((t) => selectedTaskIds.includes(t.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      onClearSelection();
    } else {
      onSelectAllTasks(sortedTasks.map((t) => t.id));
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  const isOverdue = (task) => {
    if (task.status === 'DONE' || !task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    dueDate.setHours(23, 59, 59, 999);
    return dueDate < new Date();
  };

  const formatDueDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flexGrow: 1 }}>
      {/* Controls Bar */}
      <div className="glass-panel filter-action-bar">
        <div className="filter-left-group">
          {/* Search */}
          <div className="search-input-wrapper">
            <Search size={15} />
            <input
              type="text"
              className="input-field"
              placeholder="Filter tasks by name, description, owner..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Status Filter */}
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="DONE">Done</option>
          </select>

          {/* Priority Filter */}
          <select
            className="filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>

          {/* Assignee Filter */}
          <select
            className="filter-select"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
          >
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id.toString()}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary btn-sm" onClick={onAddTask}>
          <Plus size={15} /> New Task
        </button>
      </div>

      {/* Task List Table */}
      <div className="table-container">
        <table className="task-table">
          <thead>
            <tr>
              <th style={{ width: '44px', textAlign: 'center' }}>
                <input
                  type="checkbox"
                  className="custom-checkbox"
                  checked={allFilteredSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isIndeterminate;
                  }}
                  onChange={handleToggleSelectAll}
                  title="Select All"
                />
              </th>
              <th onClick={() => handleSort('title')} style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>Task Title</span>
                  <ArrowUpDown size={12} style={{ opacity: sortBy === 'title' ? 1 : 0.4 }} />
                </div>
              </th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', width: '130px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>Status</span>
                  <ArrowUpDown size={12} style={{ opacity: sortBy === 'status' ? 1 : 0.4 }} />
                </div>
              </th>
              <th onClick={() => handleSort('priority')} style={{ cursor: 'pointer', width: '120px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>Priority</span>
                  <ArrowUpDown size={12} style={{ opacity: sortBy === 'priority' ? 1 : 0.4 }} />
                </div>
              </th>
              <th onClick={() => handleSort('assignee')} style={{ cursor: 'pointer', width: '180px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>Assignee</span>
                  <ArrowUpDown size={12} style={{ opacity: sortBy === 'assignee' ? 1 : 0.4 }} />
                </div>
              </th>
              <th onClick={() => handleSort('dueDate')} style={{ cursor: 'pointer', width: '140px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>Due Date</span>
                  <ArrowUpDown size={12} style={{ opacity: sortBy === 'dueDate' ? 1 : 0.4 }} />
                </div>
              </th>
              <th style={{ width: '80px', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedTasks.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '48px 16px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: 'var(--text-faint)' }}>
                    <Inbox size={28} style={{ opacity: 0.3 }} />
                    <span style={{ fontSize: '13px' }}>No tasks found matching your filters</span>
                  </div>
                </td>
              </tr>
            ) : (
              sortedTasks.map((task) => {
                const isSelected = selectedTaskIds.includes(task.id);

                return (
                  <tr
                    key={task.id}
                    className={isSelected ? 'selected' : ''}
                    onClick={() => onSelectTask(task)}
                  >
                    {/* Checkbox */}
                    <td
                      style={{ textAlign: 'center' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        className="custom-checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelectTask(task.id)}
                        title="Select task"
                      />
                    </td>

                    {/* Title & Desc */}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {task.title}
                        </span>
                        {task.description && (
                          <span style={{ fontSize: '12px', color: 'var(--text-faint)', maxWidth: '400px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {task.description}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status Pill */}
                    <td>
                      <span className={`status-pill ${task.status}`}>
                        {task.status.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Priority Tag */}
                    <td>
                      <span className={`task-priority-tag ${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </td>

                    {/* Assignee */}
                    <td>
                      {task.assignee ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            className="avatar-bubble xs"
                            style={{ backgroundColor: task.assignee.avatarColor || '#38bdf8' }}
                          >
                            {getInitials(task.assignee.name)}
                          </div>
                          <span style={{ fontSize: '12px', color: 'var(--text-body)' }}>
                            {task.assignee.name}
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--text-faint)' }}>
                          Unassigned
                        </span>
                      )}
                    </td>

                    {/* Due Date */}
                    <td>
                      <span
                        style={{
                          fontSize: '12px',
                          color: isOverdue(task) ? '#ef4444' : 'var(--text-muted)',
                          fontWeight: isOverdue(task) ? 600 : 400,
                        }}
                      >
                        {formatDueDate(task.dueDate)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '4px',
                          }}
                          title="Edit Task"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            padding: '4px',
                          }}
                          title="Delete Task"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
