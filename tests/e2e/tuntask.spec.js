import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8000';

let testUser = {
  name: 'E2E Test User',
  email: '',
  password: 'password123',
  token: '',
};

let createdCourseId = null;

test.describe.serial('TunTask E2E Scenarios', () => {
  test.beforeAll(async ({ request }) => {
    const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    testUser.email = `e2e_${uniqueSuffix}@tuntask.test`;

    const res = await request.post(`${BASE_URL}/api/v1/register`, {
      headers: { Accept: 'application/json' },
      data: {
        name: testUser.name,
        email: testUser.email,
        password: testUser.password,
        password_confirmation: testUser.password,
      },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    testUser.token = body.data.token;
  });

  test.afterAll(async ({ request }) => {
    if (!testUser.token) return;
    // Bersihkan tugas & mata kuliah yang dibuat selama tes E2E
    const tasksRes = await request.get(`${BASE_URL}/api/v1/tasks?per_page=100`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${testUser.token}`,
      },
    });
    if (tasksRes.ok()) {
      const tasksBody = await tasksRes.json();
      for (const task of tasksBody.data || []) {
        await request.delete(`${BASE_URL}/api/v1/tasks/${task.id}`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${testUser.token}`,
          },
        });
      }
    }

    const coursesRes = await request.get(`${BASE_URL}/api/v1/courses`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${testUser.token}`,
      },
    });
    if (coursesRes.ok()) {
      const coursesBody = await coursesRes.json();
      for (const course of coursesBody.data || []) {
        await request.delete(`${BASE_URL}/api/v1/courses/${course.id}`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${testUser.token}`,
          },
        });
      }
    }
  });

  async function loginViaUI(page) {
    await page.goto('/');
    await expect(page.locator('#auth-view')).toBeVisible();
    await page.fill('#login-email', testUser.email);
    await page.fill('#login-password', testUser.password);
    await page.click('#btn-submit-login');
    await expect(page.locator('#main-view')).toBeVisible();
  }

  test('1. Login lalu reload halaman -> sesi pulih tanpa login ulang', async ({ page }) => {
    await loginViaUI(page);
    await expect(page.locator('#sidebar-user-email')).toHaveText(testUser.email);

    await page.reload();
    await expect(page.locator('#main-view')).toBeVisible();
    await expect(page.locator('#auth-view')).toBeHidden();
    await expect(page.locator('#sidebar-user-email')).toHaveText(testUser.email);
  });

  test('2. Hapus token atau respons 401 -> kembali ke halaman masuk dengan toast "Sesi Berakhir"', async ({ page }) => {
    await loginViaUI(page);

    // Stub 401 pada GET /api/v1/tasks saat refresh untuk mensimulasikan token tidak valid/dicabut
    await page.route('**/api/v1/tasks**', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Tidak terautentikasi. Silakan login terlebih dahulu.' }),
      });
    });

    await page.getByRole('button', { name: 'Segarkan' }).click();
    await expect(page.locator('#auth-view')).toBeVisible();
    await expect(page.locator('#toast-container')).toContainText('Sesi Berakhir');
  });

  test('3. Akun baru tanpa data -> state kosong tampil dengan tombol aksi', async ({ page }) => {
    await loginViaUI(page);
    await expect(page.locator('#center-workspace')).toContainText('Belum Ada Mata Kuliah Terdaftar');
    await expect(page.getByRole('button', { name: '+ Tambah Mata Kuliah Pertama' })).toBeVisible();
  });

  test('4. Form tugas dengan judul kosong -> pesan galat tampil di #err-task-title', async ({ page, request }) => {
    // Buat 1 mata kuliah terlebih dahulu via API agar form tugas bisa dibuka
    const courseRes = await request.post(`${BASE_URL}/api/v1/courses`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${testUser.token}`,
      },
      data: { name: 'Mata Kuliah E2E' },
    });
    expect(courseRes.status()).toBe(201);
    createdCourseId = (await courseRes.json()).data.id;

    await loginViaUI(page);
    await expect(page.locator('#center-workspace')).toContainText('Daftar Tugas Masih Kosong');
    await page.getByRole('button', { name: 'Buat Tugas', exact: true }).click();
    await expect(page.locator('#task-modal')).toBeVisible();

    await page.fill('#task-title', '');
    await page.click('#btn-submit-task');

    await expect(page.locator('#err-task-title')).toBeVisible();
    await expect(page.locator('#err-task-title')).toContainText('wajib diisi');
  });

  test('5. Offline lalu tulis: context.setOffline(true), tambah tugas -> toast dan spanduk antrean tampil', async ({ page, context }) => {
    await loginViaUI(page);
    await expect(page.locator('#center-workspace')).toContainText('Daftar Tugas Masih Kosong');

    await context.setOffline(true);
    await page.getByRole('button', { name: 'Buat Tugas', exact: true }).click();
    await page.fill('#task-title', 'Tugas Offline E2E');
    await page.click('#btn-submit-task');

    await expect(page.locator('#toast-container')).toContainText('Disimpan ke Antrean Offline');
    await expect(page.locator('#center-workspace')).toContainText('menunggu sinkronisasi');
    await context.setOffline(false);
  });

  test('6. Online lagi: antrean tersinkron, tugas muncul di daftar, dan POST /tasks membawa Idempotency-Key', async ({ page, context }) => {
    await loginViaUI(page);

    const postTaskRequests = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && req.url().includes('/api/v1/tasks')) {
        postTaskRequests.push({
          url: req.url(),
          idempotencyKey: req.headers()['idempotency-key'] || null,
        });
      }
    });

    // Buat tugas saat offline di sesi ini, lalu kembali online untuk memicu sinkronisasi
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Buat Tugas', exact: true }).click();
    await page.fill('#task-title', 'Tugas Offline E2E');
    await page.click('#btn-submit-task');
    await expect(page.locator('#center-workspace')).toContainText('menunggu sinkronisasi');

    const syncResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/tasks') && res.request().method() === 'POST' && res.status() === 201
    );
    await context.setOffline(false);
    await syncResponsePromise;

    await expect(page.locator('#center-workspace')).toContainText('Tugas Offline E2E');
    expect(postTaskRequests.length).toBeGreaterThanOrEqual(1);
    expect(postTaskRequests[0].idempotencyKey).toBeTruthy();
  });

  test('7. Cache baca: muat saat online, lalu API offline + reload -> data tetap tampil dengan penanda cache', async ({ page }) => {
    await loginViaUI(page);
    await expect(page.locator('#center-workspace')).toContainText('Tugas Offline E2E');

    // Simulasikan API tidak dapat dijangkau saat reload (karena app tidak memiliki Service Worker untuk HTML shell)
    await page.route('**/api/v1/**', async (route) => {
      await route.abort('internetdisconnected');
    });

    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.locator('#main-view')).toBeVisible();
    await expect(page.locator('#center-workspace')).toContainText('Data Cache:');
    await expect(page.locator('#center-workspace')).toContainText('Tugas Offline E2E');
  });

  test('8. Pull-to-refresh dengan emulasi sentuh menarik ke bawah >70px memicu request GET /tasks baru', async ({ browser }) => {
    const touchContext = await browser.newContext({
      baseURL: BASE_URL,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    const page = await touchContext.newPage();

    try {
      await page.goto('/');
      await page.fill('#login-email', testUser.email);
      await page.fill('#login-password', testUser.password);
      await page.click('#btn-submit-login');
      await expect(page.locator('#main-view')).toBeVisible();
      await expect(page.locator('#center-workspace')).toContainText('Tugas Offline E2E');

      const workspace = page.locator('#center-workspace');
      const box = await workspace.boundingBox();
      expect(box).not.toBeNull();

      const startX = box.x + box.width / 2;
      const startY = box.y + 80;

      const tasksGetPromise = page.waitForRequest(
        (req) => req.method() === 'GET' && req.url().includes('/api/v1/tasks')
      );

      // Simulasikan touchstart -> touchmove (+110px) -> touchend pada #center-workspace
      await workspace.evaluate((el, { yStart }) => {
        const t1 = new Touch({ identifier: 1, target: el, clientX: 150, clientY: yStart });
        el.dispatchEvent(new TouchEvent('touchstart', { touches: [t1], targetTouches: [t1], changedTouches: [t1], bubbles: true }));

        const t2 = new Touch({ identifier: 1, target: el, clientX: 150, clientY: yStart + 110 });
        el.dispatchEvent(new TouchEvent('touchmove', { touches: [t2], targetTouches: [t2], changedTouches: [t2], bubbles: true }));

        el.dispatchEvent(new TouchEvent('touchend', { touches: [], targetTouches: [], changedTouches: [t2], bubbles: true }));
      }, { yStart: startY, xStart: startX });

      const req = await tasksGetPromise;
      expect(req.url()).toContain('/api/v1/tasks');
    } finally {
      await touchContext.close();
    }
  });
});

// ==========================================
// TAMBAHAN SKENARIO DARI NASYWAA (Tugas 7)
// ==========================================

test('E2E-11: Pengguna gagal login karena password salah', async ({ page }) => {
  await page.goto('/');
  
  // 1. Tunggu form login muncul
  await page.locator('#login-email').waitFor({ state: 'visible', timeout: 10000 });
  
  // 2. Isi form
  await page.fill('#login-email', 'demo@tuntask.test');
  await page.fill('#login-password', 'password_salah_123');
  
  // 3. Klik tombol login
  await page.click('button:has-text("Masuk ke Ruang Kerja TunTask")');
  
  // 4. Cek kotak peringatan atas (bukan per-field)
  // Berdasarkan HTML, kotak ini memiliki ID "login-alert"
  await expect(page.locator('#login-alert')).toBeVisible({ timeout: 5000 });
});

test('E2E-12: Pengguna berhasil login dan melihat dashboard', async ({ page }) => {
  await page.goto('/');
  
  // 1. Tunggu form login muncul
  await page.locator('#login-email').waitFor({ state: 'visible', timeout: 10000 });
  
  // 2. Isi form dengan akun demo
  await page.fill('#login-email', 'demo@tuntask.test');
  await page.fill('#login-password', 'password123');
  
  // 3. Klik tombol login
  await page.click('button:has-text("Masuk ke Ruang Kerja TunTask")');
  
  // 4. Tunggu halaman utama muncul
  // ID untuk halaman utama adalah #main-view (sesuai file HTML)
  await expect(page.locator('#main-view')).toBeVisible({ timeout: 10000 });
});


test('E2E-13: Pengguna gagal login karena email belum terdaftar', async ({ page }) => {
  await page.goto('/');

  // 1. Tunggu form login muncul
  await page.locator('#login-email').waitFor({
    state: 'visible',
    timeout: 10000
  });

  // 2. Isi form menggunakan email yang tidak terdaftar
  await page.fill('#login-email', 'pengguna.tidakada@tuntask.test');
  await page.fill('#login-password', 'password123');

  // 3. Klik tombol login
  await page.click('button:has-text("Masuk ke Ruang Kerja TunTask")');

  // 4. Pastikan peringatan login muncul
  await expect(page.locator('#login-alert')).toBeVisible({
    timeout: 5000
  });
});
