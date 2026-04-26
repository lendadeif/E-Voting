/**
 * admin.js — Admin-side logic
 * All API calls are stubbed. Replace stubs with real fetch() when backend is ready.
 */

'use strict';

/* ══════════════════════════════════════════════════════
   API STUBS
══════════════════════════════════════════════════════ */
const AdminAPI = {
  /* BACKEND: GET /api/v1/admin/elections */
  async getElections() { await delay(600); return []; },

  /* BACKEND: GET /api/v1/admin/elections/:id */
  async getElection(id) { await delay(500); return null; },

  /* BACKEND: POST /api/v1/admin/elections  { title, description, start_date, end_date } */
  async createElection(payload) { await delay(800); return { id: 'new-' + Date.now(), ...payload }; },

  /* BACKEND: PUT /api/v1/admin/elections/:id */
  async updateElection(id, payload) { await delay(700); return { id, ...payload }; },

  /* BACKEND: DELETE /api/v1/admin/elections/:id */
  async deleteElection(id) { await delay(600); return { success: true }; },

  /* BACKEND: GET /api/v1/admin/elections/:id/candidates */
  async getCandidates(electionId) { await delay(500); return []; },

  /* BACKEND: POST /api/v1/admin/elections/:id/candidates */
  async addCandidate(electionId, payload) { await delay(700); return { id: 'c-' + Date.now(), ...payload }; },

  /* BACKEND: DELETE /api/v1/admin/elections/:id/candidates/:cid */
  async removeCandidate(electionId, candidateId) { await delay(500); return { success: true }; },

  /* BACKEND: GET /api/v1/admin/stats */
  async getStats() { await delay(400); return { totalElections: 0, activeElections: 0, totalVotes: 0, totalStudents: 0 }; },
};

/* ══════════════════════════════════════════════════════
   ADMIN DASHBOARD
══════════════════════════════════════════════════════ */
async function initAdminDashboard() {
  await loadStats();
  await loadRecentElections();
}

async function loadStats() {
  try {
    const stats = await AdminAPI.getStats();
    const map = {
      statTotal:    stats.totalElections,
      statActive:   stats.activeElections,
      statVotes:    stats.totalVotes,
      statStudents: stats.totalStudents,
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val ?? 0;
    });
  } catch (err) {
    console.warn('Stats load failed:', err);
  }
}

async function loadRecentElections() {
  const tbody = document.getElementById('recentElectionsBody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);font-size:.85rem;">
    <span style="animation:pulse 1.5s infinite;display:inline-block;">⏳ جارٍ التحميل…</span></td></tr>`;

  try {
    const elections = await AdminAPI.getElections();
    renderElectionsTable(elections, tbody);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--danger);font-size:.85rem;">⚠️ تعذّر تحميل البيانات</td></tr>`;
  }
}

