/**
 * student.js — Student-side logic
 * All API calls are stubbed. Replace stubs with real fetch() when backend is ready.
 */

'use strict';

/* ══════════════════════════════════════════════════════
   API STUBS
   Replace each stub body with a real fetch() call.
══════════════════════════════════════════════════════ */
const StudentAPI = {
  /**
   * Get all elections available to this student.
   * BACKEND: GET /api/v1/elections
   */
  async getElections() {
    await delay(600);
    return []; /* backend will return array of election objects */
  },

  /**
   * Get a single election by id.
   * BACKEND: GET /api/v1/elections/:id
   */
  async getElection(id) {
    await delay(500);
    return null;
  },

  /**
   * Get candidates for an election.
   * BACKEND: GET /api/v1/elections/:id/candidates
   */
  async getCandidates(electionId) {
    await delay(500);
    return [];
  },

  /**
   * Cast a vote.
   * BACKEND: POST /api/v1/elections/:id/vote  { candidate_id }
   */
  async castVote(electionId, candidateId) {
    await delay(800);
    return { success: true };
  },

  /**
   * Check if student has already voted in an election.
   * BACKEND: GET /api/v1/elections/:id/my-vote
   */
  async hasVoted(electionId) {
    await delay(300);
    return false;
  },
};

/* ══════════════════════════════════════════════════════
   STUDENT DASHBOARD
══════════════════════════════════════════════════════ */
async function initStudentDashboard() {
  const grid = document.getElementById('electionsGrid');
  const emptyState = document.getElementById('emptyElections');

  if (!grid) return;

  showLoadingSkeleton(grid, 3);

  try {
    const elections = await StudentAPI.getElections();
    renderElectionCards(elections, grid, emptyState);
  } catch (err) {
    showError(grid, 'تعذّر تحميل الانتخابات. يُرجى المحاولة لاحقاً.');
  }
}

function renderElectionCards(elections, container, emptyEl) {
  container.innerHTML = '';
  if (!elections || elections.length === 0) {
    if (emptyEl) emptyEl.style.display = 'block';
    return;
  }
  elections.forEach(el => {
    const card = buildElectionCard(el);
    container.appendChild(card);
  });
}

function buildElectionCard(el) {
  const div = document.createElement('div');
  div.className = 'election-card animate-slide';
  div.innerHTML = `
    <div class="election-card-header">
      ${DateUtils.statusBadge(el.start_date, el.end_date)}
      <h3>${escHtml(el.title || 'انتخاب بدون عنوان')}</h3>
    </div>
    <div class="election-card-body">
      <p>${escHtml(el.description || 'لا يوجد وصف')}</p>
      <div class="election-meta">
        <span class="meta-item"><i class="far fa-calendar-alt"></i> ${DateUtils.format(el.start_date)}</span>
        <span class="meta-item"><i class="fas fa-users"></i> ${el.candidates_count ?? 0} مرشح</span>
      </div>
    </div>
    <div class="election-card-footer">
      <span class="text-muted" style="font-size:.78rem;color:var(--text-muted);">
        ينتهي: ${DateUtils.format(el.end_date)}
      </span>
      <a href="election-details.html?id=${el.id}" class="btn btn-primary btn-sm">
        عرض التفاصيل <i class="fas fa-arrow-left"></i>
      </a>
    </div>
  `;
  return div;
}

