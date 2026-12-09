/**
 * Entry point TunTask Client (Layered Architecture: UI -> UiState -> Repository -> ApiClient/OfflineStore).
 */

import { apiClient } from './core/apiClient.js';
import { offlineStore } from './core/offlineStore.js';
import {
  HARI_ID,
  BULAN_ID,
  getWIBParts,
  buildWIBDeadlineISO,
  extractWIBDateAndTime,
  formatStatusLabel,
  escapeHtml,
} from './core/utils.js';
import { appState, subscribeState, notifyStateChange, setScreenState } from './state/uiState.js';
import { authRepository } from './repositories/authRepository.js';
import { courseRepository } from './repositories/courseRepository.js';
import { taskRepository } from './repositories/taskRepository.js';
import { gamificationRepository } from './repositories/gamificationRepository.js';
import { collaborationRepository } from './repositories/collaborationRepository.js';
import { reminderRepository } from './repositories/reminderRepository.js';
import {
  showToast,
  openModal,
  closeModal,
  openConfirmDialog,
  showFieldError,
  hideFieldErrors,
  showChartTooltip,
  hideChartTooltip,
} from './ui/components.js';
import { renderMainWorkspace, renderTaskDetailDrawer, renderGamificationModalBody, renderProfileModalBody } from './ui/views.js';

// Hubungkan callback render setiap kali state berubah
subscribeState((state) => {
  if (state.user) {
    renderMainWorkspace(state);
  }
});

// Penanganan 401 otomatis dari ApiClient
apiClient.setUnauthorizedHandler((msg) => {
  appState.user = null;
  showAuthView();
  showToast('error', 'Sesi Berakhir', msg);
});

function updateHeaderWIBClock() {
  const p = getWIBParts(Date.now());
  const dateEl = document.getElementById('header-wib-date');
  const clockEl = document.getElementById('header-wib-clock');
  if (dateEl) dateEl.textContent = `${HARI_ID[p.dayOfWeek]}, ${p.day} ${BULAN_ID[p.monthIndex]} ${p.year}`;
  if (clockEl) clockEl.textContent = `${p.hours}:${p.minutes}:${p.seconds} WIB`;
}

function showAuthView() {
  document.getElementById('main-view').classList.add('hidden');
  document.getElementById('auth-view').classList.remove('hidden');
}

function showMainView() {
  document.getElementById('auth-view').classList.add('hidden');
  document.getElementById('main-view').classList.remove('hidden');
}

function renderUserHeaderProfile() {
  if (!appState.user) return;
  const initials = appState.user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  document.getElementById('sidebar-user-avatar').textContent = initials || 'MH';
  document.getElementById('sidebar-user-name').textContent = appState.user.name;
  document.getElementById('sidebar-user-email').textContent = appState.user.email;
}

function syncQueueCount() {
  if (!appState.user) return;
  appState.pendingQueueCount = offlineStore.getQueue(appState.user.id).length;
}

function buildTaskQueryString() {
  const f = appState.filters;
  const params = new URLSearchParams();
  if (f.course_id) params.set('course_id', f.course_id);
  if (f.priority) params.set('priority', f.priority);
  if (f.status) params.set('status', f.status);
  if (f.search.trim()) params.set('search', f.search.trim());
  if (f.overdue) params.set('overdue', '1');
  if (f.deadline_from) params.set('deadline_from', f.deadline_from);
  if (f.deadline_to) params.set('deadline_to', f.deadline_to);
  params.set('sort_by', f.sort_by);
  params.set('sort_order', f.sort_order);
  params.set('page', String(f.page));
  params.set('per_page', String(f.per_page));
  return params.toString();
}

/**
 * Memuat data layar baca dengan UiState lengkap + dukungan cache offline.
 */
async function loadAllScreens({ isRefresh = false } = {}) {
  if (!appState.user) return;
  const userId = appState.user.id;
  syncQueueCount();

  if (isRefresh) {
    appState.isRefreshing = true;
  }

  ['beranda', 'tugas', 'matkul', 'statistik'].forEach((sec) => {
    setScreenState(sec, { status: 'loading', error: null });
  });

  const queryString = buildTaskQueryString();

  await Promise.all([
    // 1. Layar Mata Kuliah
    (async () => {
      try {
        const res = await courseRepository.fetchCourses(userId);
        appState.courses = res.items;
        setScreenState('matkul', {
          status: res.items.length === 0 ? 'empty' : 'success',
          data: { items: res.items },
          error: null,
          isFromCache: res.isFromCache,
          cachedAt: res.cachedAt,
        });
      } catch (err) {
        if (err.status !== 401) {
          setScreenState('matkul', { status: 'error', error: err.message });
        }
      }
    })(),

    // 2. Layar Tugas Saya
    (async () => {
      try {
        const res = await taskRepository.fetchTasks(userId, queryString);
        const items = res.items;
        if (items.length > 0 && !items.some((t) => t.id === appState.selectedTaskId)) {
          appState.selectedTaskId = items[0].id;
          appState.drawerOpen = window.innerWidth >= 1280;
        } else if (items.length === 0) {
          appState.selectedTaskId = null;
          appState.drawerOpen = false;
        }
        setScreenState('tugas', {
          status: items.length === 0 ? 'empty' : 'success',
          data: { items, meta: res.meta },
          error: null,
          isFromCache: res.isFromCache,
          cachedAt: res.cachedAt,
        });
      } catch (err) {
        if (err.status !== 401) {
          setScreenState('tugas', { status: 'error', error: err.message });
        }
      }
    })(),

    // 3 & 4. Layar Beranda & Statistik
    (async () => {
      try {
        const [dashRes, statsRes] = await Promise.all([
          taskRepository.fetchDashboard(userId),
          taskRepository.fetchStatistics(userId),
        ]);
        appState.statistics = statsRes.data;
        const isEmpty = (statsRes.data?.total ?? 0) === 0;
        const isFromCache = dashRes.isFromCache || statsRes.isFromCache;
        const cachedAt = statsRes.cachedAt || dashRes.cachedAt;

        setScreenState('beranda', {
          status: isEmpty ? 'empty' : 'success',
          data: { dashboard: dashRes.data, statistics: statsRes.data },
          error: null,
          isFromCache,
          cachedAt,
        });
        setScreenState('statistik', {
          status: isEmpty ? 'empty' : 'success',
          data: { dashboard: dashRes.data, statistics: statsRes.data },
          error: null,
          isFromCache,
          cachedAt,
        });
      } catch (err) {
        if (err.status !== 401) {
          setScreenState('beranda', { status: 'error', error: err.message });
          setScreenState('statistik', { status: 'error', error: err.message });
        }
      }
    })(),

    // 5. Gamifikasi & Notifikasi Pengingat In-App
    (async () => {
      try {
        const [gamRes, remRes] = await Promise.all([
          gamificationRepository.fetchGamification(userId),
          reminderRepository.fetchReminders(userId),
        ]);
        appState.gamification = gamRes.data;
        appState.reminders = remRes.data || { unread_count: 0, items: [] };
      } catch {
        // Abaikan jika gagal memuat gamifikasi/notifikasi agar layar utama tetap tampil
      }
    })(),
  ]);

  appState.isRefreshing = false;
  notifyStateChange();
}