function renderElectionsTable(elections, tbody) {
  if (!tbody) return;
  if (!elections || elections.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="5">
        <div class="empty-state">
          <div class="empty-icon">🗳️</div>
          <h3>لا توجد انتخابات حتى الآن</h3>
          <p>ابدأ بإنشاء انتخاباتك الأولى من خلال صفحة إنشاء انتخاب.</p>
        </div>
      </td></tr>`;
    return;
  }
  tbody.innerHTML = elections.map(el => `
    <tr data-id="${el.id}">
      <td><strong>${escHtml(el.title || '—')}</strong></td>
      <td>${DateUtils.format(el.start_date)}</td>
      <td>${DateUtils.format(el.end_date)}</td>
      <td>${DateUtils.statusBadge(el.start_date, el.end_date)}</td>
      <td>
        <div class="table-actions">
          <a href="election-details.html?id=${el.id}" class="btn btn-outline btn-sm" title="عرض">
            <i class="fas fa-eye"></i>
          </a>
          <button class="btn btn-outline btn-sm btn-edit-election" data-id="${el.id}" title="تعديل">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-danger btn-sm btn-delete-election" data-id="${el.id}" title="حذف">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');

  /* Attach delete handlers */
  tbody.querySelectorAll('.btn-delete-election').forEach(btn => {
    btn.addEventListener('click', () => handleDeleteElection(btn.dataset.id, btn.closest('tr')));
  });
}

async function handleDeleteElection(id, rowEl) {
  confirmAction('هل تريد حذف هذا الانتخاب نهائياً؟', async () => {
    try {
      await AdminAPI.deleteElection(id);
      if (rowEl) {
        rowEl.style.opacity = '0';
        rowEl.style.transition = 'opacity .3s';
        setTimeout(() => rowEl.remove(), 300);
      }
      Toast.success('تم حذف الانتخاب بنجاح');
      loadStats();
    } catch (err) {
      Toast.error('تعذّر حذف الانتخاب');
    }
  });
}

/* ══════════════════════════════════════════════════════
   ADMIN ELECTIONS LIST PAGE
══════════════════════════════════════════════════════ */
async function initAdminElectionsList() {
  const tbody = document.getElementById('electionsTableBody');
  if (!tbody) return;

  try {
    const elections = await AdminAPI.getElections();
    renderElectionsTable(elections, tbody);
  } catch (err) {
    Toast.error('تعذّر تحميل قائمة الانتخابات');
  }
}

/* ══════════════════════════════════════════════════════
   CREATE ELECTION PAGE
══════════════════════════════════════════════════════ */
function initCreateElection() {
  const form = document.getElementById('createElectionForm');
  if (!form) return;

  /* Date validation — end must be after start */
  const startInput = document.getElementById('startDate');
  const endInput   = document.getElementById('endDate');

  if (startInput && endInput) {
    startInput.addEventListener('change', () => {
      endInput.min = startInput.value;
      if (endInput.value && endInput.value < startInput.value) {
        endInput.value = '';
      }
    });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validateCreateForm(form)) return;

    const submitBtn = form.querySelector('[type="submit"]');
    setLoading(submitBtn, true, 'جارٍ الإنشاء…');

    const payload = {
      title:       form.querySelector('#electionTitle').value.trim(),
      description: form.querySelector('#electionDesc').value.trim(),
      start_date:  form.querySelector('#startDate').value,
      end_date:    form.querySelector('#endDate').value,
    };

    try {
      const created = await AdminAPI.createElection(payload);
      Toast.success('تم إنشاء الانتخاب بنجاح ✅');
      setTimeout(() => {
        window.location.href = `election-details.html?id=${created.id}`;
      }, 1200);
    } catch (err) {
      Toast.error('حدث خطأ أثناء إنشاء الانتخاب. يُرجى المحاولة مرة أخرى.');
      setLoading(submitBtn, false, '<i class="fas fa-plus-circle"></i> إنشاء الانتخاب');
    }
  });
}

function validateCreateForm(form) {
  let valid = true;
  form.querySelectorAll('[required]').forEach(field => {
    if (!field.value.trim()) {
      field.classList.add('error');
      valid = false;
    } else {
      field.classList.remove('error');
    }
    field.addEventListener('input', () => field.classList.remove('error'), { once: true });
  });
  if (!valid) Toast.warning('الرجاء ملء جميع الحقول المطلوبة');
  return valid;
}