/* ══════════════════════════════════════════════════════
   ELECTION DETAILS (STUDENT)
══════════════════════════════════════════════════════ */
async function initElectionDetails() {
  const electionId = new URLSearchParams(window.location.search).get('id');
  if (!electionId) return;

  const titleEl     = document.getElementById('electionTitle');
  const descEl      = document.getElementById('electionDesc');
  const statusEl    = document.getElementById('electionStatus');
  const candidatesGrid = document.getElementById('candidatesGrid');
  const voteBtn     = document.getElementById('voteBtnMain');

  showLoadingSkeleton(candidatesGrid, 4);

  try {
    const [election, candidates, voted] = await Promise.all([
      StudentAPI.getElection(electionId),
      StudentAPI.getCandidates(electionId),
      StudentAPI.hasVoted(electionId),
    ]);

    /* ── populate election info ── */
    if (election) {
      if (titleEl)  titleEl.textContent  = election.title || '—';
      if (descEl)   descEl.textContent   = election.description || '—';
      if (statusEl) statusEl.innerHTML   = DateUtils.statusBadge(election.start_date, election.end_date);
      document.querySelectorAll('[data-election-start]').forEach(el => {
        el.textContent = DateUtils.format(election.start_date);
      });
      document.querySelectorAll('[data-election-end]').forEach(el => {
        el.textContent = DateUtils.format(election.end_date);
      });
    }

    /* ── populate candidates ── */
    if (candidatesGrid) {
      candidatesGrid.innerHTML = '';
      if (!candidates || candidates.length === 0) {
        candidatesGrid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1">
            <div class="empty-icon">🗳️</div>
            <h3>لا يوجد مرشحون بعد</h3>
            <p>لم يتم إضافة مرشحين لهذه الانتخابات حتى الآن.</p>
          </div>`;
      } else {
        candidates.forEach(c => candidatesGrid.appendChild(buildCandidateCard(c, voted)));
      }
    }

    /* ── vote button state ── */
    if (voteBtn) {
      if (voted) {
        voteBtn.disabled = true;
        voteBtn.innerHTML = '<i class="fas fa-check-circle"></i> لقد صوّتت بالفعل';
        voteBtn.classList.remove('btn-accent');
        voteBtn.classList.add('btn-outline');
      } else {
        voteBtn.addEventListener('click', () => handleVote(electionId, candidatesGrid, voteBtn));
      }
    }

  } catch (err) {
    showError(candidatesGrid, 'تعذّر تحميل بيانات الانتخاب.');
  }
}

function buildCandidateCard(candidate, voted) {
  const div = document.createElement('div');
  div.className = 'candidate-card';
  div.dataset.candidateId = candidate.id;
  div.innerHTML = `
    <div class="candidate-avatar">
      ${candidate.photo
        ? `<img src="${candidate.photo}" alt="${escHtml(candidate.name)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`
        : '<i class="fas fa-user"></i>'}
    </div>
    <h4>${escHtml(candidate.name || 'مرشح')}</h4>
    <p>${escHtml(candidate.department || '')}</p>
  `;
  if (!voted) {
    div.addEventListener('click', () => {
      document.querySelectorAll('.candidate-card').forEach(c => c.classList.remove('selected'));
      div.classList.add('selected');
    });
  }
  return div;
}

async function handleVote(electionId, grid, btn) {
  const selected = grid ? grid.querySelector('.candidate-card.selected') : null;
  if (!selected) {
    Toast.warning('الرجاء اختيار مرشح أولاً');
    return;
  }

  confirmAction('هل أنت متأكد من تأكيد تصويتك؟', async () => {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> جارٍ تسجيل التصويت…';
    try {
      await StudentAPI.castVote(electionId, selected.dataset.candidateId);
      Toast.success('تم تسجيل تصويتك بنجاح ✅');
      btn.innerHTML = '<i class="fas fa-check-circle"></i> تم التصويت';
      btn.classList.remove('btn-accent');
      btn.classList.add('btn-outline');
      document.querySelectorAll('.candidate-card').forEach(c => {
        c.style.pointerEvents = 'none';
        c.style.opacity = c.classList.contains('selected') ? '1' : '.5';
      });
    } catch (err) {
      Toast.error('حدث خطأ أثناء تسجيل تصويتك. يُرجى المحاولة مرة أخرى.');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-vote-yea"></i> تأكيد التصويت';
    }
  });
}

/* ══════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════ */
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function showLoadingSkeleton(container, count) {
  if (!container) return;
  container.innerHTML = Array.from({ length: count }, () => `
    <div style="background:#fff;border-radius:12px;border:1px solid #dce4ef;overflow:hidden;animation:pulse 1.5s infinite;">
      <div style="height:90px;background:linear-gradient(90deg,#e9eef5 25%,#f5f7fa 50%,#e9eef5 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;"></div>
      <div style="padding:16px;display:flex;flex-direction:column;gap:8px;">
        <div style="height:14px;background:#e9eef5;border-radius:6px;width:70%;"></div>
        <div style="height:10px;background:#e9eef5;border-radius:6px;width:100%;"></div>
        <div style="height:10px;background:#e9eef5;border-radius:6px;width:85%;"></div>
      </div>
    </div>
  `).join('');
}

function showError(container, msg) {
  if (!container) return;
  container.innerHTML = `
    <div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon">⚠️</div>
      <h3>${msg}</h3>
    </div>`;
}

/* ── Init on DOM ready ── */
document.addEventListener('DOMContentLoaded', () => {
  const page = window.location.pathname.split('/').pop();
  if (page === 'dashboard.html')       initStudentDashboard();
  if (page === 'election-details.html') initElectionDetails();
});