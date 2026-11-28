import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import PlansPage from './pages/PlansPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import AdminPlansPage from './pages/AdminPlansPage';

function AppContent() {
  const { user, token, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)' }}>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '1.1rem', fontWeight: 600 }}>Loading SubFlow Engine...</p>
      </div>
    );
  }

  if (!token) {
    return <AuthPage />;
  }

  return (
    <div className="app-container">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      {activeTab === 'dashboard' && (
        <DashboardPage onNavigate={(tab) => setActiveTab(tab)} />
      )}
      {activeTab === 'plans' && (
        <PlansPage
          onSubscribed={() => setActiveTab('dashboard')}
          onNavigate={(tab) => setActiveTab(tab)}
        />
      )}
      {activeTab === 'subscriptions' && (
        <SubscriptionsPage />
      )}
      {activeTab === 'admin' && (
        user?.role === 'ROLE_ADMIN' ? (
          <AdminPlansPage />
        ) : (
          <div className="main-content">
            <div className="alert alert-error">
              <span>Access Denied: Administrator role required to view this page.</span>
            </div>
          </div>
        )
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