/* ══════════════════════════════════════════════════════
   ADMIN ELECTION DETAILS
══════════════════════════════════════════════════════ */
async function initAdminElectionDetails() {
  const electionId = new URLSearchParams(window.location.search).get('id');
  if (!electionId) return;

  try {
    const [election, candidates] = await Promise.all([
      AdminAPI.getElection(electionId),
      AdminAPI.getCandidates(electionId),
    ]);

    if (election) {
      populateElectionInfo(election);
    }
    renderCandidatesAdmin(candidates, electionId);
  } catch (err) {
    Toast.error('تعذّر تحميل بيانات الانتخاب');
  }

  /* Add candidate form */
  const addCandidateForm = document.getElementById('addCandidateForm');
  if (addCandidateForm) {
    addCandidateForm.addEventListener('submit', async e => {
      e.preventDefault();
      const nameInput = document.getElementById('candidateName');
      const deptInput = document.getElementById('candidateDept');
      const submitBtn = addCandidateForm.querySelector('[type="submit"]');

      if (!nameInput.value.trim()) {
        nameInput.classList.add('error');
        Toast.warning('أدخل اسم المرشح');
        return;
      }
      setLoading(submitBtn, true, 'جارٍ الإضافة…');

      try {
        const c = await AdminAPI.addCandidate(electionId, {
          name:       nameInput.value.trim(),
          department: deptInput ? deptInput.value.trim() : '',
        });
        Toast.success('تم إضافة المرشح بنجاح');
        Modal.close('addCandidateModal');
        addCandidateForm.reset();
        /* Refresh candidates list */
        const updated = await AdminAPI.getCandidates(electionId);
        renderCandidatesAdmin(updated, electionId);
      } catch (err) {
        Toast.error('تعذّر إضافة المرشح');
      } finally {
        setLoading(submitBtn, false, '<i class="fas fa-plus"></i> إضافة المرشح');
      }
    });
  }
}

function populateElectionInfo(election) {
  const fields = {
    electionTitleDisplay: election.title,
    electionDescDisplay:  election.description,
    electionStartDisplay: DateUtils.format(election.start_date),
    electionEndDisplay:   DateUtils.format(election.end_date),
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '—';
  });

  const statusEl = document.getElementById('electionStatusDisplay');
  if (statusEl) statusEl.innerHTML = DateUtils.statusBadge(election.start_date, election.end_date);

  /* Page title */
  const pageTitle = document.getElementById('pageTitleText');
  if (pageTitle) pageTitle.textContent = election.title || 'تفاصيل الانتخاب';
}

function renderCandidatesAdmin(candidates, electionId) {
  const list = document.getElementById('candidatesList');
  if (!list) return;

  if (!candidates || candidates.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">👤</div>
        <h3>لا يوجد مرشحون</h3>
        <p>أضف مرشحين باستخدام الزر أعلاه.</p>
      </div>`;
    return;
  }

  list.innerHTML = candidates.map(c => `
    <div class="candidate-card animate-fade" data-id="${c.id}" style="text-align:right;display:flex;align-items:center;gap:12px;padding:14px 16px;">
      <div class="candidate-avatar" style="margin:0;flex-shrink:0;">
        ${c.photo ? `<img src="${c.photo}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">` : '<i class="fas fa-user"></i>'}
      </div>
      <div style="flex:1;">
        <h4 style="margin-bottom:2px;">${escHtml(c.name)}</h4>
        <p style="font-size:.78rem;">${escHtml(c.department || '—')}</p>
      </div>
      <button class="btn btn-danger btn-sm btn-remove-candidate" data-cid="${c.id}" title="حذف المرشح">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `).join('');

  list.querySelectorAll('.btn-remove-candidate').forEach(btn => {
    btn.addEventListener('click', () => {
      confirmAction('حذف هذا المرشح نهائياً؟', async () => {
        try {
          await AdminAPI.removeCandidate(electionId, btn.dataset.cid);
          Toast.success('تم حذف المرشح');
          btn.closest('[data-id]').remove();
        } catch { Toast.error('تعذّر حذف المرشح'); }
      });
    });
  });
}

/* ══════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════ */
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
function escHtml(str = '') {
  const d = document.createElement('div'); d.textContent = str; return d.innerHTML;
}
function setLoading(btn, state, label) {
  if (!btn) return;
  btn.disabled = state;
  btn.innerHTML = state ? `<span class="spinner"></span> ${label}` : label;
}

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  const page = window.location.pathname.split('/').pop();
  if (page === 'dashboard.html')       initAdminDashboard();
  if (page === 'elections.html')       initAdminElectionsList();
  if (page === 'create-election.html') initCreateElection();
  if (page === 'election-details.html') initAdminElectionDetails();
});