import { useState } from 'react';
import {
  Calendar,
  User as UserIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  CheckSquare,
  Square,
  Sparkles,
  Inbox,
  Filter
} from 'lucide-react';

const COLUMNS = [
  { id: 'TODO', title: 'To Do', colorClass: 'todo' },
  { id: 'IN_PROGRESS', title: 'In Progress', colorClass: 'progress' },
  { id: 'IN_REVIEW', title: 'In Review', colorClass: 'review' },
  { id: 'DONE', title: 'Done', colorClass: 'done' },
];

export default function KanbanBoard({
  tasks = [],
  users = [],
  selectedTaskIds = [],
  onToggleSelectTask,
  onSelectAllTasks,
  onClearSelection,
  onSelectTask,
  onAddTask,
  onUpdateTaskStatus,
}) {
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter tasks based on filters and search query
  const filteredTasks = tasks.filter((task) => {
    const matchesPriority = priorityFilter === 'ALL' || task.priority === priorityFilter;
    const matchesAssignee =
      assigneeFilter === 'ALL' ||
      (assigneeFilter === 'UNASSIGNED' && !task.assigneeId) ||
      (task.assigneeId && task.assigneeId.toString() === assigneeFilter);
    const matchesSearch =
      !searchQuery.trim() ||
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (task.assignee && task.assignee.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesPriority && matchesAssignee && matchesSearch;
  });

  const allFilteredSelected =
    filteredTasks.length > 0 &&
    filteredTasks.every((t) => selectedTaskIds.includes(t.id));

  const isIndeterminate =
    filteredTasks.some((t) => selectedTaskIds.includes(t.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      onClearSelection();
    } else {
      onSelectAllTasks(filteredTasks.map((t) => t.id));
    }
  };

  const handleSelectColumnTasks = (columnId) => {
    const columnTaskIds = filteredTasks.filter((t) => t.status === columnId).map((t) => t.id);
    const allColSelected = columnTaskIds.every((id) => selectedTaskIds.includes(id));
    
    if (allColSelected) {
      // Unselect column tasks
      const remaining = selectedTaskIds.filter((id) => !columnTaskIds.includes(id));
      onSelectAllTasks(remaining);
    } else {
      // Add column tasks
      const merged = Array.from(new Set([...selectedTaskIds, ...columnTaskIds]));
      onSelectAllTasks(merged);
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

  const getTasksByStatus = (status) => {
    return filteredTasks.filter((task) => task.status === status);
  };

  const isOverdue = (task) => {
    if (task.status === 'DONE' || !task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    dueDate.setHours(23, 59, 59, 999);
    return dueDate < new Date();
  };

  const formatDueDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const handleQuickMove = (e, task, direction) => {
    e.stopPropagation();
    const currentIndex = COLUMNS.findIndex((col) => col.id === task.status);
    const nextIndex = currentIndex + direction;
    if (nextIndex >= 0 && nextIndex < COLUMNS.length) {
      onUpdateTaskStatus(task.id, COLUMNS[nextIndex].id);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flexGrow: 1 }}>
      {/* Search, Filters, and Selection Toolbar */}
      <div className="glass-panel filter-action-bar">
        <div className="filter-left-group">
          {/* Select All Checkbox Tool */}
          <button
            type="button"
            className="select-all-pill"
            onClick={handleToggleSelectAll}
            title={allFilteredSelected ? 'Deselect all' : 'Select all matching tasks'}
          >
            <input
              type="checkbox"
              className="custom-checkbox"
              checked={allFilteredSelected}
              ref={(el) => {
                if (el) el.indeterminate = isIndeterminate;
              }}
              onChange={() => {}}
              onClick={(e) => e.stopPropagation()}
            />
            <span style={{ fontSize: '12px' }}>
              {selectedTaskIds.length > 0
                ? `${selectedTaskIds.length} of ${filteredTasks.length} selected`
                : 'Select All'}
            </span>
          </button>

          {/* Real-time Search Box */}
          <div className="search-input-wrapper">
            <Search size={15} />
            <input
              type="text"
              className="input-field"
              placeholder="Search tasks, descriptions, assignees..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Priority Filter */}
          <select
            className="filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">All Priorities</option>
            <option value="LOW">Low Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="HIGH">High Priority</option>
            <option value="URGENT">Urgent Priority</option>
          </select>

          {/* Real Registered Users Assignee Filter */}
          <select
            className="filter-select"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
          >
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id.toString()}>
                {u.name} {u.role ? `(${u.role})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Create Task Button */}
        <button className="btn btn-primary btn-sm" onClick={onAddTask}>
          <Plus size={15} /> New Task
        </button>
      </div>

      {/* Kanban Board Columns Grid */}
      <div className="board-container">
        {COLUMNS.map((column) => {
          const columnTasks = getTasksByStatus(column.id);
          const allColSelected =
            columnTasks.length > 0 &&
            columnTasks.every((t) => selectedTaskIds.includes(t.id));

          return (
            <div key={column.id} className="board-column">
              {/* Column Header */}
              <div className="column-header">
                <div className="column-title">
                  <span className={`column-dot ${column.colorClass}`}></span>
                  {column.title}
                </div>

                <div className="column-header-actions">
                  {columnTasks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleSelectColumnTasks(column.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: allColSelected ? 'var(--accent-primary)' : 'var(--text-faint)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '11px',
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-xs)',
                      }}
                      title={allColSelected ? 'Deselect column' : 'Select column'}
                    >
                      {allColSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                    </button>
                  )}
                  <span className="column-count">{columnTasks.length}</span>
                </div>
              </div>

              {/* Column Cards Container */}
              <div className="column-cards-container">
                {columnTasks.length === 0 ? (
                  <div
                    style={{
                      border: '1px dashed var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '28px 16px',
                      textAlign: 'center',
                      color: 'var(--text-faint)',
                      fontSize: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Inbox size={20} style={{ opacity: 0.3 }} />
                    <span>No {column.title.toLowerCase()} tasks</span>
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const isSelected = selectedTaskIds.includes(task.id);

                    return (
                      <div
                        key={task.id}
                        className={`task-card glass-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => onSelectTask(task)}
                      >
                        <div className="task-card-top">
                          <div className="task-card-left-meta">
                            {/* Card Selection Checkbox */}
                            <input
                              type="checkbox"
                              className="custom-checkbox"
                              checked={isSelected}
                              onChange={() => onToggleSelectTask(task.id)}
                              onClick={(e) => e.stopPropagation()}
                              title="Select task"
                            />
                            {/* Priority Tag */}
                            <span className={`task-priority-tag ${task.priority.toLowerCase()}`}>
                              {task.priority}
                            </span>
                          </div>

                          {/* Quick Status Shift Controls */}
                          <div
                            style={{ display: 'flex', gap: '3px' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {task.status !== 'TODO' && (
                              <button
                                onClick={(e) => handleQuickMove(e, task, -1)}
                                style={{
                                  background: 'rgba(255,255,255,0.04)',
                                  border: '1px solid var(--border-subtle)',
                                  color: 'var(--text-muted)',
                                  borderRadius: '4px',
                                  padding: '3px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                }}
                                title="Shift left"
                              >
                                <ChevronLeft size={12} />
                              </button>
                            )}
                            {task.status !== 'DONE' && (
                              <button
                                onClick={(e) => handleQuickMove(e, task, 1)}
                                style={{
                                  background: 'rgba(255,255,255,0.04)',
                                  border: '1px solid var(--border-subtle)',
                                  color: 'var(--text-muted)',
                                  borderRadius: '4px',
                                  padding: '3px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                }}
                                title="Shift right"
                              >
                                <ChevronRight size={12} />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Task Title */}
                        <h4 className="task-card-title">{task.title}</h4>

                        {/* Task Description */}
                        {task.description && (
                          <p className="task-card-desc">{task.description}</p>
                        )}

                        {/* Footer with Due Date & Assignee Avatar */}
                        <div className="task-card-footer">
                          {task.dueDate ? (
                            <div className={`task-date ${isOverdue(task) ? 'overdue' : ''}`}>
                              <Calendar size={12} />
                              {formatDueDate(task.dueDate)}
                            </div>
                          ) : (
                            <div />
                          )}

                          <div className="task-assignee">
                            {task.assignee ? (
                              <div
                                className="avatar-bubble sm"
                                style={{
                                  backgroundColor: task.assignee.avatarColor || '#38bdf8',
                                }}
                                title={`Assigned to ${task.assignee.name} (${task.assignee.role || 'Member'})`}
                              >
                                {getInitials(task.assignee.name)}
                              </div>
                            ) : (
                              <div
                                style={{
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '50%',
                                  border: '1px dashed var(--border-subtle)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: 'var(--text-faint)',
                                }}
                                title="Unassigned"
                              >
                                <UserIcon size={11} />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
