import { useState } from 'react';
import { api } from '../utils/api';
import { CheckCircle, ShieldCheck, UserCheck, Sparkles, Eye, EyeOff, ArrowRight } from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'MEMBER', label: 'Team Member' },
  { value: 'ADMIN', label: 'Team Lead / Admin' },
];

export default function Auth({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('MEMBER');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const data = await api.post('/auth/login', { email: email.trim(), password });
        api.setToken(data.token);
        onAuthSuccess(data);
      } else {
        if (!name.trim()) {
          throw new Error('Please enter your full name');
        }
        const data = await api.post('/auth/register', {
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        });
        api.setToken(data.token);
        onAuthSuccess(data);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (n) => {
    if (!n) return '?';
    return n.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  };

  return (
    <div className="auth-page">
      <div className="auth-panel glass-panel">
        {/* Brand Header */}
        <div className="auth-brand">
          <div className="auth-logo-badge">
            <svg
              width="28"
              height="28"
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
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>TaskFlow</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
              Enterprise Project & Task Management
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${isLogin ? 'active' : ''}`}
            onClick={() => {
              setIsLogin(true);
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${!isLogin ? 'active' : ''}`}
            onClick={() => {
              setIsLogin(false);
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        {error && <div className="alert-box error" style={{ fontSize: '13px' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!isLogin && (
            <>
              {/* Full Name */}
              <div className="input-group">
                <label htmlFor="auth-name">Full Name *</label>
                <input
                  id="auth-name"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {/* Role Selector */}
              <div className="input-group">
                <label htmlFor="auth-role">Role / Position</label>
                <select
                  id="auth-role"
                  className="input-field"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* Email */}
          <div className="input-group">
            <label htmlFor="auth-email">Work Email *</label>
            <input
              id="auth-email"
              type="email"
              className="input-field"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus={isLogin}
            />
          </div>

          {/* Password */}
          <div className="input-group">
            <label htmlFor="auth-password">Password *</label>
            <div style={{ position: 'relative' }}>
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ width: '100%', paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-faint)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ marginTop: '8px', padding: '12px 18px', fontSize: '14px' }}
          >
            {loading ? (
              'Authenticating...'
            ) : isLogin ? (
              <>
                Sign In to Workspace <ArrowRight size={16} />
              </>
            ) : (
              <>
                Create Account & Join <Sparkles size={16} />
              </>
            )}
          </button>
        </form>

        {/* Feature Points */}
        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: 'var(--text-faint)',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle size={12} color="#34d399" /> Real-time Sync
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <ShieldCheck size={12} color="#38bdf8" /> Multi-select Batching
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <UserCheck size={12} color="#a855f7" /> Team Collaboration
          </span>
        </div>
      </div>
    </div>
  );
}
