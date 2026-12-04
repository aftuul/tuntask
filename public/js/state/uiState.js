/**
 * Lapisan State & UiState:
 * Setiap layar baca memiliki UiState eksplisit (idle | loading | success | empty | error)
 * beserta metadata cache offline (isFromCache, cachedAt).
 */

export function createUiState(initialStatus = 'idle') {
  return {
    status: initialStatus, // 'idle' | 'loading' | 'success' | 'empty' | 'error'
    data: null,
    error: null,
    isFromCache: false,
    cachedAt: null,
  };
}

export const appState = {
  user: null,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  pendingQueueCount: 0,
  isSyncing: false,
  isRefreshing: false,

  sidebarSection: 'beranda', // 'beranda' | 'tugas' | 'matkul' | 'statistik'
  taskSubTab: 'papan',     // 'papan' | 'daftar' | 'ringkasan' | 'kalender'
  drawerTab: 'progres',    // 'progres' | 'tim'
  profileTab: 'info',      // 'info' | 'grup' | 'pengaturan'
  selectedTaskId: null,
  drawerOpen: false,
  notificationsOpen: false,
  sidebarCollapsed: false,
  dateRangeOpen: false,
  draggedTaskId: null,

  // Referensi cepat untuk sidebar badge, header & dropdown modal
  courses: [],
  statistics: null,
  gamification: null,
  reminders: { unread_count: 0, items: [] },
  profileData: null,

  // UiState lengkap per layar baca
  screens: {
    beranda: createUiState(),
    tugas: createUiState(),
    matkul: createUiState(),
    statistik: createUiState(),
  },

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

const listeners = new Set();

export function subscribeState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyStateChange() {
  listeners.forEach((fn) => fn(appState));
}

export function setScreenState(screenName, patch) {
  appState.screens[screenName] = {
    ...appState.screens[screenName],
    ...patch,
  };
  notifyStateChange();
}
