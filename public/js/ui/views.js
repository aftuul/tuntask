/**
 * Lapisan UI Views: merender setiap layar baca berdasarkan UiState lengkap
 * (loading, error, empty, success + cache offline) dan mendukung pull-to-refresh.
 */

import {
  escapeHtml,
  capitalize,
  formatStatusLabel,
  formatWIBDisplay,
  formatWIBShort,
  formatDeadlineCountdown,
  extractWIBDateAndTime,
  getCoursePalette,
} from '../core/utils.js';
import {
  renderPrioritySquareBadge,
  renderCoursePillBadge,
  renderCircularProgressRing,
  renderLoadingState,
  renderErrorState,
  renderEmptyState,
  renderStatusSyncBanner,
} from './components.js';

export function renderSidebarState(appState) {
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

export function renderMainWorkspace(appState) {
  renderSidebarState(appState);
  const workspace = document.getElementById('center-workspace');
  if (!workspace) return;

  const section = appState.sidebarSection;
  const screenState = appState.screens[section];

  const ptrBanner = `
    <div id="ptr-indicator" class="hidden mb-3 rounded-xl bg-cyanbrand-50 border border-cyanbrand-200 px-3 py-2 text-center text-xs font-semibold text-cyanbrand-700">
      Menyegarkan data...
    </div>
  `;

  const syncBanner = renderStatusSyncBanner({
    isOnline: appState.isOnline,
    isFromCache: screenState?.isFromCache,
    cachedAt: screenState?.cachedAt,
    pendingQueueCount: appState.pendingQueueCount,
    isSyncing: appState.isSyncing,
  });

  let bodyHtml = '';
  if (section === 'beranda') {
    bodyHtml = renderBerandaScreen(appState, screenState);
  } else if (section === 'tugas') {
    bodyHtml = renderTugasSayaScreen(appState, screenState);
  } else if (section === 'matkul') {
    bodyHtml = renderMataKuliahScreen(appState, screenState);
  } else if (section === 'statistik') {
    bodyHtml = renderStatistikScreen(appState, screenState);
  }

  workspace.innerHTML = `${ptrBanner}${syncBanner}${bodyHtml}`;
  renderTaskDetailDrawer(appState);
}

function renderScreenToolbarRefreshButton(isRefreshing) {
  return `
    <button type="button" onclick="refreshCurrentScreen()" title="Tarik ke bawah atau klik untuk menyegarkan data"
      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold transition cursor-pointer">
      <svg class="w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyanbrand-600' : ''}" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
      </svg>
      <span>${isRefreshing ? 'Menyegarkan...' : 'Segarkan'}</span>
    </button>
  `;
}

function renderBerandaScreen(appState, screenState) {
  const firstName = appState.user?.name ? appState.user.name.split(' ')[0] : 'Mahasiswa';

  if (screenState.status === 'loading' && !screenState.data) {
    return renderLoadingState('Memuat ringkasan beranda...');
  }
  if (screenState.status === 'error' && !screenState.data) {
    return renderErrorState(screenState.error, 'refreshCurrentScreen()');
  }

  const stats = screenState.data?.statistics || appState.statistics;
  const dashboard = screenState.data?.dashboard;

  if (screenState.status === 'empty' || (stats && stats.total === 0)) {
    return `
      <div class="space-y-5">
        <div class="bg-gradient-to-r from-[#F8F9FA] to-cyanbrand-50/40 rounded-[20px] p-5 border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mb-1">Halo, ${escapeHtml(firstName)}!</h1>
            <p class="text-xs text-slate-600">Ringkasan tugas akademik Anda berdasarkan data terbaru (WIB).</p>
          </div>
          <div class="flex items-center gap-2">
            ${renderScreenToolbarRefreshButton(appState.isRefreshing)}
            <button type="button" onclick="openTaskModal()" class="px-4 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs cursor-pointer">+ Buat Tugas Baru</button>
          </div>
        </div>
        ${renderEmptyState({
          title: 'Belum Ada Tugas Akademik',
          desc: 'Anda belum memiliki tugas tercatat. Tambahkan mata kuliah dan tugas pertama Anda untuk melihat ringkasan beranda.',
          actionLabel: '+ Buat Tugas Pertama',
          actionFn: 'openTaskModal()',
        })}
      </div>
    `;
  }

  return `
    <div class="space-y-5">
      <div class="bg-gradient-to-r from-[#F8F9FA] to-cyanbrand-50/40 rounded-[20px] p-5 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mb-1">Halo, ${escapeHtml(firstName)}!</h1>
          <p class="text-xs text-slate-600">Ringkasan tugas akademik Anda berdasarkan data terbaru (WIB).</p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${renderScreenToolbarRefreshButton(appState.isRefreshing)}
          <button type="button" onclick="openTaskModal()"
            class="px-4 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs transition cursor-pointer">
            + Buat Tugas Baru
          </button>
        </div>
      </div>
      ${renderStatisticsChartsHtml(stats, dashboard)}
    </div>
  `;
}

function renderMataKuliahScreen(appState, screenState) {
  if (screenState.status === 'loading' && !screenState.data) {
    return renderLoadingState('Memuat daftar mata kuliah...');
  }
  if (screenState.status === 'error' && !screenState.data) {
    return renderErrorState(screenState.error, 'refreshCurrentScreen()');
  }

  const courses = screenState.data?.items || appState.courses;

  return `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Mata Kuliah</h1>
          <p class="text-xs text-slate-500 mt-0.5">Kelompokkan tugas kuliah berdasarkan mata kuliah yang Anda ambil semester ini.</p>
        </div>
        <div class="flex items-center gap-2">
          ${renderScreenToolbarRefreshButton(appState.isRefreshing)}
          <button type="button" onclick="openCourseModal()"
            class="px-4 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs transition cursor-pointer">
            + Tambah Mata Kuliah
          </button>
        </div>
      </div>

      ${
        courses.length === 0
          ? renderEmptyState({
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

function renderStatistikScreen(appState, screenState) {
  if (screenState.status === 'loading' && !screenState.data) {
    return renderLoadingState('Menghitung statistik penyelesaian...');
  }
  if (screenState.status === 'error' && !screenState.data) {
    return renderErrorState(screenState.error, 'refreshCurrentScreen()');
  }

  const stats = screenState.data?.statistics || appState.statistics;
  const dashboard = screenState.data?.dashboard;

  return `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Statistik Penyelesaian Tugas</h1>
          <p class="text-xs text-slate-500 mt-0.5">Visualisasi progres belajar, komposisi status, dan kepadatan tenggat waktu Anda (WIB).</p>
        </div>
        ${renderScreenToolbarRefreshButton(appState.isRefreshing)}
      </div>
      ${
        screenState.status === 'empty' || (stats && stats.total === 0)
          ? renderEmptyState({
              title: 'Belum Ada Data Statistik',
              desc: 'Statistik penyelesaian akan muncul setelah Anda menambahkan tugas kuliah.',
              actionLabel: '+ Buat Tugas Pertama',
              actionFn: 'openTaskModal()',
            })
          : renderStatisticsChartsHtml(stats, dashboard)
      }
    </div>
  `;
}

function renderTugasSayaScreen(appState, screenState) {
  if (screenState.status === 'loading' && !screenState.data) {
    return renderLoadingState('Memuat daftar tugas...');
  }
  if (screenState.status === 'error' && !screenState.data) {
    return renderErrorState(screenState.error, 'refreshCurrentScreen()');
  }

  const courses = appState.courses;
  const tasks = screenState.data?.items || [];
  const meta = screenState.data?.meta || { current_page: 1, last_page: 1, per_page: 20, total: tasks.length };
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
    subContentHtml = renderEmptyState({
      title: 'Belum Ada Mata Kuliah Terdaftar',
      desc: 'Setiap tugas kuliah terhubung ke satu mata kuliah. Silakan tambahkan mata kuliah terlebih dahulu.',
      actionLabel: '+ Tambah Mata Kuliah Pertama',
      actionFn: 'openCourseModal()',
    });
  } else if ((stats.total ?? 0) === 0 && !hasAnyFilter) {
    subContentHtml = renderEmptyState({
      title: 'Daftar Tugas Masih Kosong',
      desc: 'Mulai catat tugas kuliah Anda lengkap dengan tenggat waktu WIB dan skala prioritas.',
      actionLabel: '+ Buat Tugas Pertama',
      actionFn: 'openTaskModal()',
    });
  } else if (tasks.length === 0 && appState.taskSubTab !== 'ringkasan') {
    subContentHtml = renderEmptyState({
      title: 'Tidak Ada Tugas yang Sesuai Filter',
      desc: 'Kombinasi penyaringan saat ini tidak menemukan tugas yang cocok. Coba ubah kriteria atau atur ulang filter.',
      actionLabel: 'Reset Semua Filter',
      actionFn: 'resetAllFilters()',
    });
  } else if (appState.taskSubTab === 'papan') {
    subContentHtml = renderKanbanBoardHtml(appState, tasks);
  } else if (appState.taskSubTab === 'daftar') {
    subContentHtml = renderTaskListTableHtml(appState, tasks, meta);
  } else if (appState.taskSubTab === 'ringkasan') {
    subContentHtml = renderStatisticsChartsHtml(appState.statistics, appState.screens.beranda.data?.dashboard);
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
          <div class="flex items-center gap-2">
            <span class="text-xs text-slate-500">Menampilkan <strong>${tasks.length}</strong> dari ${meta.total ?? tasks.length} tugas</span>
            ${renderScreenToolbarRefreshButton(appState.isRefreshing)}
          </div>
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

function renderKanbanBoardHtml(appState, tasks) {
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

function renderTaskListTableHtml(appState, tasks, meta) {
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
                          <div onclick="openTaskFromSummary(${t.id})"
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

export function renderTaskDetailDrawer(appState) {
  const drawer = document.getElementById('task-detail-drawer');
  const backdrop = document.getElementById('detail-drawer-backdrop');
  if (!drawer) return;

  const tasks = appState.screens.tugas.data?.items || [];
  const task = tasks.find((t) => t.id === appState.selectedTaskId);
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
