/**
 * TunTask Frontend Application (REST API Client + UI Renderer)
 * Mengonsumsi /api/v1 menggunakan fetch & Sanctum Bearer Token.
 */

const API_BASE = '/api/v1';
const TOKEN_KEY = 'tuntask_token';

const COURSE_PALETTES = [
  { bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500', bar: '#A855F7' },
  { bg: 'bg-pink-100', text: 'text-pink-700', dot: 'bg-pink-500', bar: '#EC4899' },
  { bg: 'bg-sky-100', text: 'text-sky-700', dot: 'bg-sky-500', bar: '#0EA5E9' },
  { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', bar: '#10B981' },
  { bg: 'bg-amber-100', text: 'text-amber-800', dot: 'bg-amber-500', bar: '#F59E0B' },
  { bg: 'bg-indigo-100', text: 'text-indigo-700', dot: 'bg-indigo-500', bar: '#6366F1' },
];

const appState = {
  user: null,
  courses: [],
  tasks: [],
  tasksMeta: { current_page: 1, last_page: 1, per_page: 20, total: 0 },
  dashboard: null,
  statistics: null,
  loading: false,
  error: null,
  sidebarSection: 'tugas', // 'beranda' | 'tugas' | 'matkul' | 'statistik'
  taskSubTab: 'papan',     // 'papan' | 'daftar' | 'ringkasan' | 'kalender'
  selectedTaskId: null,
  drawerOpen: false,
  sidebarCollapsed: false,
  dateRangeOpen: false,
  draggedTaskId: null,
  filters: {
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
  },
};

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function getCoursePalette(courseId) {
  const idx = Math.abs(Number(courseId) - 1) % COURSE_PALETTES.length;
  return COURSE_PALETTES[idx];
}

/**
 * Klien HTTP API terpusat dengan penanganan 401 & 422.
 */
async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Accept': 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let payload = null;
  if (response.status !== 204) {
    try {
      payload = await response.json();
    } catch {
      payload = { message: 'Respons server tidak valid.' };
    }
  }

  if (response.status === 401) {
    const isAuthEndpoint = path === '/login' || path === '/register';
    if (!isAuthEndpoint) {
      clearToken();
      appState.user = null;
      showAuthView();
      showToast('error', 'Sesi Berakhir', payload?.message || 'Silakan masuk kembali.');
    }
    const err = new Error(payload?.message || 'Tidak terautentikasi.');
    err.status = 401;
    err.payload = payload;
    throw err;
  }

  if (!response.ok) {
    const err = new Error(payload?.message || 'Terjadi kesalahan saat memproses permintaan.');
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

/**
 * UTILITAS WAKTU WIB (UTC+7)
 */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function getWIBParts(timestampMs = Date.now()) {
  const d = new Date(timestampMs + WIB_OFFSET_MS);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    year: d.getUTCFullYear(),
    month: pad(d.getUTCMonth() + 1),
    day: pad(d.getUTCDate()),
    hours: pad(d.getUTCHours()),
    minutes: pad(d.getUTCMinutes()),
    seconds: pad(d.getUTCSeconds()),
    dayOfWeek: d.getUTCDay(),
    monthIndex: d.getUTCMonth(),
  };
}

function buildWIBDeadlineISO(dateStr, timeStr) {
  const t = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  return `${dateStr}T${t}+07:00`;
}

function extractWIBDateAndTime(isoStr) {
  const p = getWIBParts(new Date(isoStr).getTime());
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hours}:${p.minutes}`,
  };
}

function formatWIBDisplay(isoStr) {
  const p = getWIBParts(new Date(isoStr).getTime());
  return `${p.day} ${BULAN_ID[p.monthIndex]} ${p.year}, ${p.hours}:${p.minutes} WIB`;
}

function formatWIBShort(isoStr) {
  const p = getWIBParts(new Date(isoStr).getTime());
  return `${p.day} ${BULAN_ID[p.monthIndex]}, ${p.hours}:${p.minutes} WIB`;
}

function formatDeadlineCountdown(isoStr, isCompleted = false) {
  if (isCompleted) return 'Tuntas';
  const diffMs = new Date(isoStr).getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const totalMinutes = Math.floor(absMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);

  if (diffMs < 0) {
    if (days > 0) return `Lewat ${days} hari`;
    if (hours > 0) return `Lewat ${hours} jam`;
    return 'Baru lewat';
  }
  if (days === 0 && hours === 0) return '< 1 jam lagi';
  if (days === 0) return `${hours} jam lagi`;
  if (days <= 3) return `${days}h ${hours}j lagi`;
  return `${days} hari lagi`;
}

function updateHeaderWIBClock() {
  const p = getWIBParts(Date.now());
  const dateEl = document.getElementById('header-wib-date');
  const clockEl = document.getElementById('header-wib-clock');
  if (dateEl) dateEl.textContent = `${HARI_ID[p.dayOfWeek]}, ${p.day} ${BULAN_ID[p.monthIndex]} ${p.year}`;
  if (clockEl) clockEl.textContent = `${p.hours}:${p.minutes}:${p.seconds} WIB`;
}

/**
 * KOMPONEN UI & TOAST
 */
function showToast(type, title, message) {
  const container = document.getElementById('toast-container');
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const styles = {
    success: { border: 'border-emerald-200', dot: 'bg-emerald-500', title: 'text-slate-900' },
    error: { border: 'border-red-200', dot: 'bg-red-500', title: 'text-red-900' },
    warning: { border: 'border-amber-200', dot: 'bg-amber-500', title: 'text-amber-900' },
    info: { border: 'border-cyanbrand-200', dot: 'bg-cyanbrand-500', title: 'text-slate-900' },
  }[type] || { border: 'border-slate-200', dot: 'bg-slate-500', title: 'text-slate-900' };

  const el = document.createElement('div');
  el.id = id;
  el.className = `pointer-events-auto bg-white border ${styles.border} rounded-2xl p-3.5 shadow-shell flex items-start gap-3 animate-modal`;
  el.innerHTML = `
    <span class="w-2.5 h-2.5 rounded-full ${styles.dot} mt-1 shrink-0"></span>
    <div class="flex-1 min-w-0">
      <p class="text-xs font-bold ${styles.title}">${escapeHtml(title)}</p>
      <p class="text-[11px] text-slate-600 mt-0.5 leading-relaxed">${escapeHtml(message)}</p>
    </div>
    <button type="button" onclick="document.getElementById('${id}')?.remove()" aria-label="Tutup" class="text-slate-400 hover:text-slate-600 cursor-pointer text-xs px-1">&times;</button>
  `;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function openModal(id) {
  document.getElementById(id)?.classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

function openConfirmDialog({ title, message, confirmText = 'Ya, Lanjutkan', onConfirm = null }) {
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-message').textContent = message;
  const proceedBtn = document.getElementById('btn-confirm-proceed');
  proceedBtn.textContent = confirmText;
  proceedBtn.onclick = () => {
    closeModal('confirm-modal');
    if (onConfirm) onConfirm();
  };
  openModal('confirm-modal');
}

function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = msg;
    el.classList.remove('hidden');
  }
}

function hideFieldErrors(ids) {
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = '';
      el.classList.add('hidden');
    }
  });
}

/**
 * AUTENTIKASI
 */
function showAuthView() {
  document.getElementById('main-view').classList.add('hidden');
  document.getElementById('auth-view').classList.remove('hidden');
}

function showMainView() {
  document.getElementById('auth-view').classList.add('hidden');
  document.getElementById('main-view').classList.remove('hidden');
}

function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login-btn');
  const tabReg = document.getElementById('tab-register-btn');

  hideFieldErrors(['err-login-email', 'err-login-password', 'err-reg-name', 'err-reg-email', 'err-reg-password', 'err-reg-password-confirm']);
  document.getElementById('login-alert')?.classList.add('hidden');
  document.getElementById('register-alert')?.classList.add('hidden');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
    tabLogin.className = 'pb-3 text-sm font-semibold border-b-2 border-cyanbrand-500 text-slate-900 transition cursor-pointer';
    tabReg.className = 'pb-3 text-sm font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition cursor-pointer';
  } else {
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
    tabReg.className = 'pb-3 text-sm font-semibold border-b-2 border-cyanbrand-500 text-slate-900 transition cursor-pointer';
    tabLogin.className = 'pb-3 text-sm font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition cursor-pointer';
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
    const res = await apiFetch('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.data.token);
    appState.user = res.data.user;
    showToast('success', 'Berhasil Masuk', `Selamat datang kembali, ${res.data.user.name}!`);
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
    btn.textContent = 'Masuk ke Ruang Kerja TunTask';
  }
}

async function handleDemoLogin() {
  document.getElementById('login-email').value = 'demo@tuntask.test';
  document.getElementById('login-password').value = 'password123';
  switchAuthTab('login');
  await handleLoginSubmit(new Event('submit'));
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  hideFieldErrors(['err-reg-name', 'err-reg-email', 'err-reg-password', 'err-reg-password-confirm']);
  document.getElementById('register-alert')?.classList.add('hidden');

  const btn = document.getElementById('btn-submit-register');
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const password_confirmation = document.getElementById('reg-password-confirm').value;

  btn.disabled = true;
  btn.textContent = 'Mendaftarkan...';

  try {
    const res = await apiFetch('/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, password_confirmation }),
    });
    setToken(res.data.token);
    appState.user = res.data.user;
    showToast('success', 'Pendaftaran Berhasil', `Selamat datang, ${res.data.user.name}!`);
    await enterMainWorkspace();
  } catch (err) {
    if (err.status === 422 && err.payload?.errors) {
      if (err.payload.errors.name) showFieldError('err-reg-name', err.payload.errors.name[0]);
      if (err.payload.errors.email) showFieldError('err-reg-email', err.payload.errors.email[0]);
      if (err.payload.errors.password) showFieldError('err-reg-password', err.payload.errors.password[0]);
      if (err.payload.errors.password_confirmation) showFieldError('err-reg-password-confirm', err.payload.errors.password_confirmation[0]);
    } else {
      const alertEl = document.getElementById('register-alert');
      document.getElementById('register-alert-text').textContent = err.message;
      alertEl.classList.remove('hidden');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Buat Akun & Masuk';
  }
}

function confirmLogout() {
  openConfirmDialog({
    title: 'Keluar dari TunTask?',
    message: 'Token sesi aktif Anda akan dicabut dari server. Anda perlu masuk kembali untuk mengakses data tugas pribadi.',
    confirmText: 'Ya, Keluar',
    onConfirm: async () => {
      try {
        await apiFetch('/logout', { method: 'POST' });
      } catch {
        // Abaikan error saat logout
      }
      clearToken();
      appState.user = null;
      appState.courses = [];
      appState.tasks = [];
      appState.selectedTaskId = null;
      appState.drawerOpen = false;
      showAuthView();
      showToast('info', 'Berhasil Keluar', 'Sesi Anda telah diakhiri.');
    },
  });
}

/**
 * PENGAMBILAN DATA DARI REST API
 */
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

async function loadAllWorkspaceData() {
  appState.loading = true;
  appState.error = null;
  renderAllWorkspace();

  try {
    const queryString = buildTaskQueryString();
    const [meRes, coursesRes, tasksRes, dashRes, statsRes] = await Promise.all([
      appState.user ? Promise.resolve({ data: appState.user }) : apiFetch('/me'),
      apiFetch('/courses'),
      apiFetch(`/tasks?${queryString}`),
      apiFetch('/dashboard'),
      apiFetch('/statistics'),
    ]);

    appState.user = meRes.data;
    appState.courses = coursesRes.data || [];
    appState.tasks = tasksRes.data || [];
    appState.tasksMeta = tasksRes.meta || { current_page: 1, last_page: 1, per_page: 20, total: appState.tasks.length };
    appState.dashboard = dashRes.data;
    appState.statistics = statsRes.data;

    if (appState.tasks.length > 0 && !appState.tasks.some((t) => t.id === appState.selectedTaskId)) {
      appState.selectedTaskId = appState.tasks[0].id;
      appState.drawerOpen = window.innerWidth >= 1280;
    } else if (appState.tasks.length === 0) {
      appState.selectedTaskId = null;
      appState.drawerOpen = false;
    }
  } catch (err) {
    if (err.status !== 401) {
      appState.error = err.message || 'Gagal memuat data dari server.';
    }
  } finally {
    appState.loading = false;
    renderUserHeaderProfile();
    renderAllWorkspace();
  }
}

async function refreshTasksOnly() {
  appState.loading = true;
  appState.error = null;
  renderAllWorkspace();

  try {
    const queryString = buildTaskQueryString();
    const [coursesRes, tasksRes, dashRes, statsRes] = await Promise.all([
      apiFetch('/courses'),
      apiFetch(`/tasks?${queryString}`),
      apiFetch('/dashboard'),
      apiFetch('/statistics'),
    ]);

    appState.courses = coursesRes.data || [];
    appState.tasks = tasksRes.data || [];
    appState.tasksMeta = tasksRes.meta || { current_page: 1, last_page: 1, per_page: 20, total: appState.tasks.length };
    appState.dashboard = dashRes.data;
    appState.statistics = statsRes.data;
  } catch (err) {
    if (err.status !== 401) {
      appState.error = err.message || 'Gagal memuat daftar tugas.';
    }
  } finally {
    appState.loading = false;
    renderAllWorkspace();
  }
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

async function enterMainWorkspace() {
  showMainView();
  updateHeaderWIBClock();
  await loadAllWorkspaceData();
}

/**
 * NAVIGASI & SIDEBAR
 */
function switchSidebarSection(section) {
  appState.sidebarSection = section;
  closeMobileSidebar();
  renderAllWorkspace();
}

function switchTaskSubTab(subTab) {
  appState.taskSubTab = subTab;
  renderAllWorkspace();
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

function renderSidebarState() {
  const stats = appState.statistics || { total: 0, completion_percentage: 0 };
  document.getElementById('badge-total-tasks').textContent = stats.total ?? 0;
  document.getElementById('badge-total-courses').textContent = appState.courses.length;
  document.getElementById('badge-completion-pct').textContent = `${stats.completion_percentage ?? 0}%`;

  ['beranda', 'tugas', 'matkul', 'statistik'].forEach((sec) => {
    const btn = document.getElementById(`nav-${sec}`);
    if (!btn) return;
    if (appState.sidebarSection === sec) {
      btn.className = 'sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-200/80 text-slate-900 transition cursor-pointer';
    } else {
      btn.className = 'sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-200/60 transition cursor-pointer';
    }
  });

  const wsContainer = document.getElementById('sidebar-workspace-courses');
  if (!wsContainer) return;

  if (appState.courses.length === 0) {
    wsContainer.innerHTML = '<p class="sidebar-label px-2.5 py-2 text-[11px] text-slate-400">Belum ada mata kuliah.</p>';
    return;
  }

  wsContainer.innerHTML = appState.courses
    .map((c) => {
      const pal = getCoursePalette(c.id);
      const count = c.tasks_count ?? 0;
      const isActive = appState.sidebarSection === 'tugas' && String(appState.filters.course_id) === String(c.id);
      return `
        <button type="button" onclick="selectSidebarCourseFilter(${c.id})" title="${escapeHtml(c.name)} (${count} tugas)"
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition cursor-pointer ${
            isActive ? 'bg-cyanbrand-50 text-cyanbrand-700 font-semibold' : 'text-slate-600 hover:bg-slate-200/60 font-medium'
          }">
          <span class="flex items-center gap-2.5 min-w-0">
            <span class="w-2 h-2 rounded-full ${pal.dot} shrink-0"></span>
            <span class="sidebar-label truncate">${escapeHtml(c.name)}</span>
          </span>
          <span class="sidebar-label text-[10px] font-semibold ${isActive ? 'text-cyanbrand-700' : 'text-slate-400'}">${count}</span>
        </button>
      `;
    })
    .join('');
}

/**
 * FILTER & SORTING
 */
let searchDebounceTimer = null;
function handleQuickSearch(val) {
  appState.filters.search = val;
  appState.filters.page = 1;
  if (appState.sidebarSection !== 'tugas') {
    appState.sidebarSection = 'tugas';
  }
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => refreshTasksOnly(), 300);
}

function updateFilterParam(key, value) {
  appState.filters[key] = value;
  if (key !== 'page') appState.filters.page = 1;
  refreshTasksOnly();
}

function toggleOverdueFilter() {
  appState.filters.overdue = !appState.filters.overdue;
  appState.filters.page = 1;
  refreshTasksOnly();
}

function toggleSortOrder() {
  appState.filters.sort_order = appState.filters.sort_order === 'asc' ? 'desc' : 'asc';
  refreshTasksOnly();
}

function toggleDateRangePanel() {
  appState.dateRangeOpen = !appState.dateRangeOpen;
  renderAllWorkspace();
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
  refreshTasksOnly();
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
  refreshTasksOnly();
}

/**
 * RENDERING KONTEN UTAMA
 */
function renderAllWorkspace() {
  renderSidebarState();
  const workspace = document.getElementById('center-workspace');
  if (!workspace) return;

  if (appState.loading) {
    workspace.innerHTML = `
      <div class="flex flex-col items-center justify-center py-24 text-slate-500 gap-3">
        <div class="w-8 h-8 border-4 border-cyanbrand-200 border-t-cyanbrand-500 rounded-full animate-spin"></div>
        <p class="text-xs font-medium">Memuat data dari server...</p>
      </div>
    `;
    return;
  }

  if (appState.error) {
    workspace.innerHTML = `
      <div class="bg-red-50 border border-red-200 rounded-[20px] p-8 text-center max-w-md mx-auto my-10 space-y-3">
        <h3 class="text-sm font-bold text-red-900">Gagal Memuat Data</h3>
        <p class="text-xs text-red-700">${escapeHtml(appState.error)}</p>
        <button type="button" onclick="loadAllWorkspaceData()"
          class="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">
          Coba Lagi
        </button>
      </div>
    `;
    return;
  }

  if (appState.sidebarSection === 'beranda') {
    workspace.innerHTML = renderBerandaView();
  } else if (appState.sidebarSection === 'tugas') {
    workspace.innerHTML = renderTugasSayaView();
  } else if (appState.sidebarSection === 'matkul') {
    workspace.innerHTML = renderMataKuliahView();
  } else if (appState.sidebarSection === 'statistik') {
    workspace.innerHTML = renderStatistikView();
  }

  renderTaskDetailDrawer();
}

function renderPrioritySquareBadge(priority) {
  const cfg = {
    tinggi: { letter: 'T', label: 'Tinggi', bg: 'bg-[#EF4444]' },
    sedang: { letter: 'S', label: 'Sedang', bg: 'bg-[#F59E0B]' },
    rendah: { letter: 'R', label: 'Rendah', bg: 'bg-[#10B981]' },
  }[priority] || { letter: 'S', label: 'Sedang', bg: 'bg-[#F59E0B]' };

  return `<span title="Prioritas ${cfg.label}" class="inline-flex items-center justify-center w-5 h-5 rounded-md ${cfg.bg} text-white text-[11px] font-bold shrink-0">${cfg.letter}</span>`;
}

function renderCoursePillBadge(courseId, courseName) {
  const pal = getCoursePalette(courseId);
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-md ${pal.bg} ${pal.text} text-[11px] font-semibold truncate max-w-[165px]">${escapeHtml(courseName || 'Mata Kuliah')}</span>`;
}

function renderCircularProgressRing(percent) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  const r = 7.5;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (p / 100) * circumference;
  const strokeColor = p === 100 ? '#10B981' : '#0EA5E9';

  return `
    <div class="inline-flex items-center gap-1.5 shrink-0" title="Progres Pengerjaan: ${p}%">
      <svg class="w-4 h-4 -rotate-90" viewBox="0 0 20 20">
        <circle cx="10" cy="10" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="2.4"></circle>
        <circle cx="10" cy="10" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="2.4"
          stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" stroke-linecap="round"></circle>
      </svg>
      <span class="text-[11px] font-semibold text-slate-600 font-mono">${p}%</span>
    </div>
  `;
}

