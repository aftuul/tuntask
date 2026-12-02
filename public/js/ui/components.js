/**
 * Komponen UI reusable termasuk state konsisten (loading, empty, error, offline-cache)
 * serta toast, modal konfirmasi, dan badge visual.
 */

import { escapeHtml, formatWIBDisplay, getCoursePalette } from '../core/utils.js';

export function showToast(type, title, message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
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

export function openModal(id) {
  document.getElementById(id)?.classList.remove('hidden');
}

export function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

export function openConfirmDialog({ title, message, confirmText = 'Ya, Lanjutkan', onConfirm = null }) {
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

export function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = msg;
    el.classList.remove('hidden');
  }
}

export function hideFieldErrors(ids) {
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = '';
      el.classList.add('hidden');
    }
  });
}

export function renderPrioritySquareBadge(priority) {
  const cfg = {
    tinggi: { letter: 'T', label: 'Tinggi', bg: 'bg-[#EF4444]' },
    sedang: { letter: 'S', label: 'Sedang', bg: 'bg-[#F59E0B]' },
    rendah: { letter: 'R', label: 'Rendah', bg: 'bg-[#10B981]' },
  }[priority] || { letter: 'S', label: 'Sedang', bg: 'bg-[#F59E0B]' };

  return `<span title="Prioritas ${cfg.label}" class="inline-flex items-center justify-center w-5 h-5 rounded-md ${cfg.bg} text-white text-[11px] font-bold shrink-0">${cfg.letter}</span>`;
}

export function renderCoursePillBadge(courseId, courseName) {
  const pal = getCoursePalette(courseId);
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-md ${pal.bg} ${pal.text} text-[11px] font-semibold truncate max-w-[165px]">${escapeHtml(courseName || 'Mata Kuliah')}</span>`;
}

export function renderCircularProgressRing(percent) {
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

export function renderLoadingState(message = 'Memuat data dari server...') {
  return `
    <div class="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
      <div class="w-8 h-8 border-4 border-cyanbrand-200 border-t-cyanbrand-500 rounded-full animate-spin"></div>
      <p class="text-xs font-medium">${escapeHtml(message)}</p>
    </div>
  `;
}

export function renderErrorState(message, retryAction = 'refreshCurrentScreen()') {
  return `
    <div class="bg-red-50 border border-red-200 rounded-[20px] p-8 text-center max-w-md mx-auto my-8 space-y-3">
      <h3 class="text-sm font-bold text-red-900">Gagal Memuat Data</h3>
      <p class="text-xs text-red-700 leading-relaxed">${escapeHtml(message || 'Terjadi kesalahan saat mengambil data.')}</p>
      <button type="button" onclick="${retryAction}"
        class="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">
        Coba Lagi
      </button>
    </div>
  `;
}

export function renderEmptyState({ title, desc, actionLabel, actionFn }) {
  return `
    <div class="bg-[#F8F9FA] rounded-[20px] border border-dashed border-slate-300 p-10 text-center max-w-lg mx-auto my-6">
      <h3 class="text-base font-bold text-slate-900 mb-1">${escapeHtml(title)}</h3>
      <p class="text-xs text-slate-500 leading-relaxed mb-4">${escapeHtml(desc)}</p>
      ${
        actionLabel && actionFn
          ? `<button type="button" onclick="${actionFn}"
              class="px-4 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs cursor-pointer">
              ${escapeHtml(actionLabel)}
            </button>`
          : ''
      }
    </div>
  `;
}

export function renderStatusSyncBanner({ isOnline, isFromCache, cachedAt, pendingQueueCount, isSyncing }) {
  const banners = [];

  if (!isOnline || isFromCache) {
    const cacheTime = cachedAt ? formatWIBDisplay(cachedAt) : '-';
    banners.push(`
      <div class="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 text-amber-900 font-medium">
          <span class="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
          <span>${!isOnline ? 'Mode Offline:' : 'Data Cache:'} Menampilkan data terakhir (${escapeHtml(cacheTime)}).</span>
        </div>
        <button type="button" onclick="refreshCurrentScreen()" class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer">
          Muat Ulang
        </button>
      </div>
    `);
  }

  if (pendingQueueCount > 0) {
    banners.push(`
      <div class="bg-sky-50 border border-sky-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 text-sky-900 font-medium">
          <span class="w-2 h-2 rounded-full bg-sky-500 ${isSyncing ? 'animate-ping' : ''} shrink-0"></span>
          <span><strong>${pendingQueueCount} perubahan</strong> menunggu sinkronisasi (antrean idempoten).</span>
        </div>
        <button type="button" ${isSyncing || !isOnline ? 'disabled' : ''} onclick="flushOfflineQueue()"
          class="px-3 py-1 rounded-lg bg-cyanbrand-500 hover:bg-cyanbrand-600 disabled:opacity-50 text-white font-semibold cursor-pointer">
          ${isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
        </button>
      </div>
    `);
  }

  return banners.length ? `<div class="space-y-2 mb-4">${banners.join('')}</div>` : '';
}

export function showChartTooltip(e, htmlContent) {
  const tip = document.getElementById('chart-tooltip');
  if (!tip) return;
  tip.innerHTML = htmlContent;
  tip.classList.remove('hidden');
  const x = Math.min(window.innerWidth - 260, e.clientX + 14);
  const y = Math.min(window.innerHeight - 100, e.clientY + 14);
  tip.style.left = `${Math.max(12, x)}px`;
  tip.style.top = `${Math.max(12, y)}px`;
}

export function hideChartTooltip() {
  document.getElementById('chart-tooltip')?.classList.add('hidden');
}
