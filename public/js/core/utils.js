/**
 * Utilitas umum: format waktu WIB (UTC+7), sanitasi HTML, dan palet warna.
 */

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
export const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const COURSE_PALETTES = [
  { bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500', bar: '#A855F7' },
  { bg: 'bg-pink-100', text: 'text-pink-700', dot: 'bg-pink-500', bar: '#EC4899' },
  { bg: 'bg-sky-100', text: 'text-sky-700', dot: 'bg-sky-500', bar: '#0EA5E9' },
  { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', bar: '#10B981' },
  { bg: 'bg-amber-100', text: 'text-amber-800', dot: 'bg-amber-500', bar: '#F59E0B' },
  { bg: 'bg-indigo-100', text: 'text-indigo-700', dot: 'bg-indigo-500', bar: '#6366F1' },
];

export function getCoursePalette(courseId) {
  const idx = Math.abs(Number(courseId) - 1) % COURSE_PALETTES.length;
  return COURSE_PALETTES[idx];
}

export function getWIBParts(timestampMs = Date.now()) {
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

export function nowWIBISOString() {
  const p = getWIBParts(Date.now());
  return `${p.year}-${p.month}-${p.day}T${p.hours}:${p.minutes}:${p.seconds}+07:00`;
}

export function buildWIBDeadlineISO(dateStr, timeStr) {
  const t = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  return `${dateStr}T${t}+07:00`;
}

export function extractWIBDateAndTime(isoStr) {
  const p = getWIBParts(new Date(isoStr).getTime());
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hours}:${p.minutes}`,
  };
}

export function formatWIBDisplay(isoStr) {
  const p = getWIBParts(new Date(isoStr).getTime());
  return `${p.day} ${BULAN_ID[p.monthIndex]} ${p.year}, ${p.hours}:${p.minutes} WIB`;
}

export function formatWIBShort(isoStr) {
  const p = getWIBParts(new Date(isoStr).getTime());
  return `${p.day} ${BULAN_ID[p.monthIndex]}, ${p.hours}:${p.minutes} WIB`;
}

export function formatDeadlineCountdown(isoStr, isCompleted = false) {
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

export function formatStatusLabel(status) {
  return (
    {
      belum_dimulai: 'Belum Dimulai',
      sedang_dikerjakan: 'Sedang Dikerjakan',
      selesai: 'Selesai',
    }[status] || status
  );
}

export function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function escapeHtml(unsafe) {
  if (unsafe === null || unsafe === undefined) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}
