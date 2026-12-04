<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="TunTask — Aplikasi manajemen tugas akademik mahasiswa dengan papan Kanban interaktif, skala prioritas, dan tenggat waktu WIB." />
  <meta property="og:title" content="TunTask — Manajemen Tugas Akademik Mahasiswa" />
  <meta property="og:description" content="Kelola tugas kuliah, mata kuliah, progres, dan tenggat waktu WIB lebih terstruktur." />
  <meta property="og:type" content="website" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>TunTask — Manajemen Tugas Akademik Mahasiswa</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          },
          colors: {
            canvas: '#E9ECEF',
            sidebar: '#F8F9FA',
            column: '#F4F5F7',
            cyanbrand: {
              50: '#F0F9FF',
              100: '#E0F2FE',
              200: '#BAE6FD',
              400: '#38BDF8',
              500: '#0EA5E9',
              600: '#0284C7',
              700: '#0369A1',
            }
          },
          boxShadow: {
            'shell': '0 20px 50px -12px rgba(15, 23, 42, 0.10), 0 4px 16px -4px rgba(15, 23, 42, 0.05)',
            'card': '0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)',
            'card-hover': '0 8px 20px -4px rgba(15, 23, 42, 0.08), 0 2px 6px -2px rgba(15, 23, 42, 0.04)',
            'drawer': '-8px 0 32px -6px rgba(15, 23, 42, 0.08), 0 10px 28px -6px rgba(15, 23, 42, 0.08)',
          }
        }
      }
    };
  </script>
  <style>
    body {
      background-color: #E9ECEF;
      color: #0F172A;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      overflow-x: hidden;
    }

    h1, h2, h3, .font-display {
      font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
    }

    *:focus-visible {
      outline: 2px solid #0EA5E9;
      outline-offset: 2px;
    }

    ::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: #CBD5E1;
      border-radius: 9999px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #94A3B8;
    }

    .kanban-card[draggable="true"] {
      cursor: grab;
    }
    .kanban-card.dragging {
      opacity: 0.45;
      transform: scale(0.98);
      cursor: grabbing;
    }
    .kanban-column.drag-over {
      background-color: #E0F2FE !important;
      outline: 2px dashed #0EA5E9;
      outline-offset: -2px;
    }

    @keyframes slideInRight {
      from { opacity: 0; transform: translateX(18px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .animate-drawer {
      animation: slideInRight 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes fadeScaleIn {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .animate-modal {
      animation: fadeScaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    .donut-segment {
      transition: stroke-width 0.18s ease, opacity 0.18s ease;
      cursor: pointer;
    }
    .donut-segment:hover {
      stroke-width: 17;
    }
  </style>
</head>
<body class="min-h-screen antialiased selection:bg-cyanbrand-100 selection:text-cyanbrand-700">

  <!-- Tooltip Mengambang Interaktif untuk Grafik Visualisasi Data -->
  <div id="chart-tooltip" class="hidden fixed z-50 pointer-events-none bg-slate-900/95 text-white px-3 py-2 rounded-xl shadow-lg text-xs max-w-[240px] border border-slate-700/80"></div>

  <!-- Container Toast Notifikasi -->
  <div id="toast-container" aria-live="polite" class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"></div>

  <!-- ===================================================================== -->
  <!-- VIEW 1: HALAMAN AUTENTIKASI (MASUK & DAFTAR AKUN)                     -->
  <!-- ===================================================================== -->
  <div id="auth-view" class="hidden min-h-screen bg-[#E9ECEF] flex items-center justify-center p-4 sm:p-6 lg:p-10">
    <div class="w-full max-w-5xl bg-white rounded-[24px] shadow-shell border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      <!-- Panel Kiri: Identitas TunTask -->
      <div class="lg:col-span-5 bg-[#F8F9FA] border-b lg:border-b-0 lg:border-r border-slate-200/80 p-7 sm:p-10 flex flex-col justify-between">
        <div>
          <div class="flex items-center gap-3 mb-8">
            <div class="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <svg class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                <rect x="3" y="3" width="5.5" height="5.5" rx="1.5" />
                <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.5" />
                <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.5" />
                <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.5" fill="#0EA5E9" />
              </svg>
            </div>
            <div>
              <span class="text-xl font-extrabold tracking-tight text-slate-900 block leading-none">TunTask</span>
              <span class="text-[11px] font-medium text-slate-500 mt-1 block">Ruang Kerja Akademik Mahasiswa</span>
            </div>
          </div>

          <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug mb-3">
            Kelola Tugas Kuliah Lebih Terstruktur & Tenang
          </h1>
          <p class="text-sm text-slate-600 leading-relaxed mb-7">
            Pusat manajemen tugas kuliah dengan papan Kanban interaktif, pemantauan tenggat waktu berstandar <strong>WIB (UTC+7)</strong>, serta visualisasi progres belajar harian.
          </p>

          <div class="space-y-3 hidden sm:block">
            <div class="flex items-start gap-3 p-3 rounded-2xl bg-white border border-slate-200/70 shadow-card">
              <span class="w-7 h-7 rounded-lg bg-cyanbrand-50 text-cyanbrand-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">01</span>
              <div>
                <h2 class="text-xs font-bold text-slate-900">Papan Kanban & Laci Detail Tugas</h2>
                <p class="text-[11px] text-slate-500 mt-0.5">Pantau tugas Belum Dimulai, Sedang Dikerjakan, dan Selesai beserta cincin progres visual.</p>
              </div>
            </div>
            <div class="flex items-start gap-3 p-3 rounded-2xl bg-white border border-slate-200/70 shadow-card">
              <span class="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">02</span>
              <div>
                <h2 class="text-xs font-bold text-slate-900">Terikat Mata Kuliah & Skala Prioritas</h2>
                <p class="text-[11px] text-slate-500 mt-0.5">Kelompokkan beban studi dengan indikator prioritas Tinggi, Sedang, dan Rendah.</p>
              </div>
            </div>
            <div class="flex items-start gap-3 p-3 rounded-2xl bg-white border border-slate-200/70 shadow-card">
              <span class="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">03</span>
              <div>
                <h2 class="text-xs font-bold text-slate-900">Visualisasi Beban Studi & Countdown WIB</h2>
                <p class="text-[11px] text-slate-500 mt-0.5">Pantau grafik kepadatan deadline mingguan, grafik donat progres, dan hitung mundur tenggat.</p>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-8 pt-4 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
          <span>Manajemen Tugas Mahasiswa</span>
          <span class="font-mono font-semibold text-slate-700">WIB (UTC+7)</span>
        </div>
      </div>

      <!-- Panel Kanan: Formulir Masuk & Daftar Akun -->
      <div class="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
        <div class="max-w-md w-full mx-auto">
          @unless (app()->isProduction())
          <!-- Banner Akun Demo (Hanya tampil di non-production) -->
          <div class="mb-6 p-4 rounded-2xl bg-cyanbrand-50/70 border border-cyanbrand-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-cyanbrand-700 block">Akun Demo Seeder</span>
              <p class="text-xs text-slate-700 mt-0.5">Email: <code class="font-mono font-semibold">demo@tuntask.test</code> • Sandi: <code class="font-mono font-semibold">password123</code></p>
            </div>
            <button type="button" onclick="handleDemoLogin()" class="px-3.5 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 text-white text-xs font-semibold shadow-xs transition cursor-pointer shrink-0">
              Masuk Demo
            </button>
          </div>
          @endunless

          <!-- Switcher Tab Login / Register -->
          <div class="flex items-center gap-6 border-b border-slate-200 mb-6" role="tablist">
            <button type="button" id="tab-login-btn" role="tab" aria-selected="true" onclick="switchAuthTab('login')"
              class="pb-3 text-sm font-semibold border-b-2 border-cyanbrand-500 text-slate-900 transition cursor-pointer">
              Masuk (Login)
            </button>
            <button type="button" id="tab-register-btn" role="tab" aria-selected="false" onclick="switchAuthTab('register')"
              class="pb-3 text-sm font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition cursor-pointer">
              Daftar Akun Baru
            </button>
          </div>

          <!-- FORM MASUK -->
          <form id="login-form" onsubmit="handleLoginSubmit(event)" novalidate class="space-y-4">
            <div id="login-alert" class="hidden rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
              <svg class="w-4 h-4 text-red-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              <span id="login-alert-text"></span>
            </div>

            <div>
              <label for="login-email" class="block text-xs font-semibold text-slate-700 mb-1.5">Alamat Email <span class="text-red-500">*</span></label>
              <input id="login-email" type="email" value="{{ app()->isProduction() ? '' : 'demo@tuntask.test' }}" placeholder="nama@kampus.ac.id" required
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 focus:ring-2 focus:ring-cyanbrand-500/20 outline-none transition" />
              <p id="err-login-email" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label for="login-password" class="text-xs font-semibold text-slate-700">Kata Sandi <span class="text-red-500">*</span></label>
                <button type="button" onclick="togglePasswordVisibility('login-password', this)" class="text-xs text-cyanbrand-600 hover:text-cyanbrand-700 font-medium cursor-pointer">Tampilkan</button>
              </div>
              <input id="login-password" type="password" value="{{ app()->isProduction() ? '' : 'password123' }}" placeholder="Minimal 8 karakter" required
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 focus:ring-2 focus:ring-cyanbrand-500/20 outline-none transition" />
              <p id="err-login-password" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
            </div>

            <button type="submit" id="btn-submit-login" class="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition cursor-pointer">
              Masuk ke Ruang Kerja TunTask
            </button>
            <p class="text-[11px] text-slate-400 text-center">Keamanan akun: Pembatasan otomatis maksimal 5 percobaan gagal per menit.</p>
          </form>

          <!-- FORM PENDAFTARAN AKUN BARU -->
          <form id="register-form" onsubmit="handleRegisterSubmit(event)" novalidate class="hidden space-y-3.5">
            <div id="register-alert" class="hidden rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
              <svg class="w-4 h-4 text-red-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              <span id="register-alert-text"></span>
            </div>

            <div>
              <label for="reg-name" class="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap Mahasiswa <span class="text-red-500">*</span></label>
              <input id="reg-name" type="text" placeholder="Contoh: Dhiya Rahma Azifah" required
                class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none" />
              <p id="err-reg-name" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
            </div>

            <div>
              <label for="reg-email" class="block text-xs font-semibold text-slate-700 mb-1">Alamat Email Unik <span class="text-red-500">*</span></label>
              <input id="reg-email" type="email" placeholder="Contoh: dhiya@students.kampus.ac.id" required
                class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none" />
              <p id="err-reg-email" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
            </div>

            <div>
              <label for="reg-phone" class="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp <span class="text-slate-400 font-normal">(Opsional, untuk pengingat WA)</span></label>
              <input id="reg-phone" type="tel" placeholder="Contoh: 081234567890"
                class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none" />
              <p id="err-reg-phone" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="reg-password" class="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi (Min. 8) <span class="text-red-500">*</span></label>
                <input id="reg-password" type="password" placeholder="Min. 8 karakter" required
                  class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none" />
                <p id="err-reg-password" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
              </div>
              <div>
                <label for="reg-password-confirm" class="block text-xs font-semibold text-slate-700 mb-1">Konfirmasi Sandi <span class="text-red-500">*</span></label>
                <input id="reg-password-confirm" type="password" placeholder="Ulangi kata sandi" required
                  class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none" />
                <p id="err-reg-password-confirm" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
              </div>
            </div>

            <button type="submit" id="btn-submit-register" class="w-full py-2.5 px-4 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition cursor-pointer">
              Buat Akun & Masuk
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>

  <!-- ===================================================================== -->
  <!-- VIEW 2: RUANG KERJA UTAMA TUNTASK (3 PANEL MENGAMBANG)                 -->
  <!-- ===================================================================== -->
  <div id="main-view" class="hidden min-h-screen bg-[#E9ECEF] p-0 sm:p-3 lg:p-4 flex flex-col">
    <div class="flex-1 bg-white sm:rounded-[24px] shadow-shell border border-slate-200/80 flex overflow-hidden min-h-[calc(100vh-2rem)] relative">

      <!-- Backdrop Drawer Mobile -->
      <div id="mobile-backdrop" onclick="closeMobileSidebar()" class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 hidden lg:hidden"></div>

      <!-- PANEL 1: SIDEBAR KIRI -->
      <aside id="app-sidebar" aria-label="Navigasi Utama"
        class="fixed lg:static inset-y-0 left-0 z-40 w-[248px] bg-[#F8F9FA] border-r border-slate-200/80 flex flex-col justify-between transition-all duration-200 ease-out -translate-x-full lg:translate-x-0 shrink-0 select-none">

        <div class="flex-1 flex flex-col min-h-0 overflow-y-auto">
          <div class="h-14 px-4 flex items-center justify-between shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                  <rect x="3" y="3" width="5.5" height="5.5" rx="1.5" />
                  <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.5" />
                  <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.5" />
                  <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.5" fill="#0EA5E9" />
                </svg>
              </div>
              <span class="sidebar-label text-base font-extrabold tracking-tight text-slate-900 truncate">TunTask</span>
            </div>

            <button type="button" id="btn-collapse-sidebar" onclick="toggleDesktopSidebar()" title="Ciutkan / Perluas Sidebar"
              class="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer">
              <span id="collapse-chevron-icon" class="text-xs font-bold tracking-tighter">&laquo;</span>
            </button>

            <button type="button" onclick="closeMobileSidebar()" aria-label="Tutup menu"
              class="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="px-3.5 pt-1 pb-3">
            <button type="button" onclick="openTaskModal()" title="Buat Tugas Baru"
              class="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer">
              <span class="w-4 h-4 rounded-full border border-slate-400 flex items-center justify-center text-slate-600 shrink-0">
                <svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
              </span>
              <span class="sidebar-label truncate">Buat Tugas</span>
            </button>
          </div>

          <div class="px-3 space-y-0.5">
            <p class="sidebar-label px-2.5 pt-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Menu Utama</p>

            <button type="button" id="nav-beranda" onclick="switchSidebarSection('beranda')" title="Beranda"
              class="sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-200/60 transition cursor-pointer">
              <span class="flex items-center gap-2.5 min-w-0">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                <span class="sidebar-label truncate">Beranda</span>
              </span>
            </button>

            <button type="button" id="nav-tugas" onclick="switchSidebarSection('tugas')" title="Tugas Saya"
              class="sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-200/80 text-slate-900 transition cursor-pointer">
              <span class="flex items-center gap-2.5 min-w-0">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>
                <span class="sidebar-label truncate">Tugas Saya</span>
              </span>
              <span id="badge-total-tasks" class="sidebar-label text-[11px] font-semibold text-slate-600">0</span>
            </button>

            <button type="button" id="nav-matkul" onclick="switchSidebarSection('matkul')" title="Mata Kuliah"
              class="sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-200/60 transition cursor-pointer">
              <span class="flex items-center gap-2.5 min-w-0">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/></svg>
                <span class="sidebar-label truncate">Mata Kuliah</span>
              </span>
              <span id="badge-total-courses" class="sidebar-label text-[11px] font-semibold text-slate-500">0</span>
            </button>

            <button type="button" id="nav-statistik" onclick="switchSidebarSection('statistik')" title="Statistik"
              class="sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-200/60 transition cursor-pointer">
              <span class="flex items-center gap-2.5 min-w-0">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
                <span class="sidebar-label truncate">Statistik</span>
              </span>
              <span id="badge-completion-pct" class="sidebar-label text-[11px] font-mono font-semibold text-cyanbrand-600">0%</span>
            </button>
          </div>

          <div class="my-3 mx-3 border-t border-slate-200/80"></div>

          <div class="px-3 flex-1">
            <div class="flex items-center justify-between px-2.5 pb-1.5">
              <span class="sidebar-label text-[10px] font-bold uppercase tracking-wider text-slate-400">Mata Kuliah Saya</span>
              <button type="button" onclick="openCourseModal()" title="Tambah Mata Kuliah Cepat"
                class="w-5 h-5 rounded-full border border-slate-300 hover:border-slate-500 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
              </button>
            </div>

            <div id="sidebar-workspace-courses" class="space-y-0.5"></div>
          </div>
        </div>

        <!-- Profil Mahasiswa Aktif & Keluar -->
        <div class="p-3 border-t border-slate-200/80 bg-[#F8F9FA] space-y-2">
          <button type="button" id="sidebar-profile-card" onclick="openProfileModal()" title="Lihat Profil, Grup & Pengaturan Akun"
            class="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-white hover:bg-cyanbrand-50/60 border border-slate-200/70 hover:border-cyanbrand-200 text-left transition cursor-pointer">
            <div id="sidebar-user-avatar" class="w-8 h-8 rounded-lg bg-cyanbrand-100 text-cyanbrand-700 font-bold text-xs flex items-center justify-center shrink-0">
              MH
            </div>
            <div class="sidebar-label min-w-0 flex-1">
              <p id="sidebar-user-name" class="text-xs font-bold text-slate-900 truncate">Mahasiswa</p>
              <p id="sidebar-user-email" class="text-[10px] text-slate-500 truncate">email@kampus.ac.id</p>
            </div>
            <svg class="sidebar-label w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
          </button>

          <button type="button" onclick="confirmLogout()" title="Keluar dari Akun"
            class="w-full flex items-center justify-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 transition cursor-pointer">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
            <span class="sidebar-label">Keluar</span>
          </button>
        </div>
      </aside>

      <!-- PANEL 2: AREA KERJA TENGAH -->
      <div class="flex-1 flex flex-col min-w-0 bg-white">
        <header class="h-14 px-4 sm:px-6 border-b border-slate-200/70 flex items-center justify-between gap-3 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <button type="button" onclick="openMobileSidebar()" aria-label="Buka menu navigasi"
              class="lg:hidden p-2 -ml-1.5 rounded-xl text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>

            <div class="flex items-center gap-2 text-xs text-slate-700 font-medium truncate">
              <svg class="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
              <span id="header-wib-date" class="truncate">-</span>
              <span class="text-slate-300 hidden sm:inline">&bull;</span>
              <span id="header-wib-clock" class="font-mono font-semibold text-cyanbrand-700 bg-cyanbrand-50 px-2 py-0.5 rounded-md hidden sm:inline">--:--:-- WIB</span>
            </div>
          </div>

          <div class="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <!-- Gamification Pill (Streak & XP) -->
            <button type="button" id="header-gamification-pill" onclick="openGamificationModal()" title="Lihat Detail Streak Harian & XP Akademik"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 text-xs font-semibold text-amber-900 transition cursor-pointer">
              <span id="header-streak-text">🔥 0h</span>
              <span class="text-amber-300">|</span>
              <span id="header-xp-text" class="font-mono text-cyanbrand-700">⚡ 0 XP</span>
            </button>

            <!-- Lonceng Notifikasi Pengingat -->
            <div class="relative">
              <button type="button" id="header-bell-btn" onclick="toggleNotificationsDropdown()" aria-label="Notifikasi Pengingat"
                class="relative w-8 h-8 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                <span id="header-bell-badge" class="hidden absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">0</span>
              </button>

              <div id="notifications-dropdown" class="hidden absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-shell z-50 overflow-hidden">
                <!-- Diisi dinamis oleh JS -->
              </div>
            </div>

            <div class="relative hidden md:block w-48 lg:w-56">
              <svg class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              <input id="quick-search-input" type="search" placeholder="Cari judul tugas..." oninput="handleQuickSearch(this.value)"
                class="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-cyanbrand-500 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition" />
            </div>

            <button type="button" onclick="openCourseModal()"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs transition cursor-pointer">
              <svg class="w-3.5 h-3.5 text-cyanbrand-600" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
              <span class="hidden sm:inline">Mata Kuliah</span>
            </button>
          </div>
        </header>

        <div class="flex-1 flex min-h-0 overflow-hidden relative">
          <main id="center-workspace" class="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-7 py-5"></main>

          <!-- PANEL 3: LACI DETAIL TUGAS MENGAMBANG -->
          <div id="detail-drawer-backdrop" onclick="closeDetailDrawer()" class="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-30 hidden xl:hidden"></div>
          <aside id="task-detail-drawer" aria-label="Detail Tugas"
            class="hidden fixed xl:static inset-y-2 right-2 xl:inset-auto xl:my-3 xl:mr-3 z-40 w-[calc(100vw-1rem)] max-w-[400px] xl:w-[390px] bg-white rounded-[20px] border border-slate-200/90 shadow-drawer flex flex-col overflow-hidden shrink-0 animate-drawer">
          </aside>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL 1: TAMBAH & UBAH TUGAS -->
  <div id="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title"
    class="hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-[22px] border border-slate-200 shadow-shell max-w-lg w-full overflow-hidden animate-modal">
      <div class="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
        <div>
          <h2 id="task-modal-title" class="text-base font-bold text-slate-900">Buat Tugas Baru</h2>
          <p id="task-modal-subtitle" class="text-xs text-slate-500 mt-0.5">Status awal otomatis "Belum Dimulai" dengan progres 0%.</p>
        </div>
        <button type="button" onclick="closeModal('task-modal')" aria-label="Tutup modal tugas"
          class="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer">&times;</button>
      </div>

      <form onsubmit="handleTaskSubmit(event)" novalidate class="p-6 space-y-4">
        <input type="hidden" id="task-form-id" />

        <div>
          <label for="task-title" class="block text-xs font-semibold text-slate-700 mb-1.5">Judul Tugas <span class="text-red-500">*</span></label>
          <input id="task-title" type="text" placeholder="Contoh: Laporan Praktikum Basis Data Modul 4" required
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 focus:ring-2 focus:ring-cyanbrand-500/20 outline-none transition" />
          <p id="err-task-title" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label for="task-course" class="block text-xs font-semibold text-slate-700 mb-1.5">Mata Kuliah <span class="text-red-500">*</span></label>
            <select id="task-course" required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-cyanbrand-500 outline-none transition"></select>
            <p id="err-task-course" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
          </div>

          <div>
            <label for="task-priority" class="block text-xs font-semibold text-slate-700 mb-1.5">Tingkat Prioritas <span class="text-red-500">*</span></label>
            <select id="task-priority" required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-cyanbrand-500 outline-none transition">
              <option value="tinggi">Tinggi</option>
              <option value="sedang" selected>Sedang</option>
              <option value="rendah">Rendah</option>
            </select>
            <p id="err-task-priority" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label for="task-deadline-date" class="block text-xs font-semibold text-slate-700 mb-1.5">Tanggal Tenggat (WIB) <span class="text-red-500">*</span></label>
            <input id="task-deadline-date" type="date" required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none transition" />
            <p id="err-task-deadline-date" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
          </div>

          <div>
            <label for="task-deadline-time" class="block text-xs font-semibold text-slate-700 mb-1.5">Jam Tenggat (WIB) <span class="text-red-500">*</span></label>
            <input id="task-deadline-time" type="time" value="23:59" required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none transition" />
            <p id="err-task-deadline-time" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
          </div>
        </div>
        <p id="err-task-deadline" class="hidden -mt-2 text-xs text-red-600 font-medium"></p>

        <div>
          <label for="task-description" class="block text-xs font-semibold text-slate-700 mb-1.5">Deskripsi / Instruksi Tugas <span class="text-slate-400 font-normal">(Opsional)</span></label>
          <textarea id="task-description" rows="3" placeholder="Tuliskan catatan format pengumpulan, tautan materi, atau ketentuan pengerjaan..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 outline-none transition resize-none"></textarea>
          <p id="err-task-description" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
        </div>

        <div class="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <button type="button" onclick="closeModal('task-modal')"
            class="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">Batal</button>
          <button type="submit" id="btn-submit-task"
            class="px-5 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 disabled:opacity-60 text-white text-xs font-semibold shadow-xs cursor-pointer">Simpan Tugas</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL 2: TAMBAH & UBAH MATA KULIAH -->
  <div id="course-modal" role="dialog" aria-modal="true" aria-labelledby="course-modal-title"
    class="hidden fixed inset-0 z-[55] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-[22px] border border-slate-200 shadow-shell max-w-md w-full overflow-hidden animate-modal">
      <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <h2 id="course-modal-title" class="text-base font-bold text-slate-900">Tambah Mata Kuliah Baru</h2>
        <button type="button" onclick="closeModal('course-modal')" aria-label="Tutup modal mata kuliah"
          class="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer">&times;</button>
      </div>

      <form onsubmit="handleCourseSubmit(event)" novalidate class="p-6 space-y-4">
        <input type="hidden" id="course-form-id" />
        <div>
          <label for="course-name" class="block text-xs font-semibold text-slate-700 mb-1.5">Nama Mata Kuliah <span class="text-red-500">*</span></label>
          <input id="course-name" type="text" placeholder="Contoh: Interaksi Manusia dan Komputer" required
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-cyanbrand-500 focus:ring-2 focus:ring-cyanbrand-500/20 outline-none transition" />
          <p id="err-course-name" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
        </div>

        <div class="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <button type="button" onclick="closeModal('course-modal')"
            class="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">Batal</button>
          <button type="submit" id="btn-submit-course"
            class="px-5 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 disabled:opacity-60 text-white text-xs font-semibold shadow-xs cursor-pointer">Simpan Mata Kuliah</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL 3: DIALOG KONFIRMASI & PERINGATAN -->
  <div id="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title"
    class="hidden fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-[22px] border border-slate-200 shadow-shell max-w-md w-full p-6 space-y-4 animate-modal">
      <div class="space-y-1.5">
        <h3 id="confirm-modal-title" class="text-base font-bold text-slate-900">Konfirmasi Tindakan</h3>
        <p id="confirm-modal-message" class="text-xs text-slate-600 leading-relaxed"></p>
      </div>
      <div class="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
        <button type="button" id="btn-confirm-cancel" onclick="closeModal('confirm-modal')"
          class="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">Batal</button>
        <button type="button" id="btn-confirm-proceed"
          class="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">Ya, Lanjutkan</button>
      </div>
    </div>
  </div>

  <!-- MODAL 4: GABUNG TUGAS KELOMPOK (KODE 6 DIGIT) -->
  <div id="join-task-modal" role="dialog" aria-modal="true" aria-labelledby="join-task-modal-title"
    class="hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-[22px] border border-slate-200 shadow-shell max-w-md w-full overflow-hidden animate-modal">
      <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 id="join-task-modal-title" class="text-base font-bold text-slate-900">Gabung Tugas Kelompok</h2>
          <p class="text-xs text-slate-500 mt-0.5">Masukkan kode undangan 6 digit dari ketua kelompok.</p>
        </div>
        <button type="button" onclick="closeModal('join-task-modal')" aria-label="Tutup modal gabung"
          class="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer">&times;</button>
      </div>

      <form onsubmit="handleJoinTaskSubmit(event)" novalidate class="p-6 space-y-4">
        <div>
          <label for="join-invite-code" class="block text-xs font-semibold text-slate-700 mb-1.5">Kode Undangan (6 Digit) <span class="text-red-500">*</span></label>
          <input id="join-invite-code" type="text" maxlength="6" placeholder="Contoh: AB12CD" required
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase tracking-widest text-slate-900 focus:border-cyanbrand-500 focus:ring-2 focus:ring-cyanbrand-500/20 outline-none transition" />
          <p id="err-join-invite-code" class="hidden mt-1 text-xs text-red-600 font-medium"></p>
        </div>

        <div class="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <button type="button" onclick="closeModal('join-task-modal')"
            class="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">Batal</button>
          <button type="submit" id="btn-submit-join-task"
            class="px-5 py-2 rounded-xl bg-cyanbrand-500 hover:bg-cyanbrand-600 disabled:opacity-60 text-white text-xs font-semibold shadow-xs cursor-pointer">Gabung Sekarang</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL 5: DETAIL GAMIFIKASI (STREAK, SAFE DAY, XP & RIWAYAT) -->
  <div id="gamification-modal" role="dialog" aria-modal="true" aria-labelledby="gamification-modal-title"
    class="hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-[22px] border border-slate-200 shadow-shell max-w-lg w-full overflow-hidden animate-modal">
      <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 id="gamification-modal-title" class="text-base font-bold text-slate-900">Streak &amp; XP Akademik</h2>
          <p class="text-xs text-slate-500 mt-0.5">Progres konsistensi belajar Anda (zona waktu WIB).</p>
        </div>
        <button type="button" onclick="closeModal('gamification-modal')" aria-label="Tutup modal gamifikasi"
          class="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer">&times;</button>
      </div>
      <div id="gamification-modal-body" class="p-6 max-h-[75vh] overflow-y-auto space-y-4">
        <!-- Diisi dinamis oleh JS -->
      </div>
    </div>
  </div>

  <!-- MODAL 6: PROFIL AKUN, GRUP TERGABUNG & PENGATURAN -->
  <div id="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title"
    class="hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-[22px] border border-slate-200 shadow-shell max-w-xl w-full overflow-hidden animate-modal">
      <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 id="profile-modal-title" class="text-base font-bold text-slate-900">Profil &amp; Pengaturan Akun</h2>
          <p class="text-xs text-slate-500 mt-0.5">Informasi akun, grup tugas, mata kuliah, pengaturan, dan panduan FAQ.</p>
        </div>
        <button type="button" onclick="closeModal('profile-modal')" aria-label="Tutup modal profil"
          class="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer">&times;</button>
      </div>
      <div id="profile-modal-body" class="p-6 max-h-[78vh] overflow-y-auto space-y-4">
        <!-- Diisi dinamis oleh JS -->
      </div>
    </div>
  </div>

  <script type="module" src="{{ asset('js/main.js') }}"></script>
</body>
</html>