function renderTugasSayaView() {
  const courses = appState.courses;
  const tasks = appState.tasks;
  const stats = appState.statistics || { total: 0 };
  const f = appState.filters;
  const activeCourseObj = courses.find((c) => String(c.id) === String(f.course_id));
  const hasAnyFilter = Boolean(f.search || f.course_id || f.priority || f.status || f.overdue || f.deadline_from || f.deadline_to);

  const subTabs = [
    { id: 'papan', label: 'Papan' },
    { id: 'daftar', label: 'Daftar' },
    { id: 'ringkasan', label: 'Ringkasan' },
    { id: 'kalender', label: 'Kalender' },
  ];

  let subContentHtml = '';
  if (courses.length === 0) {
    subContentHtml = renderEmptyStateHtml({
      title: 'Belum Ada Mata Kuliah Terdaftar',
      desc: 'Setiap tugas kuliah terhubung ke satu mata kuliah. Silakan tambahkan mata kuliah terlebih dahulu.',
      actionLabel: '+ Tambah Mata Kuliah Pertama',
      actionFn: 'openCourseModal()',
    });
  } else if ((stats.total ?? 0) === 0 && !hasAnyFilter) {
    subContentHtml = renderEmptyStateHtml({
      title: 'Daftar Tugas Masih Kosong',
      desc: 'Mulai catat tugas kuliah Anda lengkap dengan tenggat waktu WIB dan skala prioritas.',
      actionLabel: '+ Buat Tugas Pertama',
      actionFn: 'openTaskModal()',
    });
  } else if (tasks.length === 0 && appState.taskSubTab !== 'ringkasan') {
    subContentHtml = renderEmptyStateHtml({
      title: 'Tidak Ada Tugas yang Sesuai Filter',
      desc: 'Kombinasi penyaringan saat ini tidak menemukan tugas yang cocok. Coba ubah kriteria atau atur ulang filter.',
      actionLabel: 'Reset Semua Filter',
      actionFn: 'resetAllFilters()',
    });
  } else if (appState.taskSubTab === 'papan') {
    subContentHtml = renderKanbanBoardHtml(tasks);
  } else if (appState.taskSubTab === 'daftar') {
    subContentHtml = renderTaskListTableHtml(tasks);
  } else if (appState.taskSubTab === 'ringkasan') {
    subContentHtml = renderStatisticsChartsHtml(appState.statistics, appState.dashboard);
  } else if (appState.taskSubTab === 'kalender') {
    subContentHtml = renderCalendarTimelineHtml(tasks);
  }

  return `
    <div class="space-y-4">
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2.5">
            <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Tugas Saya</h1>
            ${activeCourseObj ? `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyanbrand-50 text-cyanbrand-700 border border-cyanbrand-200">${escapeHtml(activeCourseObj.name)}</span>` : ''}
          </div>
          <span class="text-xs text-slate-500">Menampilkan <strong>${tasks.length}</strong> dari ${appState.tasksMeta.total ?? tasks.length} tugas</span>
        </div>

        <div class="flex items-center justify-between border-b border-slate-200/80 overflow-x-auto">
          <div class="flex items-center gap-5">
            ${subTabs
              .map((t) => {
                const active = appState.taskSubTab === t.id;
                return `
                  <button type="button" onclick="switchTaskSubTab('${t.id}')"
                    class="pb-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition cursor-pointer ${
                      active ? 'border-cyanbrand-500 text-cyanbrand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                    }">
                    ${t.label}
                  </button>
                `;
              })
              .join('')}
          </div>

          ${
            appState.selectedTaskId && !appState.drawerOpen
              ? '<button type="button" onclick="reopenDetailDrawer()" class="text-xs font-semibold text-cyanbrand-600 hover:text-cyanbrand-700 pb-2 cursor-pointer whitespace-nowrap">Buka Laci Detail &rarr;</button>'
              : ''
          }
        </div>
      </div>

      <!-- Bilah Filter & Sorting -->
      <div class="bg-[#F8F9FA] border border-slate-200/80 rounded-2xl p-2.5 space-y-2">
        <div class="flex flex-wrap items-center gap-2">
          <select aria-label="Filter Mata Kuliah" onchange="updateFilterParam('course_id', this.value)"
            class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-cyanbrand-500 outline-none cursor-pointer">
            <option value="">Semua Mata Kuliah</option>
            ${courses.map((c) => `<option value="${c.id}" ${String(f.course_id) === String(c.id) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>

          <select aria-label="Filter Prioritas" onchange="updateFilterParam('priority', this.value)"
            class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-cyanbrand-500 outline-none cursor-pointer">
            <option value="">Semua Prioritas</option>
            <option value="tinggi" ${f.priority === 'tinggi' ? 'selected' : ''}>Tinggi</option>
            <option value="sedang" ${f.priority === 'sedang' ? 'selected' : ''}>Sedang</option>
            <option value="rendah" ${f.priority === 'rendah' ? 'selected' : ''}>Rendah</option>
          </select>

          <select aria-label="Filter Status" onchange="updateFilterParam('status', this.value)"
            class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-cyanbrand-500 outline-none cursor-pointer">
            <option value="">Semua Status</option>
            <option value="belum_dimulai" ${f.status === 'belum_dimulai' ? 'selected' : ''}>Belum Dimulai</option>
            <option value="sedang_dikerjakan" ${f.status === 'sedang_dikerjakan' ? 'selected' : ''}>Sedang Dikerjakan</option>
            <option value="selesai" ${f.status === 'selesai' ? 'selected' : ''}>Selesai</option>
          </select>

          <button type="button" onclick="toggleOverdueFilter()"
            class="h-8 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
              f.overdue ? 'bg-red-50 border-red-300 text-red-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }">
            <span class="w-1.5 h-1.5 rounded-full ${f.overdue ? 'bg-red-600' : 'bg-slate-400'}"></span>
            <span>Terlambat</span>
          </button>

          <button type="button" onclick="toggleDateRangePanel()"
            class="h-8 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
              appState.dateRangeOpen || f.deadline_from || f.deadline_to
                ? 'bg-cyanbrand-50 border-cyanbrand-200 text-cyanbrand-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }">
            <span>Rentang Tanggal</span>
          </button>

          <div class="ml-auto flex items-center gap-1.5">
            <select aria-label="Urutkan berdasarkan" onchange="updateFilterParam('sort_by', this.value)"
              class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-cyanbrand-500 outline-none cursor-pointer">
              <option value="deadline" ${f.sort_by === 'deadline' ? 'selected' : ''}>Urut: Tenggat</option>
              <option value="priority" ${f.sort_by === 'priority' ? 'selected' : ''}>Urut: Prioritas</option>
            </select>

            <button type="button" onclick="toggleSortOrder()" title="Ubah arah urutan"
              class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer">
              <span>${f.sort_order === 'asc' ? '↑ Terdekat' : '↓ Terjauh'}</span>
            </button>

            ${
              hasAnyFilter
                ? '<button type="button" onclick="resetAllFilters()" class="h-8 px-2.5 rounded-xl text-xs font-semibold text-cyanbrand-700 hover:bg-cyanbrand-50 transition cursor-pointer">Reset</button>'
                : ''
            }
          </div>
        </div>

        ${
          appState.dateRangeOpen || f.deadline_from || f.deadline_to
            ? `
            <div class="pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-2 text-xs">
              <span class="text-slate-500 font-medium">Rentang Tenggat (WIB):</span>
              <input type="date" aria-label="Dari tanggal" value="${f.deadline_from}" onchange="updateFilterParam('deadline_from', this.value)"
                class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 outline-none" />
              <span class="text-slate-400">s/d</span>
              <input type="date" aria-label="Sampai tanggal" value="${f.deadline_to}" onchange="updateFilterParam('deadline_to', this.value)"
                class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 outline-none" />
            </div>
          `
            : ''
        }
      </div>

      <div>${subContentHtml}</div>
    </div>
  `;
}

function renderKanbanBoardHtml(tasks) {
  const columns = [
    { status: 'belum_dimulai', title: 'Belum Dimulai', dotColor: 'bg-[#F59E0B]', items: tasks.filter((t) => t.status === 'belum_dimulai') },
    { status: 'sedang_dikerjakan', title: 'Sedang Dikerjakan', dotColor: 'bg-[#0EA5E9]', items: tasks.filter((t) => t.status === 'sedang_dikerjakan') },
    { status: 'selesai', title: 'Selesai', dotColor: 'bg-[#10B981]', items: tasks.filter((t) => t.status === 'selesai') },
  ];

  return `
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
      ${columns
        .map(
          (col) => `
          <section aria-label="Kolom ${col.title}"
            ondragover="handleColumnDragOver(event)"
            ondragleave="handleColumnDragLeave(event)"
            ondrop="handleColumnDrop(event, '${col.status}')"
            class="kanban-column bg-[#F4F5F7] rounded-[18px] p-3 border border-slate-200/70 min-h-[380px] transition-colors">

            <div class="flex items-center justify-between px-1 pb-3">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full ${col.dotColor}"></span>
                <h2 class="text-xs font-bold text-slate-800">${col.title}</h2>
                <span class="text-xs font-semibold text-slate-400">${col.items.length}</span>
              </div>
              <button type="button" onclick="openTaskModal()" title="Tambah tugas baru"
                class="w-6 h-6 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white flex items-center justify-center transition cursor-pointer">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
              </button>
            </div>

            <div class="space-y-2.5">
              ${
                col.items.length === 0
                  ? `<div class="rounded-2xl border border-dashed border-slate-300/80 py-8 px-3 text-center text-[11px] text-slate-400">
                      Tidak ada tugas di kolom ini.<br/>Seret kartu ke sini untuk mengubah status.
                    </div>`
                  : col.items
                      .map((task) => {
                        const courseName = task.course?.name || 'Mata Kuliah';
                        const overdue = Boolean(task.is_overdue);
                        const isSelected = appState.selectedTaskId === task.id && appState.drawerOpen;
                        const countdownText = formatDeadlineCountdown(task.deadline, task.status === 'selesai');

                        return `
                          <article draggable="true"
                            ondragstart="handleCardDragStart(event, ${task.id})"
                            ondragend="handleCardDragEnd(event)"
                            onclick="selectTaskForDrawer(${task.id})"
                            class="kanban-card bg-white rounded-[16px] p-3.5 shadow-card hover:shadow-card-hover transition-all cursor-pointer border ${
                              isSelected
                                ? 'border-cyanbrand-500 ring-2 ring-cyanbrand-500/20'
                                : overdue
                                ? 'border-red-300'
                                : 'border-slate-200/80'
                            }">

                            <div class="flex items-center justify-between gap-2 mb-2.5">
                              <div class="flex items-center gap-1.5 min-w-0">
                                ${renderPrioritySquareBadge(task.priority)}
                                ${renderCoursePillBadge(task.course_id, courseName)}
                              </div>
                              ${overdue ? '<span class="px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold shrink-0">Terlambat</span>' : ''}
                            </div>

                            <h3 class="text-[13px] font-bold text-slate-900 leading-snug mb-1.5 line-clamp-2">
                              ${escapeHtml(task.title)}
                            </h3>

                            <div class="flex items-center justify-between gap-2 text-[11px] mb-3 ${overdue ? 'text-red-600 font-semibold' : 'text-slate-500'}">
                              <span class="inline-flex items-center gap-1.5 truncate">
                                <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                <span class="truncate">${formatWIBShort(task.deadline)}</span>
                              </span>
                              <span class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold shrink-0 ${
                                task.status === 'selesai'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : overdue
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-slate-100 text-slate-600'
                              }">${countdownText}</span>
                            </div>

                            <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                              <span class="text-[11px] text-slate-400 truncate">${task.description ? 'Ada catatan' : 'Tanpa catatan'}</span>
                              ${renderCircularProgressRing(task.progress)}
                            </div>
                          </article>
                        `;
                      })
                      .join('')
              }
            </div>
          </section>
        `
        )
        .join('')}
    </div>
  `;
}

/**
 * DRAG & DROP KANBAN -> PATCH /tasks/{id}/progress
 */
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

  const task = appState.tasks.find((t) => t.id === taskId);
  if (!task || task.status === targetStatus) return;

  let newProgress = 0;
  if (targetStatus === 'belum_dimulai') newProgress = 0;
  else if (targetStatus === 'sedang_dikerjakan') newProgress = 50;
  else if (targetStatus === 'selesai') newProgress = 100;

  try {
    await apiFetch(`/tasks/${taskId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ status: targetStatus, progress: newProgress }),
    });
    appState.selectedTaskId = taskId;
    showToast('success', 'Status Diperbarui', `"${task.title}" dipindahkan ke ${formatStatusLabel(targetStatus)} (${newProgress}%).`);
    await refreshTasksOnly();
  } catch (err) {
    showToast('error', 'Gagal Memperbarui Status', err.message);
  }
}

/**
 * LACI DETAIL TUGAS
 */
function selectTaskForDrawer(taskId) {
  appState.selectedTaskId = taskId;
  appState.drawerOpen = true;
  renderAllWorkspace();
}

function closeDetailDrawer() {
  appState.drawerOpen = false;
  renderTaskDetailDrawer();
}

function reopenDetailDrawer() {
  appState.drawerOpen = true;
  renderAllWorkspace();
}

function renderTaskDetailDrawer() {
  const drawer = document.getElementById('task-detail-drawer');
  const backdrop = document.getElementById('detail-drawer-backdrop');
  if (!drawer) return;

  const task = appState.tasks.find((t) => t.id === appState.selectedTaskId);
  if (!appState.drawerOpen || !task || appState.sidebarSection !== 'tugas') {
    drawer.classList.add('hidden');
    backdrop?.classList.add('hidden');
    return;
  }

  drawer.classList.remove('hidden');
  if (window.innerWidth < 1280) backdrop?.classList.remove('hidden');
  else backdrop?.classList.add('hidden');

  const overdue = Boolean(task.is_overdue);
  const dtParts = extractWIBDateAndTime(task.deadline);

  drawer.innerHTML = `
    <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
      <div class="flex items-center gap-1.5">
        ${renderPrioritySquareBadge(task.priority)}
        <span class="text-[11px] font-semibold text-slate-500">Detail Tugas</span>
        ${overdue ? '<span class="px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold">Terlambat</span>' : ''}
      </div>

      <div class="flex items-center gap-1">
        <button type="button" onclick="openTaskModal(${task.id})" title="Ubah Detail Tugas"
          class="w-7 h-7 rounded-lg text-slate-500 hover:text-cyanbrand-700 hover:bg-cyanbrand-50 flex items-center justify-center transition cursor-pointer">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
        </button>
        <button type="button" onclick="confirmDeleteTask(${task.id})" title="Hapus Tugas"
          class="w-7 h-7 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition cursor-pointer">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        </button>
        <button type="button" onclick="closeDetailDrawer()" title="Tutup Laci Detail"
          class="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer text-base">&times;</button>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto p-5 space-y-4">
      <div>
        <h2 class="text-base font-bold text-slate-900 leading-snug">${escapeHtml(task.title)}</h2>
        <p class="text-[11px] font-mono text-cyanbrand-700 mt-1">${formatDeadlineCountdown(task.deadline, task.status === 'selesai')} &bull; ${formatWIBDisplay(task.deadline)}</p>
      </div>

      <div class="space-y-2.5 text-xs border-y border-slate-100 py-3.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-500 font-medium">Mata Kuliah</span>
          <span class="font-semibold text-slate-800">${escapeHtml(task.course?.name || '-')}</span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-500 font-medium">Prioritas</span>
          <span class="font-semibold text-slate-800">${capitalize(task.priority)}</span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-500 font-medium">Tenggat (WIB)</span>
          <span class="font-mono text-[11px] text-slate-800">${dtParts.date} ${dtParts.time} WIB</span>
        </div>
      </div>

      <div>
        <span class="block text-xs font-semibold text-slate-700 mb-1.5">Deskripsi</span>
        <div class="p-3 rounded-xl bg-[#F8F9FA] border border-slate-200/80 text-xs text-slate-700 leading-relaxed min-h-[60px]">
          ${task.description ? escapeHtml(task.description) : '<span class="text-slate-400 italic">Tidak ada catatan deskripsi.</span>'}
        </div>
      </div>

      <form onsubmit="handleDrawerProgressSave(event, ${task.id})" class="space-y-3 pt-2 border-t border-slate-100">
        <div class="bg-[#F8F9FA] rounded-2xl p-3.5 border border-slate-200/80 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-800">Status & Progres</span>
            ${renderCircularProgressRing(task.progress)}
          </div>

          <select id="drawer-status-select" onchange="handleDrawerStatusChange(this.value)"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:border-cyanbrand-500 outline-none">
            <option value="belum_dimulai" ${task.status === 'belum_dimulai' ? 'selected' : ''}>Belum Dimulai (Wajib 0%)</option>
            <option value="sedang_dikerjakan" ${task.status === 'sedang_dikerjakan' ? 'selected' : ''}>Sedang Dikerjakan (1–99%)</option>
            <option value="selesai" ${task.status === 'selesai' ? 'selected' : ''}>Selesai (Wajib 100%)</option>
          </select>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label for="drawer-progress-range" class="text-xs font-semibold text-slate-700">Persentase Progres</label>
              <div class="flex items-center gap-1">
                <input id="drawer-progress-number" type="number" min="0" max="100" value="${task.progress}"
                  oninput="syncDrawerProgressInputs(this.value, 'number')"
                  class="w-14 px-2 py-0.5 rounded-lg border border-slate-300 text-xs font-mono font-bold text-right text-slate-900" />
                <span class="text-xs text-slate-500 font-mono">%</span>
              </div>
            </div>
            <input id="drawer-progress-range" type="range" min="0" max="100" value="${task.progress}"
              oninput="syncDrawerProgressInputs(this.value, 'range')"
              class="w-full accent-[#0EA5E9] cursor-pointer" />
          </div>

          <div class="grid grid-cols-5 gap-1.5 pt-1">
            ${[0, 25, 50, 75, 100]
              .map(
                (pct) => `
                <button type="button" onclick="applyQuickProgressPreset(${pct})"
                  class="py-1 rounded-lg border border-slate-200 bg-white hover:bg-cyanbrand-50 hover:border-cyanbrand-300 text-[11px] font-mono font-semibold text-slate-700 transition cursor-pointer">
                  ${pct}%
                </button>
              `
              )
              .join('')}
          </div>
          <p id="err-drawer-progress" class="hidden text-xs text-red-600 font-medium"></p>
        </div>

        <button type="submit" id="btn-save-drawer-progress"
          class="w-full py-2.5 px-4 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition cursor-pointer">
          Simpan Status & Progres
        </button>
      </form>
    </div>
  `;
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

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    await apiFetch(`/tasks/${taskId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ status, progress }),
    });
    showToast('success', 'Progres Tersimpan', `Status "${formatStatusLabel(status)}" (${progress}%) berhasil diperbarui.`);
    await refreshTasksOnly();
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

/**
 * CRUD TUGAS & MATA KULIAH
 */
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
    const task = appState.tasks.find((t) => t.id === taskId);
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
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    if (idVal) {
      await apiFetch(`/tasks/${idVal}`, {
        method: 'PUT',
        body: JSON.stringify({ course_id, title, description: description || null, deadline, priority }),
      });
      showToast('success', 'Tugas Diperbarui', `"${title}" berhasil disimpan.`);
    } else {
      const res = await apiFetch('/tasks', {
        method: 'POST',
        body: JSON.stringify({ course_id, title, description: description || null, deadline, priority }),
      });
      appState.selectedTaskId = res.data.id;
      appState.drawerOpen = window.innerWidth >= 1280;
      showToast('success', 'Tugas Ditambahkan', `"${title}" berhasil ditambahkan.`);
    }
    closeModal('task-modal');
    await refreshTasksOnly();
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
  const task = appState.tasks.find((t) => t.id === taskId);
  if (!task) return;

  openConfirmDialog({
    title: 'Hapus Tugas?',
    message: `Tugas "${task.title}" akan dihapus secara permanen dari daftar dan statistik Anda.`,
    confirmText: 'Ya, Hapus Tugas',
    onConfirm: async () => {
      try {
        await apiFetch(`/tasks/${taskId}`, { method: 'DELETE' });
        if (appState.selectedTaskId === taskId) {
          appState.selectedTaskId = null;
          appState.drawerOpen = false;
        }
        showToast('success', 'Tugas Dihapus', `"${task.title}" berhasil dihapus.`);
        await refreshTasksOnly();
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
    if (idVal) {
      await apiFetch(`/courses/${idVal}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
      showToast('success', 'Mata Kuliah Diperbarui', `Nama mata kuliah diubah menjadi "${name}".`);
    } else {
      await apiFetch('/courses', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      showToast('success', 'Mata Kuliah Ditambahkan', `"${name}" berhasil ditambahkan.`);
    }
    closeModal('course-modal');
    await refreshTasksOnly();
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
        await apiFetch(`/courses/${courseId}`, { method: 'DELETE' });
        if (String(appState.filters.course_id) === String(courseId)) {
          appState.filters.course_id = '';
        }
        showToast('success', 'Mata Kuliah Dihapus', `"${course.name}" berhasil dihapus.`);
        await refreshTasksOnly();
      } catch (err) {
        showToast('error', 'Penghapusan Ditolak', err.message);
      }
    },
  });
}

/**
 * DAFTAR TABEL, KALENDER, BERANDA, MATA KULIAH & STATISTIK
 */
function renderTaskListTableHtml(tasks) {
  const meta = appState.tasksMeta;

  return `
    <div class="bg-white rounded-[18px] border border-slate-200/80 overflow-hidden shadow-card">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-[#F8F9FA] border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th class="py-3 px-4">Tugas</th>
              <th class="py-3 px-3">Mata Kuliah</th>
              <th class="py-3 px-3">Tenggat (WIB)</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 px-4 text-right">Progres</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            ${tasks
              .map((task) => {
                const overdue = Boolean(task.is_overdue);
                const isSelected = appState.selectedTaskId === task.id && appState.drawerOpen;
                const statusBadge = {
                  belum_dimulai: 'bg-amber-50 text-amber-800 border-amber-200',
                  sedang_dikerjakan: 'bg-sky-50 text-sky-700 border-sky-200',
                  selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                }[task.status];

                return `
                  <tr onclick="selectTaskForDrawer(${task.id})"
                    class="hover:bg-slate-50/90 transition cursor-pointer ${isSelected ? 'bg-cyanbrand-50/60' : ''}">
                    <td class="py-3 px-4">
                      <div class="flex items-center gap-2.5">
                        ${renderPrioritySquareBadge(task.priority)}
                        <span class="font-bold text-slate-900">${escapeHtml(task.title)}</span>
                        ${overdue ? '<span class="px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold">Terlambat</span>' : ''}
                      </div>
                    </td>
                    <td class="py-3 px-3">
                      ${renderCoursePillBadge(task.course_id, task.course?.name || 'Mata Kuliah')}
                    </td>
                    <td class="py-3 px-3 font-mono text-[11px] ${overdue ? 'text-red-600 font-semibold' : 'text-slate-600'}">
                      ${formatWIBShort(task.deadline)}
                    </td>
                    <td class="py-3 px-3">
                      <span class="px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusBadge}">
                        ${formatStatusLabel(task.status)}
                      </span>
                    </td>
                    <td class="py-3 px-4 text-right">
                      <div class="inline-flex justify-end">${renderCircularProgressRing(task.progress)}</div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
      <div class="px-4 py-2.5 bg-[#F8F9FA] border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-500">
        <span>Halaman <strong>${meta.current_page}</strong> dari ${meta.last_page} (${meta.total} tugas)</span>
        <div class="flex items-center gap-1.5">
          <button type="button" ${meta.current_page <= 1 ? 'disabled' : ''} onclick="updateFilterParam('page', ${meta.current_page - 1})"
            class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 text-xs font-semibold text-slate-700 cursor-pointer">Sebelumnya</button>
          <button type="button" ${meta.current_page >= meta.last_page ? 'disabled' : ''} onclick="updateFilterParam('page', ${meta.current_page + 1})"
            class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 text-xs font-semibold text-slate-700 cursor-pointer">Berikutnya</button>
        </div>
      </div>
    </div>
  `;
}

function showChartTooltip(e, htmlContent) {
  const tip = document.getElementById('chart-tooltip');
  if (!tip) return;
  tip.innerHTML = htmlContent;
  tip.classList.remove('hidden');
  const x = Math.min(window.innerWidth - 260, e.clientX + 14);
  const y = Math.min(window.innerHeight - 100, e.clientY + 14);
  tip.style.left = `${Math.max(12, x)}px`;
  tip.style.top = `${Math.max(12, y)}px`;
}

function hideChartTooltip() {
  document.getElementById('chart-tooltip')?.classList.add('hidden');
}

function renderStatisticsChartsHtml(stats, dashboard) {
  const s = stats || {
    total: 0,
    belum_dimulai: 0,
    sedang_dikerjakan: 0,
    selesai: 0,
    terlambat: 0,
    completion_percentage: 0,
    by_priority: { tinggi: 0, sedang: 0, rendah: 0 },
    by_course: [],
    weekly_deadlines: [],
  };
  const nearestTasks = dashboard?.nearest_tasks || [];

  const r = 42;
  const circ = 2 * Math.PI * r;
  const segments = [
    { label: 'Selesai', count: s.selesai, color: '#10B981' },
    { label: 'Sedang Dikerjakan', count: s.sedang_dikerjakan, color: '#0EA5E9' },
    { label: 'Belum Dimulai', count: s.belum_dimulai, color: '#F59E0B' },
  ];

  let cumulativeLen = 0;
  const donutCirclesHtml =
    s.total === 0
      ? `<circle cx="55" cy="55" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="14"></circle>`
      : segments
          .map((seg) => {
            if (seg.count === 0) return '';
            const segLen = (seg.count / s.total) * circ;
            const pct = ((seg.count / s.total) * 100).toFixed(0);
            const dashOffset = -cumulativeLen;
            cumulativeLen += segLen;
            const tipText = `<strong>${seg.label}</strong>: ${seg.count} tugas (${pct}%)`;
            return `
              <circle class="donut-segment" cx="55" cy="55" r="${r}" fill="none"
                stroke="${seg.color}" stroke-width="14"
                stroke-dasharray="${segLen.toFixed(2)} ${circ.toFixed(2)}"
                stroke-dashoffset="${dashOffset.toFixed(2)}"
                data-tooltip="${escapeHtml(tipText)}"
                onmousemove="showChartTooltip(event, this.dataset.tooltip)"
                onmouseleave="hideChartTooltip()"></circle>
            `;
          })
          .join('');

  const days7 = s.weekly_deadlines || [];
  const maxDayCount = Math.max(1, ...days7.map((d) => d.count));

  const prioData = [
    { label: 'Tinggi', count: s.by_priority?.tinggi ?? 0, bg: 'bg-[#EF4444]', pill: 'bg-red-50 text-red-700' },
    { label: 'Sedang', count: s.by_priority?.sedang ?? 0, bg: 'bg-[#F59E0B]', pill: 'bg-amber-50 text-amber-800' },
    { label: 'Rendah', count: s.by_priority?.rendah ?? 0, bg: 'bg-[#10B981]', pill: 'bg-emerald-50 text-emerald-700' },
  ];

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div class="bg-[#F8F9FA] rounded-[18px] p-4 border border-slate-200/80">
          <span class="text-[11px] font-semibold text-slate-500 block">Total Tugas</span>
          <span class="text-2xl font-extrabold font-display tabular-nums text-slate-900 mt-1 block">${s.total}</span>
        </div>
        <div class="bg-[#F8F9FA] rounded-[18px] p-4 border border-slate-200/80">
          <span class="text-[11px] font-semibold text-amber-700 block">Belum Dimulai</span>
          <span class="text-2xl font-extrabold font-display tabular-nums text-slate-900 mt-1 block">${s.belum_dimulai}</span>
        </div>
        <div class="bg-[#F8F9FA] rounded-[18px] p-4 border border-slate-200/80">
          <span class="text-[11px] font-semibold text-cyanbrand-700 block">Sedang Dikerjakan</span>
          <span class="text-2xl font-extrabold font-display tabular-nums text-slate-900 mt-1 block">${s.sedang_dikerjakan}</span>
        </div>
        <div class="bg-[#F8F9FA] rounded-[18px] p-4 border border-slate-200/80">
          <span class="text-[11px] font-semibold text-emerald-700 block">Selesai</span>
          <span class="text-2xl font-extrabold font-display tabular-nums text-emerald-600 mt-1 block">${s.selesai}</span>
        </div>
        <div class="bg-red-50/60 rounded-[18px] p-4 border border-red-200/80 col-span-2 sm:col-span-1">
          <span class="text-[11px] font-semibold text-red-700 block">Terlambat (WIB)</span>
          <span class="text-2xl font-extrabold font-display tabular-nums text-red-600 mt-1 block">${s.terlambat}</span>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <div class="bg-white rounded-[20px] p-5 border border-slate-200/80 shadow-card flex flex-col justify-between">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Komposisi Status Tugas</h3>
              <p class="text-[11px] text-slate-500">Proporsi tugas selesai dari seluruh tugas</p>
            </div>
            <span class="text-xs font-mono font-bold text-cyanbrand-700 bg-cyanbrand-50 px-2.5 py-1 rounded-lg">${s.completion_percentage}% Tuntas</span>
          </div>

          <div class="flex flex-col sm:flex-row items-center gap-6 my-auto">
            <div class="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg class="w-full h-full -rotate-90" viewBox="0 0 110 110">${donutCirclesHtml}</svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span class="text-xl font-extrabold font-display tabular-nums text-slate-900 leading-none">${s.completion_percentage}%</span>
                <span class="text-[10px] font-medium text-slate-400 mt-1">Selesai</span>
              </div>
            </div>

            <div class="flex-1 w-full space-y-2.5">
              ${segments
                .map((seg) => {
                  const pct = s.total > 0 ? Math.round((seg.count / s.total) * 100) : 0;
                  return `
                    <div class="flex items-center justify-between text-xs">
                      <span class="flex items-center gap-2 text-slate-700 font-medium">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${seg.color}"></span>
                        <span>${seg.label}</span>
                      </span>
                      <span class="font-mono font-semibold text-slate-800 tabular-nums">${seg.count} <span class="text-slate-400 font-normal">(${pct}%)</span></span>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>

        <div class="bg-white rounded-[20px] p-5 border border-slate-200/80 shadow-card flex flex-col justify-between">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Radar Tenggat 7 Hari ke Depan</h3>
              <p class="text-[11px] text-slate-500">Kepadatan deadline tugas aktif per hari (WIB)</p>
            </div>
            <span class="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">Minggu Ini</span>
          </div>

          <div class="grid grid-cols-7 gap-2 items-end h-32 pt-4 px-1">
            ${days7
              .map((d) => {
                const barHeightPct = d.count === 0 ? 10 : Math.max(24, Math.round((d.count / maxDayCount) * 100));
                const tipHtml =
                  d.count === 0
                    ? `<strong>${d.label} (${d.date_label})</strong><br/>Bebas deadline tugas!`
                    : `<strong>${d.label} (${d.date_label}) &bull; ${d.count} tugas</strong><br/>&bull; ${d.titles.map(escapeHtml).join('<br/>&bull; ')}`;
                return `
                  <div class="flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
                    data-tooltip="${escapeHtml(tipHtml)}"
                    onmousemove="showChartTooltip(event, this.dataset.tooltip)"
                    onmouseleave="hideChartTooltip()">
                    <span class="text-[10px] font-mono font-bold ${d.count > 0 ? 'text-cyanbrand-700' : 'text-slate-300'}">${d.count}</span>
                    <div class="w-full max-w-[30px] rounded-t-xl transition-all duration-200 ${
                      d.count > 0
                        ? 'bg-gradient-to-t from-cyanbrand-500 to-sky-400 group-hover:from-cyanbrand-600 group-hover:to-sky-500 shadow-2xs'
                        : 'bg-slate-100'
                    }" style="height: ${barHeightPct}%"></div>
                    <div class="text-center leading-tight">
                      <span class="text-[10px] font-bold text-slate-700 block">${d.label}</span>
                      <span class="text-[9px] font-mono text-slate-400 block">${d.date_label}</span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <div class="bg-white rounded-[20px] p-5 border border-slate-200/80 shadow-card">
          <h3 class="text-sm font-bold text-slate-900 mb-1">Progres per Mata Kuliah</h3>
          <p class="text-[11px] text-slate-500 mb-4">Perbandingan ketuntasan tugas di setiap mata kuliah aktif</p>

          <div class="space-y-3.5">
            ${
              (s.by_course || []).length === 0
                ? '<p class="text-xs text-slate-400 py-6 text-center">Belum ada mata kuliah.</p>'
                : s.by_course
                    .map((c) => {
                      const pal = getCoursePalette(c.id);
                      return `
                        <div>
                          <div class="flex items-center justify-between text-xs mb-1.5">
                            <span class="flex items-center gap-2 font-semibold text-slate-800 truncate pr-2">
                              <span class="w-2.5 h-2.5 rounded-full ${pal.dot} shrink-0"></span>
                              <span class="truncate">${escapeHtml(c.name)}</span>
                            </span>
                            <span class="font-mono text-[11px] font-semibold text-slate-600 shrink-0 tabular-nums">${c.selesai}/${c.total} (${c.completion_percentage}%)</span>
                          </div>
                          <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div class="h-full rounded-full transition-all duration-300" style="width: ${c.completion_percentage}%; background-color: ${pal.bar}"></div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
        </div>

        <div class="bg-white rounded-[20px] p-5 border border-slate-200/80 shadow-card flex flex-col justify-between gap-4">
          <div>
            <h3 class="text-sm font-bold text-slate-900 mb-1">Distribusi Skala Prioritas</h3>
            <p class="text-[11px] text-slate-500 mb-3">Sebaran tingkat urgensi seluruh tugas kuliah</p>

            <div class="h-3 rounded-full bg-slate-100 overflow-hidden flex gap-0.5 mb-2.5">
              ${
                s.total === 0
                  ? ''
                  : prioData
                      .map((p) => {
                        const w = (p.count / s.total) * 100;
                        return w > 0 ? `<div class="${p.bg} h-full" style="width: ${w}%" title="${p.label}: ${p.count} tugas"></div>` : '';
                      })
                      .join('')
              }
            </div>

            <div class="flex flex-wrap items-center gap-2">
              ${prioData
                .map((p) => `<span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold ${p.pill}">${p.label}: <strong>${p.count}</strong></span>`)
                .join('')}
            </div>
          </div>

          <div class="pt-3 border-t border-slate-100">
            <h4 class="text-xs font-bold text-slate-800 mb-2.5">5 Tenggat Terdekat (Belum Selesai)</h4>
            ${
              nearestTasks.length === 0
                ? '<p class="text-xs text-slate-400 py-3 text-center">Semua tugas sudah tuntas!</p>'
                : `<div class="space-y-2">
                    ${nearestTasks
                      .map((t) => {
                        const ov = Boolean(t.is_overdue);
                        return `
                          <div onclick="appState.selectedTaskId=${t.id}; appState.drawerOpen=true; switchSidebarSection('tugas');"
                            class="p-2.5 rounded-xl bg-[#F8F9FA] hover:bg-slate-100 border border-slate-200/70 flex items-center justify-between gap-2.5 cursor-pointer transition">
                            <div class="flex items-center gap-2 min-w-0">
                              ${renderPrioritySquareBadge(t.priority)}
                              <div class="min-w-0">
                                <p class="text-xs font-bold text-slate-900 truncate">${escapeHtml(t.title)}</p>
                                <p class="text-[10px] text-slate-500 truncate">${escapeHtml(t.course?.name || '')} &bull; ${formatWIBShort(t.deadline)}</p>
                              </div>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                              ${ov ? '<span class="px-1.5 py-0.5 rounded bg-red-50 text-red-600 text-[10px] font-bold">Terlambat</span>' : ''}
                              ${renderCircularProgressRing(t.progress)}
                            </div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderCalendarTimelineHtml(tasks) {
  const grouped = new Map();
  tasks.forEach((t) => {
    const dt = extractWIBDateAndTime(t.deadline);
    if (!grouped.has(dt.date)) grouped.set(dt.date, []);
    grouped.get(dt.date).push(t);
  });
  const dates = Array.from(grouped.keys()).sort();

  return `
    <div class="space-y-3">
      ${dates
        .map((dateKey) => {
          const items = grouped.get(dateKey);
          const sampleDisplay = formatWIBDisplay(`${dateKey}T00:00:00+07:00`).split(',')[0];
          return `
            <div class="bg-[#F8F9FA] rounded-[18px] p-4 border border-slate-200/80">
              <div class="flex items-center justify-between mb-2.5">
                <h3 class="text-xs font-bold text-slate-900">${sampleDisplay} (WIB)</h3>
                <span class="text-[11px] font-semibold text-slate-500">${items.length} tugas</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                ${items
                  .map((t) => {
                    const ov = Boolean(t.is_overdue);
                    return `
                      <div onclick="selectTaskForDrawer(${t.id})"
                        class="bg-white rounded-xl p-3 border ${ov ? 'border-red-300' : 'border-slate-200/80'} shadow-2xs hover:shadow-card flex items-center justify-between gap-2 cursor-pointer">
                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5 mb-1">
                            ${renderPrioritySquareBadge(t.priority)}
                            ${renderCoursePillBadge(t.course_id, t.course?.name || '')}
                          </div>
                          <p class="text-xs font-bold text-slate-900 truncate">${escapeHtml(t.title)}</p>
                          <p class="text-[11px] font-mono text-slate-500 mt-0.5">Pukul ${extractWIBDateAndTime(t.deadline).time} WIB</p>
                        </div>
                        ${renderCircularProgressRing(t.progress)}
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderBerandaView() {
  const firstName = appState.user?.name ? appState.user.name.split(' ')[0] : 'Mahasiswa';
  return `
    <div class="space-y-5">
      <div class="bg-gradient-to-r from-[#F8F9FA] to-cyanbrand-50/40 rounded-[20px] p-5 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mb-1">Halo, ${escapeHtml(firstName)}!</h1>
          <p class="text-xs text-slate-600">Ringkasan tugas akademik Anda berdasarkan data terbaru (WIB).</p>
        </div>
        <button type="button" onclick="openTaskModal()"
          class="px-4 py-2.5 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs transition cursor-pointer shrink-0">
          + Buat Tugas Baru
        </button>
      </div>
      ${renderStatisticsChartsHtml(appState.statistics, appState.dashboard)}
    </div>
  `;
}

function renderMataKuliahView() {
  const courses = appState.courses;
  return `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Mata Kuliah</h1>
          <p class="text-xs text-slate-500 mt-0.5">Kelompokkan tugas kuliah berdasarkan mata kuliah yang Anda ambil semester ini.</p>
        </div>
        <button type="button" onclick="openCourseModal()"
          class="px-4 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs transition cursor-pointer">
          + Tambah Mata Kuliah
        </button>
      </div>

      ${
        courses.length === 0
          ? renderEmptyStateHtml({
              title: 'Belum Ada Mata Kuliah',
              desc: 'Tambahkan mata kuliah semester ini agar setiap tugas dapat dikelompokkan dengan rapi.',
              actionLabel: '+ Tambah Mata Kuliah',
              actionFn: 'openCourseModal()',
            })
          : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              ${courses
                .map((c) => {
                  const pal = getCoursePalette(c.id);
                  const total = c.tasks_count ?? 0;
                  const doneCount = c.completed_tasks_count ?? 0;
                  const overdueCount = c.overdue_tasks_count ?? 0;
                  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

                  return `
                    <div class="bg-[#F8F9FA] rounded-[20px] p-4 border border-slate-200/80 flex flex-col justify-between gap-4">
                      <div>
                        <div class="flex items-start justify-between gap-2 mb-3">
                          <span class="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg ${pal.bg} ${pal.text} text-xs font-bold">
                            <span class="w-2 h-2 rounded-full ${pal.dot}"></span>
                            ${escapeHtml(c.name)}
                          </span>
                          <div class="flex items-center gap-1">
                            <button type="button" onclick="openCourseModal(${c.id})" title="Ubah nama mata kuliah"
                              class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-cyanbrand-700 flex items-center justify-center cursor-pointer">
                              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                            </button>
                            <button type="button" onclick="confirmDeleteCourse(${c.id})" title="Hapus mata kuliah"
                              class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-600 flex items-center justify-center cursor-pointer">
                              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                            </button>
                          </div>
                        </div>

                        <div class="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                          <span>Ketuntasan Tugas</span>
                          <span class="font-mono font-bold text-slate-900">${doneCount}/${total} (${pct}%)</span>
                        </div>
                        <div class="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                          <div class="h-full rounded-full transition-all" style="width: ${pct}%; background-color: ${pal.bar}"></div>
                        </div>
                      </div>

                      <div class="pt-3 border-t border-slate-200/70 flex items-center justify-between">
                        <span class="text-[11px] ${overdueCount > 0 ? 'text-red-600 font-semibold' : 'text-slate-400'}">
                          ${overdueCount > 0 ? `${overdueCount} tugas terlambat` : 'Tidak ada tugas terlambat'}
                        </span>
                        <button type="button" onclick="selectSidebarCourseFilter(${c.id})"
                          class="text-xs font-semibold text-cyanbrand-600 hover:text-cyanbrand-700 cursor-pointer">
                          Lihat Tugas &rarr;
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    </div>
  `;
}

function renderStatistikView() {
  return `
    <div class="space-y-5">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Statistik Penyelesaian Tugas</h1>
        <p class="text-xs text-slate-500 mt-0.5">Visualisasi progres belajar, komposisi status, dan kepadatan tenggat waktu Anda (WIB).</p>
      </div>
      ${renderStatisticsChartsHtml(appState.statistics, appState.dashboard)}
    </div>
  `;
}

function renderEmptyStateHtml({ title, desc, actionLabel, actionFn }) {
  return `
    <div class="bg-[#F8F9FA] rounded-[20px] border border-dashed border-slate-300 p-10 text-center max-w-lg mx-auto my-6">
      <h3 class="text-base font-bold text-slate-900 mb-1">${escapeHtml(title)}</h3>
      <p class="text-xs text-slate-500 leading-relaxed mb-4">${escapeHtml(desc)}</p>
      <button type="button" onclick="${actionFn}"
        class="px-4 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs cursor-pointer">
        ${escapeHtml(actionLabel)}
      </button>
    </div>
  `;
}

function formatStatusLabel(status) {
  return (
    {
      belum_dimulai: 'Belum Dimulai',
      sedang_dikerjakan: 'Sedang Dikerjakan',
      selesai: 'Selesai',
    }[status] || status
  );
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHtml(unsafe) {
  if (unsafe === null || unsafe === undefined) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

window.onload = async function () {
  updateHeaderWIBClock();
  setInterval(updateHeaderWIBClock, 1000);

  if (getToken()) {
    await enterMainWorkspace();
  } else {
    showAuthView();
  }
};
