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
  getCaseMessages: (caseCode, pin) =>
    request(`/reports/${encodeURIComponent(caseCode)}/messages`, {
      method: 'GET',
      headers: pin ? { 'X-Case-Pin': pin } : {},
    }),
  sendCaseMessage: (caseCode, pin, message_body) =>
    request(`/reports/${encodeURIComponent(caseCode)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ pin, message_body }),
    }),
  getSafetyPlan: (caseCode, pin) =>
    request(`/reports/${encodeURIComponent(caseCode)}/safety-plan`, {
      method: 'GET',
      headers: pin ? { 'X-Case-Pin': pin } : {},
    }),
  saveSafetyPlan: (caseCode, pin, plan) =>
    request(`/reports/${encodeURIComponent(caseCode)}/safety-plan`, {
      method: 'PUT',
      body: JSON.stringify({ pin, ...plan }),
    }),
  uploadEvidence: async (caseCode, pin, file) => {
    const formData = new FormData();
    formData.append('case_code', caseCode);
    formData.append('pin', pin);
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/evidence/upload`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
    return data;
  },
  responderLogin: (email, password) =>
    request('/responder/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  responderMe: (token) =>
    request('/responder/me', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  responderQueue: (token, params = '') =>
    request(`/responder/queue${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  responderCase: (token, caseCode) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  responderSendMessage: (token, caseCode, message_body, is_internal_note = false) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ message_body, is_internal_note }),
    }),
  responderUpdateStatus: (token, caseCode, payload) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  responderCreateReferral: (token, caseCode, payload) =>
    request(`/responder/reports/${encodeURIComponent(caseCode)}/referrals`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  responderOrganizations: (token) =>
    request('/responder/organizations', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  responderCreateStaff: (token, payload) =>
    request('/responder/staff', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
};