async function refreshCurrentScreen() {
  await loadAllScreens({ isRefresh: true });
}

async function flushOfflineQueue() {
  if (!appState.user || appState.isSyncing || !navigator.onLine) return;
  const userId = appState.user.id;
  const queue = offlineStore.getQueue(userId);
  if (queue.length === 0) return;

  appState.isSyncing = true;
  notifyStateChange();

  const result = await offlineStore.flushQueue(userId, apiClient);
  appState.isSyncing = false;
  syncQueueCount();

  if (result.synced > 0) {
    showToast('success', 'Sinkronisasi Berhasil', `${result.synced} perubahan offline berhasil disinkronkan ke server.`);
  }
  if (result.failed > 0) {
    showToast('error', 'Sebagian Gagal Disinkronkan', result.errors[0] || 'Beberapa perubahan ditolak server.');
  }

  await loadAllScreens({ isRefresh: true });
}

async function enterMainWorkspace() {
  showMainView();
  updateHeaderWIBClock();

  if (!appState.user) {
    try {
      appState.user = await authRepository.getMe();
      offlineStore.setCache('session', 'me', appState.user);
    } catch (err) {
      if (err.status === 401) return;
      const cachedMe = offlineStore.getCache('session', 'me');
      if (cachedMe?.data) {
        appState.user = cachedMe.data;
      } else {
        showAuthView();
        return;
      }
    }
  } else {
    offlineStore.setCache('session', 'me', appState.user);
  }

  renderUserHeaderProfile();
  if (navigator.onLine) {
    await flushOfflineQueue();
  }
  await loadAllScreens();
}

/**
 * Pull-to-refresh (Touch + Desktop drag di bagian atas workspace)
 */
function setupPullToRefresh() {
  const workspace = document.getElementById('center-workspace');
  if (!workspace) return;

  let startY = null;
  let pulling = false;

  workspace.addEventListener('touchstart', (e) => {
    if (workspace.scrollTop <= 0 && e.touches.length === 1) {
      startY = e.touches[0].clientY;
      pulling = true;
    }
  }, { passive: true });

  workspace.addEventListener('touchmove', (e) => {
    if (!pulling || startY === null) return;
    const diff = e.touches[0].clientY - startY;
    const ptr = document.getElementById('ptr-indicator');
    if (diff > 25 && workspace.scrollTop <= 0 && ptr) {
      ptr.classList.remove('hidden');
      ptr.textContent = diff > 70 ? 'Lepaskan untuk menyegarkan...' : 'Tarik ke bawah untuk memuat ulang...';
    }
  }, { passive: true });

  workspace.addEventListener('touchend', async (e) => {
    if (!pulling || startY === null) return;
    const endY = e.changedTouches[0]?.clientY ?? startY;
    const diff = endY - startY;
    startY = null;
    pulling = false;

    const ptr = document.getElementById('ptr-indicator');
    if (diff > 70 && workspace.scrollTop <= 0) {
      if (ptr) {
        ptr.classList.remove('hidden');
        ptr.textContent = 'Menyegarkan data...';
      }
      await refreshCurrentScreen();
    } else if (ptr) {
      ptr.classList.add('hidden');
    }
  });
}

/**
 * Handler Autentikasi
 */
