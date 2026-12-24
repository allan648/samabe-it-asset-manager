const BASE_URL = '/api';
const TOKEN_KEY = 'samabe_auth_token';

async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY) || '';
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  });

  if (res.status === 401 && !path.startsWith('/auth/login')) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('samabe_auth_user');
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const payload = await res.json();
      if (payload?.error) message = payload.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return res.json();
}

export const api = {
  // Auth
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () => request('/auth/me'),

  // Dashboard
  getDashboard: () => request('/dashboard'),
  activateTechnician: (id) => request(`/technicians/${id}/activate`, { method: 'PATCH' }),

  // Rooms & Storage
  getRooms: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.area) qs.set('area', params.area);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return request(`/rooms${query ? `?${query}` : ''}`);
  },
  getRoom: (id) => request(`/rooms/${encodeURIComponent(id)}`),
  createRoom: (data) => request('/rooms', { method: 'POST', body: JSON.stringify(data) }),
  updateRoom: (id, data) => request(`/rooms/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoom: (id) => request(`/rooms/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Devices
  getDevices: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.category) qs.set('category', params.category);
    if (params.area) qs.set('area', params.area);
    if (params.condition) qs.set('condition', params.condition);
    if (params.roomId) qs.set('roomId', params.roomId);
    const query = qs.toString();
    return request(`/devices${query ? `?${query}` : ''}`);
  },
  createDevice: (data) => request('/devices', { method: 'POST', body: JSON.stringify(data) }),
  updateDevice: (id, data) => request(`/devices/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleDeviceSync: (id) => request(`/devices/${id}/sync`, { method: 'PATCH' }),
  deleteDevice: (id) => request(`/devices/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return request(`/categories${query ? `?${query}` : ''}`);
  },
  createCategory: (data) => request('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  // Mutations
  getMutations: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return request(`/mutations${query ? `?${query}` : ''}`);
  },
  createMutation: (data) => request('/mutations', { method: 'POST', body: JSON.stringify(data) })
};
