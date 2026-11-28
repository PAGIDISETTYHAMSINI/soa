import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AdminPlansPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState({ type: '', text: '' });

  // Add Plan Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    price: '',
    durationDays: '30',
    description: ''
  });

  // Edit Plan Modal State
  const [editingPlan, setEditingPlan] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    price: '',
    durationDays: '',
    description: ''
  });

  // Delete Plan Modal State
  const [deletingPlan, setDeletingPlan] = useState(null);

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

  // Handle Add Plan
  const handleAddPlan = async (e) => {
    e.preventDefault();
    if (!addForm.name || !addForm.price || !addForm.durationDays) {
      setAlertMsg({ type: 'error', text: 'Name, price, and duration are required.' });
      return;
    }

    setActionLoading(true);
    try {
      const created = await api.createPlan({
        name: addForm.name.trim(),
        price: parseFloat(addForm.price),
        durationDays: parseInt(addForm.durationDays, 10),
        description: addForm.description.trim()
      });
      setAlertMsg({ type: 'success', text: `Plan "${created.name}" created successfully!` });
      setShowAddModal(false);
      setAddForm({ name: '', price: '', durationDays: '30', description: '' });
      await fetchPlans();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // Open Edit Modal
  const openEditModal = (plan) => {
    setEditingPlan(plan);
    setEditForm({
      name: plan.name || '',
      price: plan.price || '',
      durationDays: plan.durationDays || '30',
      description: plan.description || ''
    });
  };

  // Handle Edit Plan
  const handleEditPlan = async (e) => {
    e.preventDefault();
    if (!editForm.name || !editForm.price || !editForm.durationDays) {
      setAlertMsg({ type: 'error', text: 'Name, price, and duration are required.' });
      return;
    }

    setActionLoading(true);
    try {
      const updated = await api.updatePlan(editingPlan.id, {
        name: editForm.name.trim(),
        price: parseFloat(editForm.price),
        durationDays: parseInt(editForm.durationDays, 10),
        description: editForm.description.trim()
      });
      setAlertMsg({ type: 'success', text: `Plan "${updated.name}" updated successfully!` });
      setEditingPlan(null);
      await fetchPlans();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Delete Plan
  const handleDeletePlan = async () => {
    if (!deletingPlan) return;
    setActionLoading(true);
    try {
      await api.deletePlan(deletingPlan.id);
      setAlertMsg({ type: 'success', text: `Plan "${deletingPlan.name}" was deleted successfully.` });
      setDeletingPlan(null);
      await fetchPlans();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="main-content">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
            <span className="badge badge-admin">ADMIN PORTAL</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Role: {user?.role}</span>
          </div>
          <h1 className="page-title">Manage Subscription Plans</h1>
          <p className="page-subtitle">Add new pricing tiers, adjust terms, or remove discontinued plans</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          ➕ Add New Plan
        </button>
      </div>

      {/* Alert Banner */}
      {alertMsg.text && (
        <div className={`alert ${alertMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          <span>{alertMsg.text}</span>
          <button className="alert-close" onClick={() => setAlertMsg({ type: '', text: '' })}>×</button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <span className="stat-label">Total Active Plans</span>
          <span className="stat-val">{plans.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Admin Role Enforced</span>
          <span className="stat-val" style={{ fontSize: '1.25rem', color: 'var(--color-primary)' }}>JWT + Gateway</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Microservice Status</span>
          <span className="stat-val" style={{ fontSize: '1.25rem', color: '#10b981' }}>SUBSCRIPTION-SERVICE</span>
        </div>
      </div>

      {/* Plans List Table / Cards */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-text-muted)' }}>
          Loading plans from backend...
        </div>
      ) : plans.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3 className="empty-title">No Subscription Plans Found</h3>
          <p className="empty-desc">Create your first subscription tier to make it available for users.</p>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            Add New Plan
          </button>
        </div>
      ) : (
        <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>ID</th>
                <th>Plan Name</th>
                <th>Price</th>
                <th>Duration</th>
                <th>Description</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id}>
                  <td>
                    <span className="admin-plan-id">#{plan.id}</span>
                  </td>
                  <td>
                    <strong>{plan.name}</strong>
                  </td>
                  <td>
                    <span className="admin-plan-price">₹{plan.price}</span>
                  </td>
                  <td>
                    <span className="badge badge-duration">{plan.durationDays} Days</span>
                  </td>
                  <td style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', maxWidth: '300px' }}>
                    {plan.description || '—'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(plan)}
                        title="Edit Plan"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setDeletingPlan(plan)}
                        title="Delete Plan"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ============================================================== */}
      {/* 1. Add Plan Modal */}
      {/* ============================================================== */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">➕ Add New Subscription Plan</h3>
            <p className="modal-desc">Configure a new plan tier. Only administrators can publish plans.</p>

            <form onSubmit={handleAddPlan}>
              <div className="form-group">
                <label className="form-label">Plan Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Pro Monthly"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    placeholder="499.00"
                    value={addForm.price}
                    onChange={(e) => setAddForm({ ...addForm, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (Days)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="30"
                    value={addForm.durationDays}
                    onChange={(e) => setAddForm({ ...addForm, durationDays: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  style={{ resize: 'vertical', minHeight: '80px' }}
                  placeholder="Summary of plan benefits..."
                  value={addForm.description}
                  onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
                />
              </div>

              <div className="modal-actions" style={{ marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddModal(false)}
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Creating...' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. Edit Plan Modal */}
      {/* ============================================================== */}
      {editingPlan && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">✏️ Edit Subscription Plan #{editingPlan.id}</h3>
            <p className="modal-desc">Update pricing, duration, or details for this subscription plan.</p>

            <form onSubmit={handleEditPlan}>
              <div className="form-group">
                <label className="form-label">Plan Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (Days)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.durationDays}
                    onChange={(e) => setEditForm({ ...editForm, durationDays: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  style={{ resize: 'vertical', minHeight: '80px' }}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>

              <div className="modal-actions" style={{ marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingPlan(null)}
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. Delete Plan Modal */}
      {/* ============================================================== */}
      {deletingPlan && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title" style={{ color: 'var(--color-danger)' }}>🗑️ Delete Plan</h3>
            <p className="modal-desc">
              Are you sure you want to permanently delete plan <strong>"{deletingPlan.name}"</strong> (ID #{deletingPlan.id})?
              This action cannot be undone.
            </p>

            <div className="modal-actions" style={{ marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeletingPlan(null)}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeletePlan}
                disabled={actionLoading}
              >
                {actionLoading ? 'Deleting...' : 'Yes, Delete Plan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