function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login-btn');
  const tabReg = document.getElementById('tab-register-btn');
  const heading = document.getElementById('auth-heading');
  const subheading = document.getElementById('auth-subheading');

  hideFieldErrors(['err-login-email', 'err-login-password', 'err-reg-name', 'err-reg-email', 'err-reg-phone', 'err-reg-password', 'err-reg-password-confirm']);
  document.getElementById('login-alert')?.classList.add('hidden');
  document.getElementById('register-alert')?.classList.add('hidden');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
    tabLogin.className = 'py-2 rounded-xl text-xs font-semibold bg-white text-slate-900 shadow-xs transition cursor-pointer';
    tabReg.className = 'py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 transition cursor-pointer';
    tabLogin.setAttribute('aria-selected', 'true');
    tabReg.setAttribute('aria-selected', 'false');
    if (heading) heading.textContent = 'Selamat datang kembali';
    if (subheading) subheading.textContent = 'Masuk untuk melanjutkan tugasmu.';
  } else {
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
    tabReg.className = 'py-2 rounded-xl text-xs font-semibold bg-white text-slate-900 shadow-xs transition cursor-pointer';
    tabLogin.className = 'py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 transition cursor-pointer';
    tabReg.setAttribute('aria-selected', 'true');
    tabLogin.setAttribute('aria-selected', 'false');
    if (heading) heading.textContent = 'Buat akun baru';
    if (subheading) subheading.textContent = 'Mulai atur tugas kuliahmu hari ini.';
  }
}

