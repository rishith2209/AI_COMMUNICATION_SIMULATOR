/* ============================================
   api.js — Shared API utilities
   ============================================ */

const API_BASE = 'http://localhost:5000/api';

/* ── Auth Helpers ───────────────────────────── */
function getToken()  { return localStorage.getItem('authToken'); }
function getUser()   { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; }
function setAuth(token, user) {
  localStorage.setItem('authToken', token);
  localStorage.setItem('user', JSON.stringify(user));
}
function clearAuth() { localStorage.removeItem('authToken'); localStorage.removeItem('user'); }
function requireAuth() {
  if (!getToken()) { window.location.href = '/index.html'; return false; }
  return true;
}
function redirectIfLoggedIn() {
  if (getToken()) { window.location.href = '/dashboard.html'; }
}

/* ── Core Request ───────────────────────────── */
async function apiRequest(endpoint, method = 'GET', body = null, auth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && getToken()) headers['Authorization'] = `Bearer ${getToken()}`;
  const cfg = { method, headers };
  if (body) cfg.body = JSON.stringify(body);
  const res  = await fetch(`${API_BASE}${endpoint}`, cfg);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || 'Request failed');
  return data;
}

/* ── Auth API ───────────────────────────────── */
async function apiRegister(payload)  { return apiRequest('/auth/register', 'POST', payload, false); }
async function apiLogin(payload)     { return apiRequest('/auth/login',    'POST', payload, false); }
async function apiGetMe()            { return apiRequest('/auth/me'); }

/* ── Chat API ───────────────────────────────── */
async function apiChat(message, conversationId, rpOptions = null) {
  const payload = { message, conversationId };
  if (rpOptions) {
    Object.assign(payload, rpOptions);
  }
  return apiRequest('/chat', 'POST', payload);
}

/* ── Profile API ────────────────────────────── */
async function apiGetProfile()              { return apiRequest('/profile'); }
async function apiGetConversations(page=1)  { return apiRequest(`/profile/conversations?page=${page}&limit=10`); }
async function apiGetScores()               { return apiRequest('/profile/scores'); }

/* ── Roleplay API ───────────────────────────── */
async function apiRoleplayStart(scenario)              { return apiRequest('/roleplay/start', 'POST', { scenario }); }
async function apiRoleplayReply(conversationId, message) { return apiRequest('/roleplay/reply', 'POST', { conversationId, message }); }

/* ── Movie API ──────────────────────────────── */
async function apiGetScenes()                  { return apiRequest('/movie/scenes'); }
async function apiGetScene(id)                 { return apiRequest(`/movie/scene/${id}`); }
async function apiMovieStart(sceneId, userRole){ return apiRequest('/movie/start', 'POST', { sceneId, userRole }); }
async function apiMovieEvaluate(payload)       { return apiRequest('/movie/evaluate', 'POST', payload); }

/* ── Toast Notifications ────────────────────── */
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${message}</span><button onclick="this.parentElement.remove()">✕</button>`;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3500);
}

/* ── UI Helpers ─────────────────────────────── */
function setLoading(btn, loading) {
  if (loading) {
    btn.dataset.origText = btn.innerHTML;
    btn.innerHTML = '<span class="spinner"></span>';
    btn.disabled = true;
  } else {
    btn.innerHTML = btn.dataset.origText || btn.innerHTML;
    btn.disabled = false;
  }
}

function formatTime(date) {
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function timeAgo(date) {
  const d = new Date(date), now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60)   return 'just now';
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return d.toLocaleDateString();
}

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

/* ── Sidebar init (shared) ──────────────────── */
function initSidebar() {
  const user = getUser();
  if (!user) return;
  const nameEl = document.getElementById('sidebar-user-name');
  const rankEl = document.getElementById('sidebar-user-rank');
  const avatarEl = document.getElementById('sidebar-avatar');
  if (nameEl) nameEl.textContent = user.name || user.username || 'User';
  if (rankEl) rankEl.textContent = user.rank || '🌱 Seeds';
  if (avatarEl) avatarEl.textContent = (user.name || 'U')[0].toUpperCase();
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.href === window.location.href) link.classList.add('active');
  });
}

function logout() {
  clearAuth();
  window.location.href = '/index.html';
}
