import { useState, useEffect, useRef } from 'react';
import {
  X,
  Calendar,
  User as UserIcon,
  MessageSquare,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { api } from '../utils/api';
import { getSocket } from '../utils/socket';

export default function TaskModal({
  isOpen,
  onClose,
  mode = 'create',
  task = null,
  users = [],
  currentUser = null,
  onSaveTask,
  onDeleteTask,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('TODO');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');

  const commentsEndRef = useRef(null);

  // Sync state when task or mode changes
  useEffect(() => {
    if (!isOpen) return;

    if (mode === 'edit' && task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setStatus(task.status || 'TODO');
      setPriority(task.priority || 'MEDIUM');
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
      setAssigneeId(task.assigneeId ? task.assigneeId.toString() : '');
      setShowDeleteConfirm(false);
      setError('');

      loadComments(task.id);

      const socket = getSocket();
      if (socket) {
        socket.emit('join_task', task.id);

        const handleCommentAdded = (comment) => {
          setComments((prev) => {
            if (prev.some((c) => c.id === comment.id)) return prev;
            return [...prev, comment];
          });
        };

        const handleTaskDetailsUpdated = (updated) => {
          if (updated && updated.id === task.id) {
            setTitle(updated.title || '');
            setDescription(updated.description || '');
            setStatus(updated.status || 'TODO');
            setPriority(updated.priority || 'MEDIUM');
            setDueDate(updated.dueDate ? updated.dueDate.split('T')[0] : '');
            setAssigneeId(updated.assigneeId ? updated.assigneeId.toString() : '');
          }
        };

        socket.on('comment_added', handleCommentAdded);
        socket.on('task_details_updated', handleTaskDetailsUpdated);

        return () => {
          socket.emit('leave_task', task.id);
          socket.off('comment_added', handleCommentAdded);
          socket.off('task_details_updated', handleTaskDetailsUpdated);
        };
      }
    } else {
      setTitle('');
      setDescription('');
      setStatus('TODO');
      setPriority('MEDIUM');
      setDueDate('');
      setAssigneeId(currentUser ? currentUser.id.toString() : '');
      setComments([]);
      setShowDeleteConfirm(false);
      setError('');
    }
  }, [isOpen, mode, task, currentUser]);

  useEffect(() => {
    if (commentsEndRef.current) {
      commentsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [comments]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const loadComments = async (taskId) => {
    try {
      setLoadingComments(true);
      const data = await api.get(`/tasks/${taskId}/comments`);
      setComments(data || []);
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleAddComment = async (e) => {
    if (e) e.preventDefault();
    if (!newComment.trim() || !task) return;

    try {
      setSubmittingComment(true);
      const added = await api.post(`/tasks/${task.id}/comments`, { content: newComment.trim() });
      setComments((prev) => {
        if (prev.some((c) => c.id === added.id)) return prev;
        return [...prev, added];
      });
      setNewComment('');
    } catch (err) {
      setError(err.message || 'Failed to post comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required');
      return;
    }

    try {
      setSaving(true);
      setError('');
      await onSaveTask({
        id: mode === 'edit' ? task.id : undefined,
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        dueDate: dueDate || null,
        assigneeId: assigneeId || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    try {
      setDeleting(true);
      setError('');
      await onDeleteTask(task.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to delete task');
    } finally {
      setDeleting(false);
    }
  };

  const setDueDateOffset = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDueDate(d.toISOString().split('T')[0]);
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

  const formatCommentTime = (dateString) => {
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

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content glass-panel"
        style={{ maxWidth: mode === 'edit' ? '700px' : '560px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2>{mode === 'edit' ? 'Task Details' : 'Create New Task'}</h2>
            {mode === 'edit' && (
              <span className={`task-priority-tag ${priority.toLowerCase()}`}>
                {priority}
              </span>
            )}
          </div>
          <button className="modal-close-btn" onClick={onClose} title="Close (Esc)">
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert-box error" style={{ fontSize: '13px' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Title */}
          <div className="input-group">
            <label htmlFor="modal-title">Task Title *</label>
            <input
              id="modal-title"
              type="text"
              className="input-field"
              placeholder="e.g. Implement user authentication gateway"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
            />
          </div>

          {/* Description */}
          <div className="input-group">
            <label htmlFor="modal-desc">Description & Requirements</label>
            <textarea
              id="modal-desc"
              className="input-field"
              placeholder="Add key context, acceptance criteria, or links..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              style={{ resize: 'vertical', minHeight: '75px' }}
            />
          </div>

          {/* Field Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
            {/* Status */}
            <div className="input-group">
              <label htmlFor="modal-status">Status</label>
              <select
                id="modal-status"
                className="input-field"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            {/* Priority */}
            <div className="input-group">
              <label htmlFor="modal-priority">Priority</label>
              <select
                id="modal-priority"
                className="input-field"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            {/* Assignee - populated with all registered users from DB */}
            <div className="input-group">
              <label htmlFor="modal-assignee">Assignee</label>
              <select
                id="modal-assignee"
                className="input-field"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id.toString()}>
                    {u.name} {currentUser && u.id === currentUser.id ? '(You)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Due Date with Quick Buttons */}
          <div className="input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="modal-due-date">Due Date</label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setDueDateOffset(0)}
                  style={{
                    background: 'none',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-faint)',
                    fontSize: '10px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setDueDateOffset(1)}
                  style={{
                    background: 'none',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-faint)',
                    fontSize: '10px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => setDueDateOffset(7)}
                  style={{
                    background: 'none',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-faint)',
                    fontSize: '10px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  +1 Week
                </button>
              </div>
            </div>
            <input
              id="modal-due-date"
              type="date"
              className="input-field"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          {/* Creator info in edit mode */}
          {mode === 'edit' && task && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 14px',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '11px',
                color: 'var(--text-faint)',
              }}
            >
              <span>
                Created by <strong style={{ color: 'var(--text-main)' }}>{task.creator?.name || 'Unknown'}</strong> on{' '}
                {new Date(task.createdAt).toLocaleDateString()}
              </span>
              {task.assignee && (
                <span>
                  Owner: <strong style={{ color: 'var(--accent-primary)' }}>{task.assignee.name}</strong>
                </span>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '10px',
              borderTop: '1px solid var(--border-glass)',
            }}
          >
            {mode === 'edit' ? (
              showDeleteConfirm ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '12px', color: '#ef4444' }}>Delete this task?</span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? 'Deleting...' : 'Yes, Delete'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowDeleteConfirm(false)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  <Trash2 size={13} /> Delete Task
                </button>
              )
            ) : (
              <div />
            )}

            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>

        {/* Real-time Comments Section (in Edit mode) */}
        {mode === 'edit' && task && (
          <div className="comments-container" style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={15} color="var(--accent-primary)" />
              <h3 style={{ fontSize: '14px', fontWeight: 700 }}>Team Discussion</h3>
              <span className="column-count">{comments.length}</span>
            </div>

            {/* Comments List */}
            <div className="comment-list">
              {loadingComments ? (
                <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-faint)', fontSize: '12px' }}>
                  Loading conversation...
                </div>
              ) : comments.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '20px',
                    color: 'var(--text-faint)',
                    fontSize: '12px',
                    border: '1px dashed var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  No comments yet. Be the first to share an update!
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="comment-item">
                    <div
                      className="avatar-bubble sm"
                      style={{
                        backgroundColor: comment.user?.avatarColor || '#38bdf8',
                        alignSelf: 'flex-start',
                      }}
                      title={comment.user?.name}
                    >
                      {getInitials(comment.user?.name)}
                    </div>
                    <div className="comment-content-box">
                      <div className="comment-author-meta">
                        <span className="comment-author-name">
                          {comment.user?.name || 'Anonymous'}{' '}
                          {currentUser && comment.user?.id === currentUser.id && (
                            <span style={{ fontSize: '10px', color: 'var(--accent-primary)', fontWeight: 400 }}>
                              (You)
                            </span>
                          )}
                        </span>
                        <span className="comment-time">{formatCommentTime(comment.createdAt)}</span>
                      </div>
                      <p className="comment-text">{comment.content}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={commentsEndRef} />
            </div>

            {/* Post Comment Input */}
            <form onSubmit={handleAddComment} className="comment-input-box">
              <textarea
                placeholder="Write an update or reply... (Ctrl+Enter to send)"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    handleAddComment(e);
                  }
                }}
                disabled={submittingComment}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!newComment.trim() || submittingComment}
                style={{ height: '40px', padding: '0 14px' }}
                title="Send comment"
              >
                <Send size={13} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