function togglePasswordVisibility(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  if (inp.type === 'password') {
    inp.type = 'text';
    btn.textContent = 'Sembunyikan';
  } else {
    inp.type = 'password';
    btn.textContent = 'Tampilkan';
  }
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  hideFieldErrors(['err-login-email', 'err-login-password']);
  document.getElementById('login-alert')?.classList.add('hidden');

  const btn = document.getElementById('btn-submit-login');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  btn.disabled = true;
  btn.textContent = 'Memproses...';

  try {
    const data = await authRepository.login(email, password);
    appState.user = data.user;
    appState.sidebarSection = 'beranda';
    showToast('success', 'Berhasil Masuk', `Selamat datang kembali, ${data.user.name}!`);
    await enterMainWorkspace();
  } catch (err) {
    if (err.status === 422 && err.payload?.errors) {
      if (err.payload.errors.email) showFieldError('err-login-email', err.payload.errors.email[0]);
      if (err.payload.errors.password) showFieldError('err-login-password', err.payload.errors.password[0]);
    } else {
      const alertEl = document.getElementById('login-alert');
      document.getElementById('login-alert-text').textContent = err.message;
      alertEl.classList.remove('hidden');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Masuk';
  }
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  hideFieldErrors(['err-reg-name', 'err-reg-email', 'err-reg-phone', 'err-reg-password', 'err-reg-password-confirm']);
  document.getElementById('register-alert')?.classList.add('hidden');

  const btn = document.getElementById('btn-submit-register');
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const phone = document.getElementById('reg-phone')?.value.trim() || '';
  const password = document.getElementById('reg-password').value;
  const password_confirmation = document.getElementById('reg-password-confirm').value;

  btn.disabled = true;
  btn.textContent = 'Mendaftarkan...';

  try {
    const data = await authRepository.register({ name, email, phone, password, password_confirmation });
    appState.user = data.user;
    appState.sidebarSection = 'beranda';
    showToast('success', 'Pendaftaran Berhasil', `Selamat datang, ${data.user.name}!`);
    await enterMainWorkspace();
  } catch (err) {
    if (err.status === 422 && err.payload?.errors) {
      if (err.payload.errors.name) showFieldError('err-reg-name', err.payload.errors.name[0]);
      if (err.payload.errors.email) showFieldError('err-reg-email', err.payload.errors.email[0]);
      if (err.payload.errors.phone) showFieldError('err-reg-phone', err.payload.errors.phone[0]);
      if (err.payload.errors.password) showFieldError('err-reg-password', err.payload.errors.password[0]);
      if (err.payload.errors.password_confirmation) showFieldError('err-reg-password-confirm', err.payload.errors.password_confirmation[0]);
    } else {
      const alertEl = document.getElementById('register-alert');
      document.getElementById('register-alert-text').textContent = err.message;
      alertEl.classList.remove('hidden');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Buat Akun';
  }
}

function confirmLogout() {
  openConfirmDialog({
    title: 'Keluar dari TunTask?',
    message: 'Token sesi aktif Anda akan dicabut dari server. Anda perlu masuk kembali untuk mengakses data tugas pribadi.',
    confirmText: 'Ya, Keluar',
    onConfirm: async () => {
      await authRepository.logout();
      appState.user = null;
      appState.courses = [];
      appState.selectedTaskId = null;
      appState.drawerOpen = false;
      showAuthView();
      showToast('info', 'Berhasil Keluar', 'Sesi Anda telah diakhiri.');
    },
  });
}

/**
 * Handler Navigasi, Filter, Drag & Drop, Drawer, dan Modal CRUD
 */
function switchSidebarSection(section) {
  appState.sidebarSection = section;
  closeMobileSidebar();
  notifyStateChange();
}

function switchTaskSubTab(subTab) {
  appState.taskSubTab = subTab;
  notifyStateChange();
}

function toggleDesktopSidebar() {
  appState.sidebarCollapsed = !appState.sidebarCollapsed;
  const sidebar = document.getElementById('app-sidebar');
  const labels = sidebar.querySelectorAll('.sidebar-label');
  const icon = document.getElementById('collapse-chevron-icon');

  if (appState.sidebarCollapsed) {
    sidebar.classList.remove('w-[248px]');
    sidebar.classList.add('w-[72px]');
    labels.forEach((el) => el.classList.add('hidden'));
    if (icon) icon.innerHTML = '&raquo;';
  } else {
    sidebar.classList.remove('w-[72px]');
    sidebar.classList.add('w-[248px]');
    labels.forEach((el) => el.classList.remove('hidden'));
    if (icon) icon.innerHTML = '&laquo;';
  }
}

function openMobileSidebar() {
  document.getElementById('app-sidebar')?.classList.remove('-translate-x-full');
  document.getElementById('mobile-backdrop')?.classList.remove('hidden');
}

function closeMobileSidebar() {
  document.getElementById('app-sidebar')?.classList.add('-translate-x-full');
  document.getElementById('mobile-backdrop')?.classList.add('hidden');
}

let searchDebounceTimer = null;
function handleQuickSearch(val) {
  appState.filters.search = val;
  appState.filters.page = 1;
  if (appState.sidebarSection !== 'tugas') {
    appState.sidebarSection = 'tugas';
  }
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => refreshCurrentScreen(), 300);
}

function updateFilterParam(key, value) {
  appState.filters[key] = value;
  if (key !== 'page') appState.filters.page = 1;
  refreshCurrentScreen();
}

function toggleOverdueFilter() {
  appState.filters.overdue = !appState.filters.overdue;
  appState.filters.page = 1;
  refreshCurrentScreen();
}

function toggleSortOrder() {
  appState.filters.sort_order = appState.filters.sort_order === 'asc' ? 'desc' : 'asc';
  refreshCurrentScreen();
}

function toggleDateRangePanel() {
  appState.dateRangeOpen = !appState.dateRangeOpen;
  notifyStateChange();
}

function resetAllFilters() {
  appState.filters = {
    search: '',
    course_id: '',
    priority: '',
    status: '',
    deadline_from: '',
    deadline_to: '',
    overdue: false,
    sort_by: 'deadline',
    sort_order: 'asc',
    page: 1,
    per_page: 20,
  };
  const searchEl = document.getElementById('quick-search-input');
  if (searchEl) searchEl.value = '';
  refreshCurrentScreen();
}

function selectSidebarCourseFilter(courseId) {
  if (String(appState.filters.course_id) === String(courseId) && appState.sidebarSection === 'tugas') {
    appState.filters.course_id = '';
  } else {
    appState.filters.course_id = String(courseId);
    appState.sidebarSection = 'tugas';
  }
  appState.filters.page = 1;
  closeMobileSidebar();
  refreshCurrentScreen();
}

function selectTaskForDrawer(taskId) {
  appState.selectedTaskId = taskId;
  appState.drawerOpen = true;
  notifyStateChange();
}

function closeDetailDrawer() {
  appState.drawerOpen = false;
  renderTaskDetailDrawer(appState);
}

function reopenDetailDrawer() {
  appState.drawerOpen = true;
  notifyStateChange();
}

function openTaskFromSummary(taskId) {
  appState.selectedTaskId = taskId;
  appState.drawerOpen = true;
  switchSidebarSection('tugas');
}

function handleCardDragStart(e, taskId) {
  appState.draggedTaskId = taskId;
  e.currentTarget.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', String(taskId));
}

function handleCardDragEnd(e) {
  e.currentTarget.classList.remove('dragging');
  appState.draggedTaskId = null;
}

function handleColumnDragOver(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

function handleColumnDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

async function handleColumnDrop(e, targetStatus) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  const taskId = Number(e.dataTransfer.getData('text/plain') || appState.draggedTaskId);
  if (!taskId) return;

  const tasks = appState.screens.tugas.data?.items || [];
  const task = tasks.find((t) => t.id === taskId);
  if (!task || task.status === targetStatus) return;

  let newProgress = 0;
  if (targetStatus === 'belum_dimulai') newProgress = 0;
  else if (targetStatus === 'sedang_dikerjakan') newProgress = 50;
  else if (targetStatus === 'selesai') newProgress = 100;

  try {
    const res = await taskRepository.updateTaskProgress(
      appState.user.id,
      taskId,
      { status: targetStatus, progress: newProgress },
      task.title
    );
    appState.selectedTaskId = taskId;
    if (res.queued) {
      syncQueueCount();
      showToast('warning', 'Disimpan ke Antrean Offline', `"${task.title}" akan disinkronkan saat koneksi kembali.`);
      notifyStateChange();
    } else {
      showToast('success', 'Status Diperbarui', `"${task.title}" dipindahkan ke ${formatStatusLabel(targetStatus)} (${newProgress}%).`);
      await refreshCurrentScreen();
    }
  } catch (err) {
    showToast('error', 'Gagal Memperbarui Status', err.message);
  }
}

function handleDrawerStatusChange(newStatus) {
  const rangeEl = document.getElementById('drawer-progress-range');
  const numEl = document.getElementById('drawer-progress-number');
  if (!rangeEl || !numEl) return;

  if (newStatus === 'belum_dimulai') {
    rangeEl.value = 0;
    numEl.value = 0;
  } else if (newStatus === 'selesai') {
    rangeEl.value = 100;
    numEl.value = 100;
  } else if (newStatus === 'sedang_dikerjakan') {
    const cur = Number(numEl.value);
    if (cur <= 0 || cur >= 100) {
      rangeEl.value = 50;
      numEl.value = 50;
    }
  }
}

function syncDrawerProgressInputs(val, source) {
  const num = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
  const rangeEl = document.getElementById('drawer-progress-range');
  const numEl = document.getElementById('drawer-progress-number');
  const statusEl = document.getElementById('drawer-status-select');

  if (source === 'range' && numEl) numEl.value = num;
  if (source === 'number' && rangeEl) rangeEl.value = num;

  if (statusEl) {
    if (num === 0) statusEl.value = 'belum_dimulai';
    else if (num === 100) statusEl.value = 'selesai';
    else statusEl.value = 'sedang_dikerjakan';
  }
}

function applyQuickProgressPreset(pct) {
  syncDrawerProgressInputs(pct, 'range');
  const numEl = document.getElementById('drawer-progress-number');
  if (numEl) numEl.value = pct;
}

async function handleDrawerProgressSave(e, taskId) {
  e.preventDefault();
  hideFieldErrors(['err-drawer-progress']);
  const btn = document.getElementById('btn-save-drawer-progress');
  const status = document.getElementById('drawer-status-select').value;
  const progress = parseInt(document.getElementById('drawer-progress-number').value, 10);
  const task = (appState.screens.tugas.data?.items || []).find((t) => t.id === taskId);

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = await taskRepository.updateTaskProgress(
      appState.user.id,
      taskId,
      { status, progress },
      task?.title || ''
    );
    if (res.queued) {
      syncQueueCount();
      showToast('warning', 'Disimpan ke Antrean Offline', 'Pembaruan progres akan dikirim saat online.');
      notifyStateChange();
    } else {
      showToast('success', 'Progres Tersimpan', `Status "${formatStatusLabel(status)}" (${progress}%) berhasil diperbarui.`);
      await refreshCurrentScreen();
    }
  } catch (err) {
    if (err.status === 422 && err.payload?.errors) {
      const msg = err.payload.errors.progress?.[0] || err.payload.errors.status?.[0] || err.message;
      showFieldError('err-drawer-progress', msg);
    } else {
      showToast('error', 'Gagal Menyimpan Progres', err.message);
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Simpan Status & Progres';
    }
  }
}

