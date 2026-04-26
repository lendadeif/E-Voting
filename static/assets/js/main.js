/**
 * main.js — Shared utility functions for Damietta University E-Voting System
 * All functions are prefixed or namespaced for future backend integration
 */

'use strict';

/* ── App Config (replace with real API base when backend is ready) ── */
const APP_CONFIG = {
  apiBase:    '/api/v1',
  appName:    'نظام الانتخابات الإلكترونية',
  university: 'جامعة دمياط',
  version:    '1.0.0',
};

/* ══════════════════════════════════════════════════════
   SIDEBAR TOGGLE
══════════════════════════════════════════════════════ */
function initSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebarOverlay');
  const toggleBtn = document.getElementById('sidebarToggle');

  if (!sidebar) return;

  function openSidebar() {
    sidebar.classList.add('open');
    if (overlay) overlay.classList.remove('hidden');
  }
  function closeSidebar() {
    sidebar.classList.remove('open');
    if (overlay) overlay.classList.add('hidden');
  }

  if (toggleBtn) toggleBtn.addEventListener('click', openSidebar);
  if (overlay)   overlay.addEventListener('click', closeSidebar);
}

/* ══════════════════════════════════════════════════════
   ACTIVE NAV ITEM
══════════════════════════════════════════════════════ */
function setActiveNav() {
  const currentPath = window.location.pathname.split('/').pop();
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    if (item.dataset.page === currentPath) {
      item.classList.add('active');
    }
  });
}

/* ══════════════════════════════════════════════════════
   MODAL HELPERS
══════════════════════════════════════════════════════ */
const Modal = {
  open(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  },
  close(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  },
  closeAll() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
  },
};

function initModals() {
  /* Close on overlay click */
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) Modal.closeAll();
    });
  });
  /* Close buttons */
  document.querySelectorAll('[data-modal-close]').forEach(btn => {
    btn.addEventListener('click', () => Modal.closeAll());
  });
  /* Open buttons */
  document.querySelectorAll('[data-modal-open]').forEach(btn => {
    btn.addEventListener('click', () => Modal.open(btn.dataset.modalOpen));
  });
}

/* ══════════════════════════════════════════════════════
   TOAST NOTIFICATIONS
══════════════════════════════════════════════════════ */
const Toast = {
  container: null,

  init() {
    if (!document.getElementById('toastContainer')) {
      this.container = document.createElement('div');
      this.container.id = 'toastContainer';
      this.container.style.cssText = `
        position: fixed; bottom: 24px; left: 24px; z-index: 9999;
        display: flex; flex-direction: column; gap: 10px; pointer-events: none;
      `;
      document.body.appendChild(this.container);
    } else {
      this.container = document.getElementById('toastContainer');
    }
  },

  show(message, type = 'info', duration = 3500) {
    if (!this.container) this.init();
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const colors = {
      success: '#1a6b38', error: '#9b1d29', warning: '#7d5800', info: '#0a5580',
    };
    const bgs = {
      success: '#d1f5dc', error: '#fde8ea', warning: '#fff3cd', info: '#d0eeff',
    };

    const toast = document.createElement('div');
    toast.style.cssText = `
      background: ${bgs[type] || bgs.info};
      color: ${colors[type] || colors.info};
      border: 1px solid currentColor;
      padding: 12px 18px;
      border-radius: 10px;
      font-size: .88rem;
      font-family: 'Cairo', sans-serif;
      font-weight: 600;
      display: flex; align-items: center; gap: 10px;
      pointer-events: all;
      box-shadow: 0 4px 20px rgba(0,0,0,.12);
      animation: slideUp .3s ease;
      direction: rtl;
      max-width: 340px;
    `;
    toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    this.container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all .3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  success(msg) { this.show(msg, 'success'); },
  error(msg)   { this.show(msg, 'error'); },
  warning(msg) { this.show(msg, 'warning'); },
  info(msg)    { this.show(msg, 'info'); },
};

/* ══════════════════════════════════════════════════════
   DATE HELPERS
══════════════════════════════════════════════════════ */
const DateUtils = {
  format(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('ar-EG', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  },
  isActive(start, end) {
    const now = new Date();
    return new Date(start) <= now && now <= new Date(end);
  },
  isPending(start) {
    return new Date() < new Date(start);
  },
  isClosed(end) {
    return new Date() > new Date(end);
  },
  statusBadge(start, end) {
    if (this.isActive(start, end))  return '<span class="badge badge-active"><span class="badge-dot"></span> نشط</span>';
    if (this.isPending(start))       return '<span class="badge badge-pending">قادم</span>';
    return '<span class="badge badge-closed">منتهي</span>';
  },
};

/* ══════════════════════════════════════════════════════
   CONFIRM DIALOG
══════════════════════════════════════════════════════ */
function confirmAction(message, onConfirm) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position:fixed;inset:0;background:rgba(10,20,40,.5);
    backdrop-filter:blur(4px);z-index:10000;
    display:flex;align-items:center;justify-content:center;padding:20px;
  `;
  overlay.innerHTML = `
    <div style="background:#fff;border-radius:16px;padding:32px;max-width:380px;width:100%;
                box-shadow:0 8px 40px rgba(0,0,0,.2);text-align:center;font-family:'Cairo',sans-serif;direction:rtl;">
      <div style="font-size:2.5rem;margin-bottom:16px;">⚠️</div>
      <h3 style="font-size:1rem;color:#0f1e3a;margin-bottom:8px;">${message}</h3>
      <p style="font-size:.82rem;color:#8da0bb;margin-bottom:24px;">لا يمكن التراجع عن هذا الإجراء.</p>
      <div style="display:flex;gap:10px;justify-content:center;">
        <button id="confirmYes" style="padding:10px 28px;border-radius:8px;border:none;
          background:linear-gradient(135deg,#2456a4,#1a3a6b);color:#fff;font-size:.9rem;
          font-family:'Cairo',sans-serif;font-weight:600;cursor:pointer;">تأكيد</button>
        <button id="confirmNo" style="padding:10px 28px;border-radius:8px;
          border:1.5px solid #dce4ef;background:#fff;color:#5a6d8a;font-size:.9rem;
          font-family:'Cairo',sans-serif;font-weight:600;cursor:pointer;">إلغاء</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#confirmYes').addEventListener('click', () => {
    onConfirm(); overlay.remove();
  });
  overlay.querySelector('#confirmNo').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
}

/* ══════════════════════════════════════════════════════
   INIT ON DOM READY
══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  setActiveNav();
  initModals();
  Toast.init();
});