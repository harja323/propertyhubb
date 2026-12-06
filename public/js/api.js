const API_BASE = '';
function getToken() { return localStorage.getItem('token'); }
function getUser() { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) { return null; } }
function setAuth(token, user) { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); }
function clearAuth() { localStorage.removeItem('token'); localStorage.removeItem('user'); }
async function apiFetch(path, options) {
  options = options || {};
  const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(API_BASE + path, Object.assign({}, options, { headers: headers }));
  const data = await res.json().catch(function () { return {}; });
  if (res.status === 401) {
    if (window.location.pathname !== '/login.html') {
      clearAuth();
      window.location.href = '/login.html';
      throw new Error('Session expired');
    }
    throw new Error(data.message || 'Email atau password salah');
  }
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
function requireAuth() {
  if (!getToken()) { window.location.href = '/login.html'; return false; }
  return true;
}