function openTaskModal(taskId = null) {
  if (appState.courses.length === 0) {
    showToast('warning', 'Mata Kuliah Kosong', 'Tambahkan minimal satu mata kuliah terlebih dahulu sebelum membuat tugas.');
    openCourseModal();
    return;
  }

  hideFieldErrors(['err-task-title', 'err-task-course', 'err-task-priority', 'err-task-deadline-date', 'err-task-deadline-time', 'err-task-deadline', 'err-task-description']);

  const courseSelect = document.getElementById('task-course');
  courseSelect.innerHTML = appState.courses.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

  if (taskId) {
    const task = (appState.screens.tugas.data?.items || []).find((t) => t.id === taskId);
    if (!task) return;
    const dt = extractWIBDateAndTime(task.deadline);
    document.getElementById('task-modal-title').textContent = 'Ubah Detail Tugas';
    document.getElementById('task-modal-subtitle').textContent = 'Perbarui judul, mata kuliah, tenggat WIB, atau prioritas tugas.';
    document.getElementById('task-form-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-course').value = task.course_id;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-deadline-date').value = dt.date;
    document.getElementById('task-deadline-time').value = dt.time;
    document.getElementById('task-description').value = task.description || '';
  } else {
    const tomorrow = extractWIBDateAndTime(Date.now() + 86400000);
    document.getElementById('task-modal-title').textContent = 'Buat Tugas Baru';
    document.getElementById('task-modal-subtitle').textContent = 'Status awal otomatis "Belum Dimulai" dengan progres 0%.';
    document.getElementById('task-form-id').value = '';
    document.getElementById('task-title').value = '';
    if (appState.filters.course_id) {
      document.getElementById('task-course').value = appState.filters.course_id;
    }
    document.getElementById('task-priority').value = 'sedang';
    document.getElementById('task-deadline-date').value = tomorrow.date;
    document.getElementById('task-deadline-time').value = '23:59';
    document.getElementById('task-description').value = '';
  }

  openModal('task-modal');
}

async function handleTaskSubmit(e) {
  e.preventDefault();
  hideFieldErrors(['err-task-title', 'err-task-course', 'err-task-priority', 'err-task-deadline-date', 'err-task-deadline-time', 'err-task-deadline', 'err-task-description']);

  const btn = document.getElementById('btn-submit-task');
  const idVal = document.getElementById('task-form-id').value;
  const title = document.getElementById('task-title').value.trim();
  const course_id = Number(document.getElementById('task-course').value);
  const priority = document.getElementById('task-priority').value;
  const dateStr = document.getElementById('task-deadline-date').value;
  const timeStr = document.getElementById('task-deadline-time').value;
  const description = document.getElementById('task-description').value.trim();

  if (!dateStr || !timeStr) {
    if (!dateStr) showFieldError('err-task-deadline-date', 'Tanggal tenggat wajib diisi.');
    if (!timeStr) showFieldError('err-task-deadline-time', 'Jam tenggat wajib diisi.');
    return;
  }

  const deadline = buildWIBDeadlineISO(dateStr, timeStr);
  const payload = { course_id, title, description: description || null, deadline, priority };

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = idVal
      ? await taskRepository.updateTask(appState.user.id, idVal, payload)
      : await taskRepository.createTask(appState.user.id, payload);

    closeModal('task-modal');
    if (res.queued) {
      syncQueueCount();
      showToast('warning', 'Disimpan ke Antrean Offline', `"${title}" akan disinkronkan otomatis saat online.`);
      notifyStateChange();
    } else {
      if (!idVal && res.data?.id) {
        appState.selectedTaskId = res.data.id;
        appState.drawerOpen = window.innerWidth >= 1280;
      }
      showToast('success', idVal ? 'Tugas Diperbarui' : 'Tugas Ditambahkan', `"${title}" berhasil disimpan.`);
      await refreshCurrentScreen();
    }
  } catch (err) {
    if (err.status === 422 && err.payload?.errors) {
      const errs = err.payload.errors;
      if (errs.title) showFieldError('err-task-title', errs.title[0]);
      if (errs.course_id) showFieldError('err-task-course', errs.course_id[0]);
      if (errs.priority) showFieldError('err-task-priority', errs.priority[0]);
      if (errs.deadline) showFieldError('err-task-deadline', errs.deadline[0]);
      if (errs.description) showFieldError('err-task-description', errs.description[0]);
    } else {
      showToast('error', 'Gagal Menyimpan Tugas', err.message);
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Tugas';
  }
}

