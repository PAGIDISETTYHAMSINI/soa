import React, { useState, useEffect } from 'react';
import { api } from '../api';

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [alertMsg, setAlertMsg] = useState({ type: '', text: '' });
  const [cancelTarget, setCancelTarget] = useState(null);

  useEffect(() => {
    loadSubscriptions();
  }, []);

  async function loadSubscriptions() {
    setLoading(true);
    try {
      const data = await api.getMySubscriptions();
      setSubscriptions(data || []);
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  const handleRenew = async (id) => {
    setActionLoadingId(id);
    setAlertMsg({ type: '', text: '' });
    try {
      await api.renewSubscription(id);
      setAlertMsg({ type: 'success', text: `Subscription #${id} renewed successfully.` });
      await loadSubscriptions();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setActionLoadingId(cancelTarget.id);
    setAlertMsg({ type: '', text: '' });
    try {
      await api.cancelSubscription(cancelTarget.id);
      setAlertMsg({ type: 'success', text: `Subscription #${cancelTarget.id} cancelled successfully.` });
      setCancelTarget(null);
      await loadSubscriptions();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setActionLoadingId(null);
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

  const getBadgeClass = (status) => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
        return 'badge-active';
      case 'CANCELLED':
        return 'badge-cancelled';
      case 'EXPIRED':
        return 'badge-expired';
      default:
        return '';
    }
  };

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Subscriptions</h1>
          <p className="page-subtitle">Track and control your active, expired, and cancelled recurring plans</p>
        </div>
        <button className="btn btn-secondary" onClick={loadSubscriptions} disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {alertMsg.text && (
        <div className={`alert ${alertMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          <span>{alertMsg.text}</span>
          <button className="alert-close" onClick={() => setAlertMsg({ type: '', text: '' })}>×</button>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-text-muted)' }}>
          Loading your subscription history...
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📂</div>
          <h3 className="empty-title">No subscriptions found</h3>
          <p className="empty-desc">You have not subscribed to any plans yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {subscriptions.map((sub) => (
            <div key={sub.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
                  <span className={`badge ${getBadgeClass(sub.status)}`}>
                    <span className="status-dot"></span> {sub.status}
                  </span>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>{sub.planName}</h3>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>#{sub.id}</span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem', color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                  <div>Started: <strong style={{ color: 'var(--color-text-main)' }}>{formatDate(sub.startDate)}</strong></div>
                  <div>Expires: <strong style={{ color: 'var(--color-text-main)' }}>{formatDate(sub.expiryDate)}</strong></div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {sub.status !== 'CANCELLED' && (
                  <button
                    className="btn btn-secondary"
                    style={{ fontSize: '0.85rem', padding: '0.5rem 0.9rem' }}
                    onClick={() => handleRenew(sub.id)}
                    disabled={actionLoadingId === sub.id}
                  >
                    {actionLoadingId === sub.id ? 'Processing...' : '🔄 Renew'}
                  </button>
                )}

                {sub.status === 'ACTIVE' && (
                  <button
                    className="btn btn-danger"
                    style={{ fontSize: '0.85rem', padding: '0.5rem 0.9rem' }}
                    onClick={() => setCancelTarget(sub)}
                    disabled={actionLoadingId === sub.id}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">Cancel Subscription #{cancelTarget.id}?</h3>
            <p className="modal-desc">
              Are you sure you want to cancel your <strong>{cancelTarget.planName}</strong> plan? 
              Once cancelled, this subscription cannot be renewed.
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setCancelTarget(null)}
                disabled={actionLoadingId !== null}
              >
                Keep Active
              </button>
              <button
                className="btn btn-danger"
                onClick={handleCancel}
                disabled={actionLoadingId !== null}
              >
                {actionLoadingId === cancelTarget.id ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
