const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 204) {
    return null;
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    const message =
      data?.message ||
      (data?.errors ? Object.values(data.errors).flat().join(' ') : null) ||
      `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  forgotPassword: (mobileNumber) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber }),
    }),
};

export const customerApi = {
  getProfile: () => request('/customer/profile'),
  getLoyaltyCard: () => request('/customer/loyalty-card'),
  getQr: () => request('/customer/qr'),
  getBookings: () => request('/customer/bookings'),
  getBookingById: (id) => request(`/customer/bookings/${id}`),
  submitBooking: (payload) =>
    request('/customer/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  verifyQrOwnership: (token) =>
    request(`/customer/qr-verify/${encodeURIComponent(token)}`),
};

export const adminApi = {
  getDashboard: () => request('/admin/dashboard'),
  getCustomers: (search = '') =>
    request(`/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getCustomerById: (id) => request(`/admin/customers/${id}`),
  lookupCustomerByQr: (input) =>
    request(`/admin/customers/by-qr?input=${encodeURIComponent(input)}`),
  toggleCustomerActive: (id) =>
    request(`/admin/customers/${id}/toggle-active`, { method: 'POST' }),
  resetCustomerPassword: (id, payload) =>
    request(`/admin/customers/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPasswordResets: () => request('/admin/password-resets'),
  createAdmin: (payload) =>
    request('/admin/admins', { method: 'POST', body: JSON.stringify(payload) }),
  getBookings: ({ status = '', search = '', customerId = '', fromDate = '', toDate = '' } = {}) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    if (customerId) params.set('customerId', String(customerId));
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    const qs = params.toString();
    return request(`/admin/bookings${qs ? `?${qs}` : ''}`);
  },
  getBookingById: (id) => request(`/admin/bookings/${id}`),
  createBooking: (payload) =>
    request('/admin/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  approveBooking: (id, payload = {}) =>
    request(`/admin/bookings/${id}/approve`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  rejectBooking: (id, payload = {}) =>
    request(`/admin/bookings/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateBookingStatus: (id, statusOrPayload) => {
    const body =
      typeof statusOrPayload === 'string'
        ? { status: statusOrPayload }
        : statusOrPayload;
    return request(`/admin/bookings/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  verifyBooking: (id, payload = {}) =>
    request(`/admin/bookings/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getStamps: () => request('/admin/stamps'),
  reverseStamp: (id, payload) =>
    request(`/admin/stamps/${id}/reverse`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getRewards: (status = '') =>
    request(`/admin/rewards${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  redeemReward: (id) =>
    request(`/admin/rewards/${id}/redeem`, { method: 'PUT' }),
  getAuditLogs: () => request('/admin/audit-logs'),
};