function confirmDeleteTask(taskId) {
  const task = (appState.screens.tugas.data?.items || []).find((t) => t.id === taskId);
  if (!task) return;

  openConfirmDialog({
    title: 'Hapus Tugas?',
    message: `Tugas "${task.title}" akan dihapus secara permanen dari daftar dan statistik Anda.`,
    confirmText: 'Ya, Hapus Tugas',
    onConfirm: async () => {
      try {
        const res = await taskRepository.deleteTask(appState.user.id, taskId, task.title);
        if (appState.selectedTaskId === taskId) {
          appState.selectedTaskId = null;
          appState.drawerOpen = false;
        }
        if (res.queued) {
          syncQueueCount();
          showToast('warning', 'Disimpan ke Antrean Offline', `Penghapusan "${task.title}" akan diproses saat online.`);
          notifyStateChange();
        } else {
          showToast('success', 'Tugas Dihapus', `"${task.title}" berhasil dihapus.`);
          await refreshCurrentScreen();
        }
      } catch (err) {
        showToast('error', 'Gagal Menghapus Tugas', err.message);
      }
    },
  });
}

function openCourseModal(courseId = null) {
  hideFieldErrors(['err-course-name']);
  if (courseId) {
    const course = appState.courses.find((c) => c.id === courseId);
    if (!course) return;
    document.getElementById('course-modal-title').textContent = 'Ubah Nama Mata Kuliah';
    document.getElementById('course-form-id').value = course.id;
    document.getElementById('course-name').value = course.name;
  } else {
    document.getElementById('course-modal-title').textContent = 'Tambah Mata Kuliah Baru';
    document.getElementById('course-form-id').value = '';
    document.getElementById('course-name').value = '';
  }
  openModal('course-modal');
}

async function handleCourseSubmit(e) {
  e.preventDefault();
  hideFieldErrors(['err-course-name']);

  const btn = document.getElementById('btn-submit-course');
  const idVal = document.getElementById('course-form-id').value;
  const name = document.getElementById('course-name').value.trim();

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = idVal
      ? await courseRepository.updateCourse(appState.user.id, idVal, { name })
      : await courseRepository.createCourse(appState.user.id, { name });

    closeModal('course-modal');
    if (res.queued) {
      syncQueueCount();
      showToast('warning', 'Disimpan ke Antrean Offline', `Perubahan mata kuliah "${name}" menunggu sinkronisasi.`);
      notifyStateChange();
    } else {
      showToast('success', idVal ? 'Mata Kuliah Diperbarui' : 'Mata Kuliah Ditambahkan', `"${name}" berhasil disimpan.`);
      await refreshCurrentScreen();
    }
    if (!document.getElementById('profile-modal')?.classList.contains('hidden')) {
      renderProfileModalBody(appState);
    }
  } catch (err) {
    if (err.status === 422 && err.payload?.errors?.name) {
      showFieldError('err-course-name', err.payload.errors.name[0]);
    } else {
      showToast('error', 'Gagal Menyimpan Mata Kuliah', err.message);
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Mata Kuliah';
  }
}

function confirmDeleteCourse(courseId) {
  const course = appState.courses.find((c) => c.id === courseId);
  if (!course) return;

  openConfirmDialog({
    title: `Hapus Mata Kuliah "${course.name}"?`,
    message: 'Pastikan tidak ada tugas yang masih terhubung ke mata kuliah ini sebelum menghapus.',
    confirmText: 'Ya, Hapus Mata Kuliah',
    onConfirm: async () => {
      try {
        const res = await courseRepository.deleteCourse(appState.user.id, courseId, course.name);
        if (String(appState.filters.course_id) === String(courseId)) {
          appState.filters.course_id = '';
        }
        if (res.queued) {
          syncQueueCount();
          showToast('warning', 'Disimpan ke Antrean Offline', `Penghapusan "${course.name}" akan diproses saat online.`);
          notifyStateChange();
        } else {
          showToast('success', 'Mata Kuliah Dihapus', `"${course.name}" berhasil dihapus.`);
          await refreshCurrentScreen();
        }
        if (!document.getElementById('profile-modal')?.classList.contains('hidden')) {
          renderProfileModalBody(appState);
        }
      } catch (err) {
        showToast('error', 'Penghapusan Ditolak', err.message);
      }
    },
  });
}

/**
 * Handler Kolaborasi Kelompok, Sub-tugas, Pengingat, Notifikasi & Drawer Tab
 */
function switchDrawerTab(tab) {
  appState.drawerTab = tab;
  notifyStateChange();
}

function openJoinTaskModal() {
  hideFieldErrors(['err-join-invite-code']);
  document.getElementById('join-invite-code').value = '';
  openModal('join-task-modal');
}

function openGamificationModal() {
  renderGamificationModalBody(appState);
  openModal('gamification-modal');
}

