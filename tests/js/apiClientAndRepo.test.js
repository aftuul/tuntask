import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, setOnlineStatus, mockFetch, jsonResponse } from './helpers/globals.js';
import { apiClient } from '../../public/js/core/apiClient.js';
import { taskRepository } from '../../public/js/repositories/taskRepository.js';
import { offlineStore } from '../../public/js/core/offlineStore.js';

test('6. apiClient menyisipkan Authorization Bearer dan Idempotency-Key bila diberikan', async () => {
  installBrowserStubs({ online: true });
  apiClient.setUnauthorizedHandler(null);
  apiClient.setToken('secret-token-123');

  const calls = mockFetch(async () => jsonResponse(200, { message: 'OK', data: {} }));

  await apiClient.request('/tasks', {
    method: 'POST',
    body: JSON.stringify({ title: 'Test' }),
    idempotencyKey: 'idem-abc-123',
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/v1/tasks');
  assert.equal(calls[0].options.headers['Authorization'], 'Bearer secret-token-123');
  assert.equal(calls[0].options.headers['Idempotency-Key'], 'idem-abc-123');
  assert.equal(calls[0].options.headers['Accept'], 'application/json');
  assert.equal(calls[0].options.headers['Content-Type'], 'application/json');
});

test('7. apiClient: 401 pada endpoint terproteksi menghapus token & memanggil handler; pada /login TIDAK memanggil handler', async () => {
  installBrowserStubs({ online: true });
  apiClient.setToken('active-token');

  let unauthorizedCalled = 0;
  apiClient.setUnauthorizedHandler(() => {
    unauthorizedCalled += 1;
  });

  mockFetch(async () => jsonResponse(401, { message: 'Email atau password salah.' }));

  // Pada /login -> handler TIDAK boleh dipanggil dan token tidak dihapus oleh /login
  await assert.rejects(
    () => apiClient.request('/login', { method: 'POST', body: JSON.stringify({ email: 'a@b.c', password: 'x' }) }),
    (err) => err.status === 401
  );
  assert.equal(unauthorizedCalled, 0);
  assert.equal(apiClient.getToken(), 'active-token');

  // Pada endpoint terproteksi -> token dihapus & handler dipanggil
  await assert.rejects(
    () => apiClient.request('/me'),
    (err) => err.status === 401
  );
  assert.equal(unauthorizedCalled, 1);
  assert.equal(apiClient.getToken(), null);
});

test('8. apiClient: saat navigator.onLine=false melempar error dengan isNetworkError=true tanpa memanggil fetch', async () => {
  installBrowserStubs({ online: false });
  const calls = mockFetch(async () => jsonResponse(200, {}));

  await assert.rejects(
    () => apiClient.request('/tasks'),
    (err) => err.isNetworkError === true
  );
  assert.equal(calls.length, 0);
});

test('9. taskRepository.fetchTasks: jaringan gagal + ada cache -> isFromCache=true; tidak ada cache -> error dilempar', async () => {
  installBrowserStubs({ online: true });
  apiClient.setToken('tok');
  const userId = 20;

  // Simpan cache untuk query tertentu
  offlineStore.setCache(userId, 'tasks_page=1', {
    items: [{ id: 99, title: 'Cached Task' }],
    meta: { current_page: 1, last_page: 1, per_page: 20, total: 1 },
  });

  // Simulasikan offline
  setOnlineStatus(false);

  const cachedRes = await taskRepository.fetchTasks(userId, 'page=1');
  assert.equal(cachedRes.isFromCache, true);
  assert.equal(cachedRes.items[0].title, 'Cached Task');
  assert.ok(cachedRes.cachedAt);

  // Query tanpa cache harus melempar error
  await assert.rejects(
    () => taskRepository.fetchTasks(userId, 'page=2'),
    (err) => err.isNetworkError === true
  );
});

test('10. taskRepository.createTask: jaringan gagal -> queued=true dengan UUID; galat 422 -> dilempar dan TIDAK diantrekan', async () => {
  installBrowserStubs({ online: false });
  apiClient.setToken('tok');
  const userId = 21;

  // Kasus 1: offline -> masuk antrean dengan UUID
  const queuedRes = await taskRepository.createTask(userId, {
    course_id: 1,
    title: 'Tugas Offline',
    deadline: '2026-12-10T23:59:00+07:00',
    priority: 'tinggi',
  });

  assert.equal(queuedRes.queued, true);
  assert.match(queuedRes.idempotencyKey, /^[0-9a-f-]{36}$/i);
  assert.equal(offlineStore.getQueue(userId).length, 1);

  // Kasus 2: online tapi validasi gagal 422 -> dilempar, tidak masuk antrean
  setOnlineStatus(true);
  mockFetch(async () =>
    jsonResponse(422, {
      message: 'Validasi gagal',
      errors: { title: ['Judul tugas wajib diisi.'] },
    })
  );

  await assert.rejects(
    () => taskRepository.createTask(userId, { course_id: 1, title: '' }),
    (err) => err.status === 422
  );
  // Antrean tetap 1 (tidak bertambah)
  assert.equal(offlineStore.getQueue(userId).length, 1);
});

test('11. taskRepository.createTask sukses -> queued=false dan header Idempotency-Key terkirim', async () => {
  installBrowserStubs({ online: true });
  apiClient.setToken('tok-ok');
  const userId = 22;

  const calls = mockFetch(async () =>
    jsonResponse(201, {
      message: 'Tugas berhasil ditambahkan',
      data: { id: 55, title: 'Tugas Online' },
    })
  );

  const res = await taskRepository.createTask(userId, {
    course_id: 1,
    title: 'Tugas Online',
    deadline: '2026-12-10T23:59:00+07:00',
    priority: 'sedang',
  });

  assert.equal(res.queued, false);
  assert.equal(res.data.id, 55);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].options.headers['Idempotency-Key']);
  assert.equal(offlineStore.getQueue(userId).length, 0);
});
