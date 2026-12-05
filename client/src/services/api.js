const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const err = new Error(data?.error || 'Request failed');
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getQuickDial: (params = '') => request(`/sos/quick-dial${params}`),
  createSosBeacon: (payload) =>
    request('/sos/beacon', { method: 'POST', body: JSON.stringify(payload) }),
  getSosBeacon: (token) => request(`/sos/beacon/${encodeURIComponent(token)}`),
  revokeSosBeacon: (token) =>
    request(`/sos/beacon/${encodeURIComponent(token)}`, { method: 'DELETE' }),
  getResources: (params = '') => request(`/resources${params}`),
  getNearestResources: (lat, lng, limit = 10) =>
    request(`/resources/nearest?lat=${lat}&lng=${lng}&limit=${limit}`),
  getGuides: (lang = 'both') => request(`/guides?lang=${lang}`),
  submitReport: (payload) =>
    request('/reports', { method: 'POST', body: JSON.stringify(payload) }),
  lookupCase: (case_code, pin) =>
    request('/reports/lookup', {
      method: 'POST',
      body: JSON.stringify({ case_code, pin }),
    }),
};
