const BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, form, signal } = {}) {
  const headers = {};
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload, credentials: 'include', signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // An expired session anywhere in the app sends the user back to login (except the login call itself).
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/me')) {
      window.dispatchEvent(new Event('sts:unauthorized'));
    }
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data?.details);
  }
  return data;
}

const qs = (params = {}) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && v !== 'all' && s.set(k, v));
  const out = s.toString();
  return out ? `?${out}` : '';
};

export const api = {
  // auth
  me: () => request('/auth/me'),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => request(`/auth/reset-password/${token}`, { method: 'POST', body: { password } }),

  // users
  admins: () => request('/users/admins'),
  users: (params) => request(`/users${qs(params)}`),
  updateUser: (id, body) => request(`/users/${id}`, { method: 'PATCH', body }),
  updateProfile: (body) => request('/users/me', { method: 'PATCH', body }),
  changePassword: (body) => request('/users/me/password', { method: 'PATCH', body }),

  // tickets
  tickets: (params, signal) => request(`/tickets${qs(params)}`, { signal }),
  ticketStats: () => request('/tickets/stats'),
  ticket: (id, signal) => request(`/tickets/${id}`, { signal }),
  createTicket: (form) => request('/tickets', { method: 'POST', form }),
  updateTicket: (id, body) => request(`/tickets/${id}`, { method: 'PATCH', body }),
  deleteTicket: (id) => request(`/tickets/${id}`, { method: 'DELETE' }),
  addComment: (id, form) => request(`/tickets/${id}/comments`, { method: 'POST', form }),
  attachmentUrl: (ticketId, filename, download) =>
    `${BASE}/tickets/${ticketId}/attachments/${filename}${download ? '?download=1' : ''}`,

  // notifications
  notifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' }),
};
