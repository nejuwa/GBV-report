const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const { token, ...fetchOptions } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers: {
      ...(fetchOptions.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(fetchOptions.headers || {}),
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
  sendCaseMessage: (case_code, pin, message_body) =>
    request(`/reports/${encodeURIComponent(case_code)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ pin, message_body }),
    }),
  unlockSafetyPlan: (case_code, pin) =>
    request(`/reports/${encodeURIComponent(case_code)}/safety-plan/unlock`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),
  saveSafetyPlan: (case_code, pin, encrypted_payload, encryption_iv) =>
    request(`/reports/${encodeURIComponent(case_code)}/safety-plan`, {
      method: 'PUT',
      body: JSON.stringify({ pin, encrypted_payload, encryption_iv }),
    }),
  responderLogin: (email, password) =>
    request('/responder/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  responderMe: (token) => request('/responder/me', { token }),
  responderQueue: (token, params = '') =>
    request(`/responder/queue${params}`, { token }),
  responderCase: (token, caseCode) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}`, { token }),
  responderSendMessage: (token, caseCode, message_body, is_internal_note = false) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}/messages`, {
      method: 'POST',
      token,
      body: JSON.stringify({ message_body, is_internal_note }),
    }),
  responderUpdateStatus: (token, caseCode, payload) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}/status`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(payload),
    }),
  responderCreateReferral: (token, caseCode, payload) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}/referrals`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    }),
  responderOrganizations: (token) => request('/responder/organizations', { token }),
};