async function openProfileModal(tab = 'info') {
  appState.profileTab = tab;
  renderProfileModalBody(appState);
  openModal('profile-modal');

  try {
    const profile = await authRepository.getProfile();
    appState.profileData = profile;
    appState.user = profile.user;
    renderUserHeaderProfile();
    renderProfileModalBody(appState);
  } catch {
    // Tetap tampilkan data user lokal jika gagal memuat daftar grup
  }
}

function switchProfileTab(tab) {
  appState.profileTab = tab;
  renderProfileModalBody(appState);
}

function openGroupTaskFromProfile(taskId) {
  closeModal('profile-modal');
  appState.selectedTaskId = taskId;
  appState.drawerOpen = true;
  appState.drawerTab = 'tim';
  switchSidebarSection('tugas');
}

async function handleUpdateProfileSubmit(e) {
  e.preventDefault();
  hideFieldErrors(['err-profile-name', 'err-profile-phone', 'err-profile-current-password', 'err-profile-password']);

  const btn = document.getElementById('btn-submit-profile');
  const name = document.getElementById('profile-name').value.trim();
  const phone = document.getElementById('profile-phone').value.trim();
  const current_password = document.getElementById('profile-current-password').value;
  const password = document.getElementById('profile-new-password').value;
  const password_confirmation = document.getElementById('profile-new-password-confirm').value;

  const payload = {
    name,
    phone: phone || null,
    ...(password ? { current_password, password, password_confirmation } : {}),
  };

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const updatedUser = await authRepository.updateProfile(payload);
    appState.user = updatedUser;
    if (appState.profileData) {
      appState.profileData.user = updatedUser;
    }
    renderUserHeaderProfile();
    appState.profileTab = 'info';
    renderProfileModalBody(appState);
    showToast('success', 'Profil Diperbarui', 'Pengaturan akun berhasil disimpan.');
  } catch (err) {
    if (err.status === 422 && err.payload?.errors) {
      const errs = err.payload.errors;
      if (errs.name) showFieldError('err-profile-name', errs.name[0]);
      if (errs.phone) showFieldError('err-profile-phone', errs.phone[0]);
      if (errs.current_password) showFieldError('err-profile-current-password', errs.current_password[0]);
      if (errs.password) showFieldError('err-profile-password', errs.password[0]);
    } else {
      showToast('error', 'Gagal Menyimpan Profil', err.message);
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Simpan Pengaturan';
    }
  }
}

