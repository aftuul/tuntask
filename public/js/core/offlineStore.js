/**
 * Lapisan OfflineStore:
 * 1) Read Cache berbasis localStorage per pengguna (untuk mode offline / fallback).
 * 2) Write Queue dengan Idempotency-Key untuk mutasi saat offline dan replay otomatis saat online.
 */

import { nowWIBISOString } from './utils.js';

const CACHE_PREFIX = 'tuntask_cache_v1_';
const QUEUE_PREFIX = 'tuntask_write_queue_v1_';

export const offlineStore = {
  getCache(userId, key) {
    if (!userId) return null;
    try {
      const raw = localStorage.getItem(`${CACHE_PREFIX}${userId}_${key}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setCache(userId, key, data) {
    if (!userId) return;
    try {
      localStorage.setItem(
        `${CACHE_PREFIX}${userId}_${key}`,
        JSON.stringify({
          data,
          cachedAt: nowWIBISOString(),
        })
      );
    } catch {
      // Abaikan jika kuota penyimpanan browser penuh
    }
  },

  clearUserCache(userId) {
    if (!userId) return;
    const prefix = `${CACHE_PREFIX}${userId}_`;
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith(prefix)) localStorage.removeItem(k);
    });
  },

  getQueue(userId) {
    if (!userId) return [];
    try {
      const raw = localStorage.getItem(`${QUEUE_PREFIX}${userId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveQueue(userId, queue) {
    if (!userId) return;
    localStorage.setItem(`${QUEUE_PREFIX}${userId}`, JSON.stringify(queue));
  },

  enqueueWrite(userId, { idempotencyKey, method, path, body = null, label = 'Perubahan data' }) {
    const queue = this.getQueue(userId);
    if (queue.some((item) => item.idempotencyKey === idempotencyKey)) {
      return queue;
    }
    queue.push({
      idempotencyKey,
      method,
      path,
      body,
      label,
      createdAt: nowWIBISOString(),
      attempts: 0,
    });
    this.saveQueue(userId, queue);
    return queue;
  },

  removeQueueItem(userId, idempotencyKey) {
    const next = this.getQueue(userId).filter((item) => item.idempotencyKey !== idempotencyKey);
    this.saveQueue(userId, next);
    return next;
  },

  clearQueue(userId) {
    if (!userId) return;
    localStorage.removeItem(`${QUEUE_PREFIX}${userId}`);
  },

  /**
   * Memutar ulang seluruh antrean mutasi offline secara berurutan (FIFO) dengan Idempotency-Key.
   */
  async flushQueue(userId, apiClient) {
    const queue = this.getQueue(userId);
    if (queue.length === 0) {
      return { synced: 0, failed: 0, remaining: 0, errors: [] };
    }

    let synced = 0;
    let failed = 0;
    const errors = [];

    for (const item of queue) {
      if (!navigator.onLine) {
        break;
      }

      try {
        await apiClient.request(item.path, {
          method: item.method,
          body: item.body ? JSON.stringify(item.body) : undefined,
          idempotencyKey: item.idempotencyKey,
        });
        this.removeQueueItem(userId, item.idempotencyKey);
        synced += 1;
      } catch (err) {
        if (apiClient.isNetworkFailure(err)) {
          break;
        }
        // Error validasi/otorisasi permanen (422/403/404): keluarkan dari antrean agar tidak macet
        this.removeQueueItem(userId, item.idempotencyKey);
        failed += 1;
        errors.push(`${item.label}: ${err.message}`);
      }
    }

    return {
      synced,
      failed,
      remaining: this.getQueue(userId).length,
      errors,
    };
  },
};
