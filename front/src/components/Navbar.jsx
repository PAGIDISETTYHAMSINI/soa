import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="brand-logo">
        <div className="brand-icon">⚡</div>
        <span>SubFlow Engine</span>
      </div>

      <nav className="nav-links">
        <button
          className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          📊 Dashboard
        </button>
        <button
          className={`nav-link ${activeTab === 'plans' ? 'active' : ''}`}
          onClick={() => setActiveTab('plans')}
        >
          💳 Plans
        </button>
        <button
          className={`nav-link ${activeTab === 'subscriptions' ? 'active' : ''}`}
          onClick={() => setActiveTab('subscriptions')}
        >
          📜 Subscriptions
        </button>
        {user?.role === 'ROLE_ADMIN' && (
          <button
            className={`nav-link admin-nav-link ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin')}
          >
            🛡️ Admin Plans
          </button>
        )}
      </nav>

      {user && (
        <div className="nav-user-badge">
          <div className="user-avatar" style={{ background: user.role === 'ROLE_ADMIN' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : undefined }}>
            {user.username ? user.username.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="user-meta">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span className="user-name">{user.username}</span>
              {user.role === 'ROLE_ADMIN' && (
                <span className="badge badge-admin">ADMIN</span>
              )}
            </div>
            <span className="user-role">{user.email}</span>
          </div>
          <button className="btn-logout" onClick={logout} title="Sign Out">
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
