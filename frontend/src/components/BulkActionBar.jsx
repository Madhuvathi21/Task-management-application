import { useState } from 'react';
import { CheckSquare, Trash2, UserCheck, ArrowRightCircle, Sparkles, X } from 'lucide-react';

export default function BulkActionBar({
  selectedCount,
  totalCount,
  onSelectAll,
  onClearSelection,
  onBulkUpdateStatus,
  onBulkUpdatePriority,
  onBulkAssign,
  onBulkDelete,
  users = [],
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (selectedCount === 0) return null;

  return (
    <div className="bulk-action-bar">
      {/* Selected Counter */}
      <div className="bulk-count-badge">
        <Sparkles size={16} color="var(--accent-primary)" />
        <span>{selectedCount} selected</span>
      </div>

      <div className="bulk-actions-group">
        {/* Select All / Deselect buttons */}
        {selectedCount < totalCount ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onSelectAll}
            title="Select all matching tasks"
          >
            <CheckSquare size={13} /> Select All ({totalCount})
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClearSelection}
            title="Deselect all"
          >
            <X size={13} /> Deselect All
          </button>
        )}

        {/* Change Status Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <select
            className="filter-select"
            style={{ padding: '6px 10px', fontSize: '12px', background: 'rgba(255,255,255,0.06)' }}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onBulkUpdateStatus(e.target.value);
                e.target.value = '';
              }
            }}
          >
            <option value="" disabled>Move Status...</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="DONE">Done</option>
          </select>
        </div>

        {/* Change Priority Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <select
            className="filter-select"
            style={{ padding: '6px 10px', fontSize: '12px', background: 'rgba(255,255,255,0.06)' }}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onBulkUpdatePriority(e.target.value);
                e.target.value = '';
              }
            }}
          >
            <option value="" disabled>Set Priority...</option>
            <option value="LOW">Low Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="HIGH">High Priority</option>
            <option value="URGENT">Urgent Priority</option>
          </select>
        </div>

        {/* Assign To Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <select
            className="filter-select"
            style={{ padding: '6px 10px', fontSize: '12px', background: 'rgba(255,255,255,0.06)', maxWidth: '160px' }}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value !== '') {
                const val = e.target.value === 'UNASSIGNED' ? null : e.target.value;
                onBulkAssign(val);
                e.target.value = '';
              }
            }}
          >
            <option value="" disabled>Assign To...</option>
            <option value="UNASSIGNED">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        {/* Bulk Delete */}
        {showDeleteConfirm ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#ef4444', fontWeight: 600 }}>
              Delete {selectedCount}?
            </span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                onBulkDelete();
                setShowDeleteConfirm(false);
              }}
            >
              Confirm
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
            title="Delete selected tasks"
          >
            <Trash2 size={13} /> Delete ({selectedCount})
          </button>
        )}

        {/* Clear Button */}
        <button
          type="button"
          onClick={onClearSelection}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-faint)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            marginLeft: '4px',
          }}
          title="Dismiss Selection"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
