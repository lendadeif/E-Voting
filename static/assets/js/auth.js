/**
 * auth.js — Authentication logic placeholder
 * Connect to Flask backend by replacing the mock handlers with real fetch() calls
 */

'use strict';

const Auth = {
  /* ── Session keys ── */
  KEYS: {
    token:    'edu_vote_token',
    role:     'edu_vote_role',
    userId:   'edu_vote_uid',
    userName: 'edu_vote_name',
  },

  /* ── Save session ── */
  saveSession(data) {
    localStorage.setItem(this.KEYS.token,    data.token    || '');
    localStorage.setItem(this.KEYS.role,     data.role     || '');
    localStorage.setItem(this.KEYS.userId,   data.userId   || '');
    localStorage.setItem(this.KEYS.userName, data.userName || '');
  },

  /* ── Get session ── */
  getSession() {
    return {
      token:    localStorage.getItem(this.KEYS.token),
      role:     localStorage.getItem(this.KEYS.role),
      userId:   localStorage.getItem(this.KEYS.userId),
      userName: localStorage.getItem(this.KEYS.userName),
    };
  },

  /* ── Is logged in ── */
  isLoggedIn() {
    return !!localStorage.getItem(this.KEYS.token);
  },

  /* ── Logout ── */
  logout() {
    Object.values(this.KEYS).forEach(k => localStorage.removeItem(k));
    window.location.href = '/';
  },

  /* ── Guard: redirect if not logged in ── */
  requireAuth(requiredRole) {
    const session = this.getSession();
    if (!session.token) {
      window.location.href = '/';
      return false;
    }
    if (requiredRole && session.role !== requiredRole) {
      window.location.href = '/';
      return false;
    }
    return true;
  },

  /**
   * login(universityId, nationalId)
   * ─────────────────────────────────────────────────────────────────────────
   * BACKEND INTEGRATION POINT:
   *   Replace the mock logic below with a real API call:
   *
   *   const res = await fetch(`${APP_CONFIG.apiBase}/auth/login`, {
   *     method: 'POST',
   *     headers: { 'Content-Type': 'application/json' },
   *     body: JSON.stringify({ university_id: universityId, national_id: nationalId }),
   *   });
   *   const data = await res.json();
   *   if (!res.ok) throw new Error(data.message || 'Login failed');
   *   this.saveSession({ token: data.token, role: data.role, userId: data.user_id, userName: data.name });
   *   return data;
   * ─────────────────────────────────────────────────────────────────────────
   */
async login(universityId, nationalId) {
  const res = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      university_id: universityId,
      national_id: nationalId
    })
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Login failed');
  }

  this.saveSession({
    token: data.token,
    role: data.role,
    userId: data.user_id,
    userName: data.name
  });

  return data;
}


};

/* ══════════════════════════════════════════════════════
   LOGIN PAGE HANDLER
══════════════════════════════════════════════════════ */
function initLoginPage() {
  const form    = document.getElementById('loginForm');
  const uniId   = document.getElementById('universityId');
  const natId   = document.getElementById('nationalId');
  const loginBtn = document.getElementById('loginBtn');
  const errMsg  = document.getElementById('loginError');

  if (!form) return;

  /* Redirect if already logged in */
  if (Auth.isLoggedIn()) {
    const role = Auth.getSession().role;
    redirectByRole(role);
    return;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    setLoading(true);
    if (errMsg) errMsg.style.display = 'none';

    try {
      const data = await Auth.login(uniId.value.trim(), natId.value.trim());
      redirectByRole(data.role);
    } catch (err) {
      if (errMsg) {
        errMsg.textContent = err.message;
        errMsg.style.display = 'flex';
      }
      if (uniId) uniId.classList.add('error');
    } finally {
      setLoading(false);
    }
  });

  /* Clear error on input */
  [uniId, natId].forEach(inp => {
    if (inp) inp.addEventListener('input', () => {
      if (errMsg) errMsg.style.display = 'none';
      inp.classList.remove('error');
    });
  });

  function setLoading(state) {
    if (!loginBtn) return;
    loginBtn.disabled = state;
    loginBtn.innerHTML = state
      ? '<span class="spinner"></span> جارٍ التحقق…'
      : '<i class="fas fa-sign-in-alt"></i> تسجيل الدخول';
  }

  function redirectByRole(role) {
  if (role === 'admin') {
    window.location.href = '/admin/dashboard';
  } else {
    window.location.href = '/student/dashboard';
  }
  }
}

/* ── Logout buttons ── */


function initLogoutButtons() {
  document.querySelectorAll('[data-action="logout"]').forEach(btn => {
    btn.addEventListener('click', () => Auth.logout());
  });
}

/* ── Inject username into topbar / sidebar ── */
function injectUserInfo() {
  const session = Auth.getSession();
  document.querySelectorAll('[data-user-name]').forEach(el => {
    el.textContent = session.userName || 'المستخدم';
  });
  document.querySelectorAll('[data-user-role]').forEach(el => {
    el.textContent = session.role === 'admin' ? 'مسؤول النظام' : 'طالب';
  });
  document.querySelectorAll('[data-user-initial]').forEach(el => {
    el.textContent = (session.userName || 'م')[0];
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initLoginPage();
  initLogoutButtons();
  injectUserInfo();
});