const API_URL = (import.meta.env.VITE_API_URL || import.meta.env.REACT_APP_API_URL || 'http://localhost:3001/api')
  .replace(/\/$/, '');
const API_ORIGIN = API_URL.replace(/\/api$/, '');

const TOKEN_KEY = 'sv.token';
const ADMIN_TOKEN_KEY = 'sv.adminToken';

export const tokens = {
  get couple() { return safeGet(TOKEN_KEY); },
  set couple(v) { safeSet(TOKEN_KEY, v); },
  get admin() { return safeGet(ADMIN_TOKEN_KEY); },
  set admin(v) { safeSet(ADMIN_TOKEN_KEY, v); },
};

function safeGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeSet(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch { /* private mode */ }
}

export class ApiError extends Error {
  constructor(status, message, code, errors) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors || [];
  }
}

/**
 * fetch wrapper. Never redirects on its own - callers decide what to do with a 401,
 * so a wrong login code shows a message instead of reloading the page.
 */
async function request(method, path, { body, form, auth = 'couple', signal } = {}) {
  const headers = {};
  const token = auth === 'admin' ? tokens.admin : auth === 'couple' ? tokens.couple : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(API_URL + path, { method, headers, body: payload, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'network', 'NETWORK');
  }
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  if (!res.ok || json?.success === false) {
    throw new ApiError(res.status, json?.message || res.statusText, json?.code, json?.errors);
  }
  return json;
}

export const photoSrc = (photoUrl) => {
  if (!photoUrl) return null;
  if (/^https?:/.test(photoUrl)) return photoUrl;
  return API_ORIGIN + photoUrl;
};

const toForm = (fields, file) => {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, v);
  });
  if (file) form.append('photo', file, file.name || 'photo.jpg');
  return form;
};

export const api = {
  status: () => request('GET', '/status', { auth: null }),
  results: () => request('GET', '/results', { auth: null }),

  coupleLogin: (loginCode) => request('POST', '/auth/couple/login', { body: { loginCode }, auth: null }),
  adminLogin: (password) => request('POST', '/auth/admin/login', { body: { password }, auth: null }),

  register: (fields, file) => request('POST', '/register', { form: toForm(fields, file), auth: null }),
  me: () => request('GET', '/me'),
  updateMe: (fields) => request('PUT', '/me', { body: fields }),
  uploadMyPhoto: (file) => request('POST', '/me/photo', { form: toForm({}, file) }),

  awards: () => request('GET', '/awards'),
  saveAwards: (picks) => request('PUT', '/awards', { body: { picks } }),
  trashTalk: () => request('GET', '/trash-talk'),
  sendTrashTalk: (body) => request('POST', '/trash-talk', { body }),

  voting: () => request('GET', '/voting'),
  submitBallot: (ballot) => request('POST', '/voting/ballot', { body: ballot }),

  admin: {
    entries: () => request('GET', '/admin/entries', { auth: 'admin' }),
    createEntry: (fields, file) => request('POST', '/admin/entries', { form: toForm(fields, file), auth: 'admin' }),
    updateEntry: (id, fields) => request('PUT', `/admin/entries/${id}`, { body: fields, auth: 'admin' }),
    deleteEntry: (id) => request('DELETE', `/admin/entries/${id}`, { auth: 'admin' }),
    uploadPhoto: (id, file) => request('POST', `/admin/entries/${id}/photo`, { form: toForm({}, file), auth: 'admin' }),
    regenerateCode: (id) => request('POST', `/admin/entries/${id}/regenerate-code`, { auth: 'admin' }),
    shuffleNumbers: () => request('POST', '/admin/entries/shuffle-numbers', { auth: 'admin' }),
    results: () => request('GET', '/admin/results', { auth: 'admin' }),
    comments: () => request('GET', '/admin/comments', { auth: 'admin' }),
    settings: () => request('GET', '/admin/settings', { auth: 'admin' }),
    updateSettings: (data) => request('PUT', '/admin/settings', { body: data, auth: 'admin' }),
    activities: () => request('GET', '/admin/activities?limit=150', { auth: 'admin' }),
    awards: () => request('GET', '/admin/awards', { auth: 'admin' }),
    trashTalk: () => request('GET', '/admin/trash-talk', { auth: 'admin' }),
    deleteTrashTalk: (id) => request('DELETE', `/admin/trash-talk/${id}`, { auth: 'admin' }),
  },
};

export default api;
