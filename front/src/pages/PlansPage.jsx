import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function PlansPage({ onSubscribed, onNavigate }) {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscribingId, setSubscribingId] = useState(null);
  const [alertMsg, setAlertMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchPlans();
  }, []);

  async function fetchPlans() {
    setLoading(true);
    try {
      const data = await api.getPlans();
      setPlans(data || []);
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  const handleSubscribe = async (planId) => {
    setSubscribingId(planId);
    setAlertMsg({ type: '', text: '' });
    try {
      const result = await api.subscribe(planId);
      setAlertMsg({
        type: 'success',
        text: `Subscribed successfully! Mock payment verified via OpenFeign. Subscription #${result.id} is now ACTIVE.`
      });
      if (onSubscribed) {
        setTimeout(() => onSubscribed(), 1500);
      }
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setSubscribingId(null);
    }
  };

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subscription Plans</h1>
          <p className="page-subtitle">Select a recurring tier to power your subscription lifecycle</p>
        </div>
        {user?.role === 'ROLE_ADMIN' && onNavigate && (
          <button className="btn btn-secondary" onClick={() => onNavigate('admin')}>
            🛡️ Manage Plans in Admin Portal →
          </button>
        )}
      </div>

      {alertMsg.text && (
        <div className={`alert ${alertMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          <span>{alertMsg.text}</span>
          <button className="alert-close" onClick={() => setAlertMsg({ type: '', text: '' })}>×</button>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-text-muted)' }}>
          Loading plans from backend...
        </div>
      ) : plans.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <h3 className="empty-title">No plans available yet</h3>
          <p className="empty-desc">
            {user?.role === 'ROLE_ADMIN'
              ? 'Go to the Admin Portal to configure your first subscription plan.'
              : 'Please check back soon for subscription plans.'}
          </p>
          {user?.role === 'ROLE_ADMIN' && onNavigate && (
            <button className="btn btn-primary" onClick={() => onNavigate('admin')}>
              Open Admin Portal
            </button>
          )}
        </div>
      ) : (
        <div className="grid-3">
          {plans.map((plan, idx) => (
            <div key={plan.id} className={`card plan-card ${idx === 1 ? 'featured' : ''}`}>
              {idx === 1 && <span className="plan-badge">Popular</span>}
              <div>
                <div className="plan-header">
                  <h3 className="plan-name">{plan.name}</h3>
                  <p className="plan-desc">{plan.description || 'Full access to recurring engine features'}</p>
                </div>

                <div className="plan-price-box">
                  <span className="plan-price">₹{plan.price}</span>
                  <span className="plan-period">/ {plan.durationDays} days</span>
                </div>

                <ul className="plan-features">
                  <li className="plan-feature-item">✓ Instant Payment Processing via Feign</li>
                  <li className="plan-feature-item">✓ Automatic Lifecycle Management</li>
                  <li className="plan-feature-item">✓ Renewal & Cancellation support</li>
                  <li className="plan-feature-item">✓ Verified JWT Token Security</li>
                </ul>
              </div>

              <button
                className="btn btn-primary btn-block"
                onClick={() => handleSubscribe(plan.id)}
                disabled={subscribingId !== null}
              >
                {subscribingId === plan.id ? 'Processing Payment...' : 'Subscribe Now'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
