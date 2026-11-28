const BASE_URL = 'http://localhost:8084';

export const getStoredToken = () => localStorage.getItem('token');
export const setStoredToken = (token) => localStorage.setItem('token', token);
export const removeStoredToken = () => localStorage.removeItem('token');

export async function apiRequest(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers
    });
  } catch (err) {
    throw new Error('Unable to reach API Gateway at http://localhost:8084. Ensure backend microservices are running.');
  }

  if (response.status === 401) {
    removeStoredToken();
    window.dispatchEvent(new Event('auth-unauthorized'));
    let errorMsg = 'Unauthorized: invalid or expired session';
    try {
      const data = await response.json();
      if (data && (data.error || data.message)) {
        errorMsg = data.error || data.message;
      }
    } catch (_) {}
    throw new Error(errorMsg);
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (data && typeof data === 'object') {
      message = data.message || data.error || message;
    } else if (typeof data === 'string' && data.length > 0) {
      message = data;
    }
    throw new Error(message);
  }

  return data;
}

export const api = {
  // Auth
  register: (username, email, password) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password })
    }),

  login: (username, password) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    }),

  getMe: () => apiRequest('/api/users/me'),

  // Plans
  getPlans: () => apiRequest('/api/plans'),

  createPlan: (plan) =>
    apiRequest('/api/plans', {
      method: 'POST',
      body: JSON.stringify(plan)
    }),

  updatePlan: (id, plan) =>
    apiRequest(`/api/plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(plan)
    }),

  deletePlan: (id) =>
    apiRequest(`/api/plans/${id}`, {
      method: 'DELETE'
    }),

  // Subscriptions
  subscribe: (planId) =>
    apiRequest('/api/subscriptions', {
      method: 'POST',
      body: JSON.stringify({ planId })
    }),

  getMySubscriptions: () => apiRequest('/api/subscriptions/me'),

  getSubscriptionStatus: (id) => apiRequest(`/api/subscriptions/${id}/status`),

  renewSubscription: (id) =>
    apiRequest(`/api/subscriptions/${id}/renew`, {
      method: 'PUT'
    }),

  cancelSubscription: (id) =>
    apiRequest(`/api/subscriptions/${id}/cancel`, {
      method: 'PUT'
    })
};
