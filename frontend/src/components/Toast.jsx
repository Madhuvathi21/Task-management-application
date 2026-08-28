import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type || 'info'}`}>
          {toast.type === 'success' && <CheckCircle2 size={16} color="#34d399" />}
          {toast.type === 'error' && <AlertCircle size={16} color="#ef4444" />}
          {toast.type === 'info' && <Info size={16} color="#38bdf8" />}
          
          <span style={{ flexGrow: 1 }}>{toast.message}</span>
          
          <button
            onClick={() => onDismiss && onDismiss(toast.id)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-faint)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '2px'
            }}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
