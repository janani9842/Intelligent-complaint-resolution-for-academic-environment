import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const NAV_STUDENT = [
  { icon: '🏠', label: 'Dashboard',       path: '/' },
  { icon: '➕', label: 'Raise Complaint',  path: '/report' },
  { icon: '📋', label: 'My Complaints',    path: '/my-complaints' },
  { icon: '🔥', label: 'Trending Issues',  path: '/trending' },
  { icon: '⭐', label: 'Feedback',         path: '/feedback' },
];

const NAV_ADMIN = [
  { icon: '📊', label: 'Overview',         path: '/admin' },
  { icon: '📋', label: 'All Complaints',   path: '/admin/complaints' },
  { icon: '📈', label: 'Analytics',        path: '/admin/analytics' },
  { icon: '🔥', label: 'Trending',         path: '/admin/trending' },
  { icon: '👥', label: 'Users',            path: '/admin/users' },
];

const Sidebar = ({ onClose, mobileOpen }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const navItems = user?.role === 'admin' ? NAV_ADMIN : NAV_STUDENT;

  const go = (path) => {
    navigate(path);
    if (onClose) onClose();
  };

  const isActive = (path) => {
    if (path === '/' || path === '/admin') return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  const getTrustLabel = (score) => {
    if (score >= 80) return { text: 'HIGH', cls: 'trust-high' };
    if (score >= 50) return { text: 'MED', cls: 'trust-medium' };
    return { text: 'LOW', cls: 'trust-low' };
  };

  const trust = getTrustLabel(user?.trustScore || 100);
  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';

  return (
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <h1>🎓 EduResolve AI</h1>
        <p>Intelligent Complaint Resolution</p>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">
          {user?.role === 'admin' ? 'Admin Panel' : 'Student Menu'}
        </div>
        {navItems.map(item => (
          <button
            key={item.path}
            className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
            onClick={() => go(item.path)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}

        <div className="divider" style={{ margin: '1rem 0' }} />

        {/* Theme Toggle */}
        <div style={{ padding: '0 0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {theme === 'dark' ? '🌙' : '☀️'} {theme === 'dark' ? 'Dark' : 'Light'} Mode
          </span>
          <button
            className={`theme-toggle ${theme === 'light' ? 'on' : ''}`}
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          />
        </div>

        {/* Trust Score (students only) */}
        {user?.role !== 'admin' && (
          <div style={{
            marginTop: '1rem',
            padding: '0.875rem 1rem',
            background: 'var(--surface)',
            borderRadius: '10px',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', marginBottom: '6px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Trust Score
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{user?.trustScore || 100}</div>
              <span className={`badge ${trust.cls === 'trust-high' ? 'badge-resolved' : trust.cls === 'trust-medium' ? 'badge-under' : 'badge-escalated'}`}>
                {trust.text}
              </span>
            </div>
            <div style={{ marginTop: '8px', height: '4px', background: 'var(--border)', borderRadius: '4px' }}>
              <div style={{
                height: '100%',
                width: `${user?.trustScore || 100}%`,
                background: trust.cls === 'trust-high' ? 'var(--green)' : trust.cls === 'trust-medium' ? 'var(--amber)' : 'var(--red)',
                borderRadius: '4px',
                transition: 'width 0.5s ease'
              }} />
            </div>
          </div>
        )}
      </nav>

      {/* Footer User Card */}
      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">{initials}</div>
          <div className="user-info">
            <div className="name">{user?.name || 'User'}</div>
            <div className="role">{user?.role || 'student'}</div>
          </div>
          <button
            onClick={logout}
            style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: '1.1rem' }}
            title="Logout"
          >🚪</button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
