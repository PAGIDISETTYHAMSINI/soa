import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage({ onNavigate }) {
  const { user } = useAuth();
  const [activeSubscription, setActiveSubscription] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [alertMsg, setAlertMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const [subsData, plansData] = await Promise.all([
        api.getMySubscriptions(),
        api.getPlans()
      ]);
      
      setPlans(plansData || []);

      // Find the most recent active subscription, or fallback to most recent
      if (subsData && subsData.length > 0) {
        const active = subsData.find(s => s.status === 'ACTIVE');
        setActiveSubscription(active || subsData[0]);
      } else {
        setActiveSubscription(null);
      }
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  const handleRenew = async () => {
    if (!activeSubscription) return;
    setActionLoading(true);
    setAlertMsg({ type: '', text: '' });
    try {
      await api.renewSubscription(activeSubscription.id);
      setAlertMsg({ type: 'success', text: 'Subscription renewed successfully.' });
      await loadDashboardData();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!activeSubscription) return;
    setActionLoading(true);
    setAlertMsg({ type: '', text: '' });
    try {
      await api.cancelSubscription(activeSubscription.id);
      setAlertMsg({ type: 'success', text: 'Subscription cancelled successfully.' });
      setShowCancelModal(false);
      await loadDashboardData();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="main-content" style={{ textAlign: 'center', padding: '4rem 0' }}>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '1.1rem' }}>Loading subscription dashboard...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.username || 'Customer'} 👋</h1>
          <p className="page-subtitle">Manage your active recurring plans and billing status</p>
        </div>
      </div>

      {alertMsg.text && (
        <div className={`alert ${alertMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          <span>{alertMsg.text}</span>
          <button className="alert-close" onClick={() => setAlertMsg({ type: '', text: '' })}>×</button>
        </div>
      )}

      {/* Active Subscription Hero Banner */}
      {activeSubscription && activeSubscription.status === 'ACTIVE' ? (
        <div className="hero-subscription">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <span className="badge badge-active">
                <span className="status-dot"></span> Active Subscription
              </span>
            </div>
            <h2>{activeSubscription.planName || 'Pro Plan'}</h2>
            <p>Your subscription is active and in good standing.</p>

            <div className="hero-details">
              <div>
                <div className="hero-stat-label">Subscription ID</div>
                <div className="hero-stat-val">#{activeSubscription.id}</div>
              </div>
              <div>
                <div className="hero-stat-label">Start Date</div>
                <div className="hero-stat-val">{formatDate(activeSubscription.startDate)}</div>
              </div>
              <div>
                <div className="hero-stat-label">Renewal / Expiry Date</div>
                <div className="hero-stat-val">{formatDate(activeSubscription.expiryDate)}</div>
              </div>
            </div>
          </div>

          <div className="hero-actions">
            <button
              className="btn btn-primary"
              onClick={handleRenew}
              disabled={actionLoading}
              style={{ background: '#ffffff', color: '#312e81' }}
            >
              🔄 {actionLoading ? 'Processing...' : 'Renew Subscription'}
            </button>
            <button
              className="btn btn-danger"
              onClick={() => setShowCancelModal(true)}
              disabled={actionLoading}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : activeSubscription ? (
        <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--color-danger)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className={`badge ${activeSubscription.status === 'CANCELLED' ? 'badge-cancelled' : 'badge-expired'}`}>
                  {activeSubscription.status}
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{activeSubscription.planName}</h3>
              </div>
              <p style={{ color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>
                Expiry Date: {formatDate(activeSubscription.expiryDate)}
              </p>
            </div>
            <button className="btn btn-primary" onClick={() => onNavigate('plans')}>
              Explore Plans
            </button>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h2 className="empty-title">No active subscription</h2>
          <p className="empty-desc">
            You currently do not have an active subscription. Choose a plan to unlock recurring benefits!
          </p>
          <button className="btn btn-primary" onClick={() => onNavigate('plans')}>
            Browse Available Plans
          </button>
        </div>
      )}

      {/* Plans Preview Section */}
      <div style={{ marginTop: '3rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Available Plans</h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Upgrade or switch your recurring membership</p>
          </div>
          <button className="btn btn-secondary" onClick={() => onNavigate('plans')}>
            View All Plans →
          </button>
        </div>

        {plans.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <p style={{ color: 'var(--color-text-muted)' }}>No plans created yet. Head to the Plans page to create one!</p>
          </div>
        ) : (
          <div className="grid-3">
            {plans.slice(0, 3).map((plan) => (
              <div key={plan.id} className="card plan-card">
                <div>
                  <h3 className="plan-name">{plan.name}</h3>
                  <p className="plan-desc">{plan.description || 'Flexible recurring access'}</p>
                  <div className="plan-price-box">
                    <span className="plan-price">₹{plan.price}</span>
                    <span className="plan-period">/ {plan.durationDays} days</span>
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-block"
                  onClick={() => onNavigate('plans')}
                >
                  Choose Plan
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal for Cancellation */}
      {showCancelModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">Cancel Subscription?</h3>
            <p className="modal-desc">
              Are you sure you want to cancel your <strong>{activeSubscription?.planName}</strong> subscription? 
              Your status will transition to <code>CANCELLED</code> immediately.
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setShowCancelModal(false)}
                disabled={actionLoading}
              >
                Keep Subscription
              </button>
              <button
                className="btn btn-danger"
                onClick={handleCancel}
                disabled={actionLoading}
              >
                {actionLoading ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
