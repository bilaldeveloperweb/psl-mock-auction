function getToken() {
  return localStorage.getItem('psl_token');
}

function getUser() {
  try {
    const raw = localStorage.getItem('psl_user');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveAuth(token, user) {
  localStorage.setItem('psl_token', token);
  localStorage.setItem('psl_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('psl_token');
  localStorage.removeItem('psl_user');
}

function logout() {
  clearAuth();
  window.location.href = 'index.html';
}

function requireLogin() {
  if (!getToken() || !getUser()) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

function requireRole(role) {
  const user = getUser();
  if (!user || user.role !== role) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (res.status === 401) {
    clearAuth();
    window.location.href = 'index.html';
    throw new Error('UNAUTHORIZED');
  }
  return res;
}