async function handleJoinTaskSubmit(e) {
  e.preventDefault();
  hideFieldErrors(['err-join-invite-code']);
  const btn = document.getElementById('btn-submit-join-task');
  const code = document.getElementById('join-invite-code').value.trim().toUpperCase();

  btn.disabled = true;
  btn.textContent = 'Memproses...';

  try {
    const task = await collaborationRepository.joinByCode(code);
    closeModal('join-task-modal');
    appState.selectedTaskId = task.id;
    appState.drawerOpen = true;
    appState.drawerTab = 'tim';
    showToast('success', 'Berhasil Bergabung', `Anda telah bergabung pada tugas "${task.title}".`);
    await refreshCurrentScreen();
  } catch (err) {
    if (err.status === 422 && err.payload?.errors?.invite_code) {
      showFieldError('err-join-invite-code', err.payload.errors.invite_code[0]);
    } else {
      showToast('error', 'Gagal Bergabung', err.message);
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Gabung Sekarang';
  }
}

async function handleGenerateInviteCode(taskId) {
  try {
    const data = await collaborationRepository.generateInviteCode(taskId);
    showToast('success', 'Kode Undangan Dibuat', `Kode 6 digit: ${data.invite_code}`);
    await refreshCurrentScreen();
  } catch (err) {
    showToast('error', 'Gagal Membuat Kode', err.message);
  }
}

async function copyInviteCode(code) {
  try {
    await navigator.clipboard.writeText(code);
    showToast('info', 'Kode Disalin', `Kode undangan ${code} disalin ke clipboard.`);
  } catch {
    showToast('info', 'Kode Undangan', `Bagikan kode ini ke grup: ${code}`);
  }
}

async function handleInviteMemberSubmit(e, taskId) {
  e.preventDefault();
  hideFieldErrors(['err-invite-member']);
  const input = document.getElementById('invite-member-email');
  const email = input.value.trim();

  try {
    await collaborationRepository.inviteMember(taskId, email);
    input.value = '';
    showToast('success', 'Anggota Ditambahkan', `${email} berhasil diundang ke tugas kelompok.`);
    await refreshCurrentScreen();
  } catch (err) {
    if (err.status === 422 && err.payload?.errors?.email) {
      showFieldError('err-invite-member', err.payload.errors.email[0]);
    } else {
      showToast('error', 'Gagal Mengundang Anggota', err.message);
    }
  }
}

function handleRemoveMember(taskId, memberUserId) {
  openConfirmDialog({
    title: 'Keluarkan Anggota?',
    message: 'Anggota ini tidak akan lagi memiliki akses ke tugas kelompok ini.',
    confirmText: 'Ya, Keluarkan',
    onConfirm: async () => {
      try {
        await collaborationRepository.removeMember(taskId, memberUserId);
        showToast('success', 'Anggota Dikeluarkan', 'Anggota berhasil dihapus dari tim.');
        await refreshCurrentScreen();
      } catch (err) {
        showToast('error', 'Gagal Mengeluarkan Anggota', err.message);
      }
    },
  });
}

async function handleStoreSubtask(e, taskId) {
  e.preventDefault();
  const titleEl = document.getElementById('new-subtask-title');
  const assigneeEl = document.getElementById('new-subtask-assignee');
  const title = titleEl.value.trim();
  const assignee_id = assigneeEl.value ? Number(assigneeEl.value) : null;

  try {
    await collaborationRepository.storeSubtask(taskId, { title, assignee_id });
    titleEl.value = '';
    showToast('success', 'Sub-tugas Ditambahkan', `"${title}" berhasil ditambahkan.`);
    await refreshCurrentScreen();
  } catch (err) {
    showToast('error', 'Gagal Menambah Sub-tugas', err.message);
  }
}

async function handleUpdateSubtaskProgress(subtaskId, progress) {
  try {
    const res = await collaborationRepository.updateSubtask(subtaskId, { progress });
    const xpMsg = res.gamification?.xp_gained > 0 ? ` (+${res.gamification.xp_gained} XP)` : '';
    showToast('success', 'Progres Sub-tugas Disimpan', `Progres diperbarui menjadi ${progress}%${xpMsg}.`);
    await refreshCurrentScreen();
  } catch (err) {
    showToast('error', 'Gagal Memperbarui Sub-tugas', err.message);
    await refreshCurrentScreen();
  }
}

async function handleDeleteSubtask(subtaskId) {
  try {
    await collaborationRepository.deleteSubtask(subtaskId);
    showToast('success', 'Sub-tugas Dihapus', 'Sub-tugas berhasil dihapus.');
    await refreshCurrentScreen();
  } catch (err) {
    showToast('error', 'Gagal Menghapus Sub-tugas', err.message);
  }
}

async function handleSendReminder(taskId, recipientId, channel) {
  try {
    const res = await reminderRepository.sendReminder(taskId, {
      recipient_id: recipientId,
      channel,
    });
    if (channel === 'whatsapp' && res.whatsapp_url) {
      window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
    }
    showToast('success', 'Pengingat Terkirim', `Pengingat (${channel}) berhasil dikirim.`);
  } catch (err) {
    showToast('error', 'Pengingat Ditolak', err.message);
  }
}

function toggleNotificationsDropdown() {
  appState.notificationsOpen = !appState.notificationsOpen;
  notifyStateChange();
}

async function handleMarkReminderRead(reminderId, taskId) {
  try {
    await reminderRepository.markAsRead(reminderId);
    appState.notificationsOpen = false;
    if (taskId) {
      appState.selectedTaskId = taskId;
      appState.drawerOpen = true;
      appState.sidebarSection = 'tugas';
    }
    await refreshCurrentScreen();
  } catch (err) {
    showToast('error', 'Gagal Memperbarui Notifikasi', err.message);
  }
}

async function handleMarkAllRemindersRead() {
  try {
    await reminderRepository.markAllAsRead();
    appState.notificationsOpen = false;
    await refreshCurrentScreen();
  } catch (err) {
    showToast('error', 'Gagal Memperbarui Notifikasi', err.message);
  }
}

// Ekspos handler ke global window untuk atribut HTML inline
Object.assign(window, {
  switchAuthTab,
  togglePasswordVisibility,
  handleLoginSubmit,
  handleRegisterSubmit,
  confirmLogout,
  switchSidebarSection,
  switchTaskSubTab,
  switchDrawerTab,
  toggleDesktopSidebar,
  openMobileSidebar,
  closeMobileSidebar,
  handleQuickSearch,
  updateFilterParam,
  toggleOverdueFilter,
  toggleSortOrder,
  toggleDateRangePanel,
  resetAllFilters,
  selectSidebarCourseFilter,
  selectTaskForDrawer,
  closeDetailDrawer,
  reopenDetailDrawer,
  openTaskFromSummary,
  handleCardDragStart,
  handleCardDragEnd,
  handleColumnDragOver,
  handleColumnDragLeave,
  handleColumnDrop,
  handleDrawerStatusChange,
  syncDrawerProgressInputs,
  applyQuickProgressPreset,
  handleDrawerProgressSave,
  openTaskModal,
  handleTaskSubmit,
  confirmDeleteTask,
  openCourseModal,
  handleCourseSubmit,
  confirmDeleteCourse,
  openJoinTaskModal,
  openGamificationModal,
  openProfileModal,
  switchProfileTab,
  openGroupTaskFromProfile,
  handleUpdateProfileSubmit,
  handleJoinTaskSubmit,
  handleGenerateInviteCode,
  copyInviteCode,
  handleInviteMemberSubmit,
  handleRemoveMember,
  handleStoreSubtask,
  handleUpdateSubtaskProgress,
  handleDeleteSubtask,
  handleSendReminder,
  toggleNotificationsDropdown,
  handleMarkReminderRead,
  handleMarkAllRemindersRead,
  closeModal,
  refreshCurrentScreen,
  flushOfflineQueue,
  showChartTooltip,
  hideChartTooltip,
});

// Listener status online/offline browser
window.addEventListener('online', async () => {
  appState.isOnline = true;
  showToast('info', 'Kembali Online', 'Koneksi internet pulih. Memeriksa antrean sinkronisasi...');
  if (appState.user) {
    await flushOfflineQueue();
  }
});

window.addEventListener('offline', () => {
  appState.isOnline = false;
  showToast('warning', 'Koneksi Terputus', 'Mode offline aktif. Perubahan akan disimpan ke antrean lokal.');
  notifyStateChange();
});

window.addEventListener('load', async () => {
  updateHeaderWIBClock();
  setInterval(updateHeaderWIBClock, 1000);
  setupPullToRefresh();

  if (apiClient.getToken()) {
    await enterMainWorkspace();
  } else {
    showAuthView();
  }
});
