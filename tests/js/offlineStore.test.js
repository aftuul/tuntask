import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, setOnlineStatus, jsonResponse } from './helpers/globals.js';
import { offlineStore } from '../../public/js/core/offlineStore.js';
import { generateIdempotencyKey } from '../../public/js/core/utils.js';

test('1. offlineStore.enqueueWrite tidak menambah entri dengan idempotencyKey yang sama', () => {
  installBrowserStubs({ online: false });
  const userId = 10;

  offlineStore.enqueueWrite(userId, {
    idempotencyKey: 'key-123',
    method: 'POST',
    path: '/tasks',
    body: { title: 'Tugas A' },
    label: 'Buat tugas A',
  });

  offlineStore.enqueueWrite(userId, {
    idempotencyKey: 'key-123',
    method: 'POST',
    path: '/tasks',
    body: { title: 'Tugas A duplikat' },
    label: 'Buat tugas A duplikat',
  });

  const queue = offlineStore.getQueue(userId);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].body.title, 'Tugas A');
});

test('2. offlineStore.flushQueue mengirim berurutan FIFO dan menghapus entri yang sukses', async () => {
  installBrowserStubs({ online: true });
  const userId = 11;

  offlineStore.enqueueWrite(userId, {
    idempotencyKey: 'k1',
    method: 'POST',
    path: '/courses',
    body: { name: 'Matkul 1' },
    label: 'Matkul 1',
  });
  offlineStore.enqueueWrite(userId, {
    idempotencyKey: 'k2',
    method: 'POST',
    path: '/tasks',
    body: { title: 'Tugas 2' },
    label: 'Tugas 2',
  });

  const sentOrder = [];
  const fakeApiClient = {
    isNetworkFailure: () => false,
    async request(path, options) {
      sentOrder.push({ path, key: options.idempotencyKey });
      return { message: 'OK', data: {} };
    },
  };

  const result = await offlineStore.flushQueue(userId, fakeApiClient);
  assert.deepEqual(sentOrder, [
    { path: '/courses', key: 'k1' },
    { path: '/tasks', key: 'k2' },
  ]);
  assert.equal(result.synced, 2);
  assert.equal(result.failed, 0);
  assert.equal(result.remaining, 0);
  assert.equal(offlineStore.getQueue(userId).length, 0);
});

test('3. offlineStore.flushQueue berhenti dan mempertahankan sisa antrean saat terjadi galat jaringan', async () => {
  installBrowserStubs({ online: true });
  const userId = 12;

  offlineStore.enqueueWrite(userId, {
    idempotencyKey: 'k1',
    method: 'POST',
    path: '/tasks',
    body: { title: 'Pertama' },
    label: 'Pertama',
  });
  offlineStore.enqueueWrite(userId, {
    idempotencyKey: 'k2',
    method: 'POST',
    path: '/tasks',
    body: { title: 'Kedua' },
    label: 'Kedua',
  });

  let callCount = 0;
  const fakeApiClient = {
    isNetworkFailure: (err) => Boolean(err?.isNetworkError),
    async request() {
      callCount += 1;
      if (callCount === 1) {
        return { message: 'OK' };
      }
      const err = new Error('Network down');
      err.isNetworkError = true;
      throw err;
    },
  };

  const result = await offlineStore.flushQueue(userId, fakeApiClient);
  assert.equal(result.synced, 1);
  assert.equal(result.remaining, 1);

  const remaining = offlineStore.getQueue(userId);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].idempotencyKey, 'k2');
});

test('4. offlineStore.flushQueue mengeluarkan entri yang ditolak 422 dan melaporkannya di errors', async () => {
  installBrowserStubs({ online: true });
  const userId = 13;

  offlineStore.enqueueWrite(userId, {
    idempotencyKey: 'k-invalid',
    method: 'POST',
    path: '/tasks',
    body: { title: '' },
    label: 'Buat tugas kosong',
  });

  const fakeApiClient = {
    isNetworkFailure: () => false,
    async request() {
      const err = new Error('Judul tugas wajib diisi.');
      err.status = 422;
      throw err;
    },
  };

  const result = await offlineStore.flushQueue(userId, fakeApiClient);
  assert.equal(result.synced, 0);
  assert.equal(result.failed, 1);
  assert.equal(result.remaining, 0);
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /Buat tugas kosong: Judul tugas wajib diisi\./);
  assert.equal(offlineStore.getQueue(userId).length, 0);
});

test('5. offlineStore.getCache dan setCache terpisah per userId', () => {
  installBrowserStubs({ online: true });

  offlineStore.setCache(1, 'courses_list', [{ id: 1, name: 'Basis Data' }]);
  offlineStore.setCache(2, 'courses_list', [{ id: 2, name: 'Jaringan' }]);

  const cacheUser1 = offlineStore.getCache(1, 'courses_list');
  const cacheUser2 = offlineStore.getCache(2, 'courses_list');

  assert.equal(cacheUser1.data[0].name, 'Basis Data');
  assert.equal(cacheUser2.data[0].name, 'Jaringan');
  assert.equal(offlineStore.getCache(3, 'courses_list'), null);
});

test('12. generateIdempotencyKey menghasilkan nilai unik pada dua panggilan', () => {
  const key1 = generateIdempotencyKey();
  const key2 = generateIdempotencyKey();

  assert.equal(typeof key1, 'string');
  assert.ok(key1.length > 10);
  assert.notEqual(key1, key2);
});
