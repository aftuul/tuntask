/**
 * TaskRepository:
 * - Read (tasks, dashboard, statistics): network-first dengan fallback cache offline.
 * - Write (create, update, updateProgress, delete): Idempotency-Key + antrean tulis offline.
 */

import { apiClient } from '../core/apiClient.js';
import { offlineStore } from '../core/offlineStore.js';
import { generateIdempotencyKey } from '../core/utils.js';

export const taskRepository = {
  async fetchTasks(userId, queryString) {
    const cacheKey = `tasks_${queryString || 'default'}`;
    try {
      const res = await apiClient.request(`/tasks?${queryString}`);
      const result = {
        items: res.data || [],
        meta: res.meta || { current_page: 1, last_page: 1, per_page: 20, total: (res.data || []).length },
      };
      offlineStore.setCache(userId, cacheKey, result);
      return { ...result, isFromCache: false, cachedAt: null };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        const cached = offlineStore.getCache(userId, cacheKey);
        if (cached) {
          return { ...cached.data, isFromCache: true, cachedAt: cached.cachedAt };
        }
      }
      throw err;
    }
  },

  async fetchDashboard(userId) {
    const cacheKey = 'dashboard';
    try {
      const res = await apiClient.request('/dashboard');
      offlineStore.setCache(userId, cacheKey, res.data);
      return { data: res.data, isFromCache: false, cachedAt: null };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        const cached = offlineStore.getCache(userId, cacheKey);
        if (cached) {
          return { data: cached.data, isFromCache: true, cachedAt: cached.cachedAt };
        }
      }
      throw err;
    }
  },

  async fetchStatistics(userId) {
    const cacheKey = 'statistics';
    try {
      const res = await apiClient.request('/statistics');
      offlineStore.setCache(userId, cacheKey, res.data);
      return { data: res.data, isFromCache: false, cachedAt: null };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        const cached = offlineStore.getCache(userId, cacheKey);
        if (cached) {
          return { data: cached.data, isFromCache: true, cachedAt: cached.cachedAt };
        }
      }
      throw err;
    }
  },

  async createTask(userId, payload) {
    const idempotencyKey = generateIdempotencyKey();
    try {
      const res = await apiClient.request('/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
        idempotencyKey,
      });
      return { queued: false, data: res.data };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        offlineStore.enqueueWrite(userId, {
          idempotencyKey,
          method: 'POST',
          path: '/tasks',
          body: payload,
          label: `Buat tugas "${payload.title}"`,
        });
        return { queued: true, idempotencyKey };
      }
      throw err;
    }
  },

  async updateTask(userId, taskId, payload) {
    const idempotencyKey = generateIdempotencyKey();
    const path = `/tasks/${taskId}`;
    try {
      const res = await apiClient.request(path, {
        method: 'PUT',
        body: JSON.stringify(payload),
        idempotencyKey,
      });
      return { queued: false, data: res.data };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        offlineStore.enqueueWrite(userId, {
          idempotencyKey,
          method: 'PUT',
          path,
          body: payload,
          label: `Perbarui tugas "${payload.title}"`,
        });
        return { queued: true, idempotencyKey };
      }
      throw err;
    }
  },

  async updateTaskProgress(userId, taskId, payload, taskTitle = '') {
    const idempotencyKey = generateIdempotencyKey();
    const path = `/tasks/${taskId}/progress`;
    try {
      const res = await apiClient.request(path, {
        method: 'PATCH',
        body: JSON.stringify(payload),
        idempotencyKey,
      });
      return { queued: false, data: res.data };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        offlineStore.enqueueWrite(userId, {
          idempotencyKey,
          method: 'PATCH',
          path,
          body: payload,
          label: `Ubah progres "${taskTitle || taskId}" (${payload.progress}%)`,
        });
        return { queued: true, idempotencyKey };
      }
      throw err;
    }
  },

  async deleteTask(userId, taskId, taskTitle = '') {
    const idempotencyKey = generateIdempotencyKey();
    const path = `/tasks/${taskId}`;
    try {
      await apiClient.request(path, {
        method: 'DELETE',
        idempotencyKey,
      });
      return { queued: false };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        offlineStore.enqueueWrite(userId, {
          idempotencyKey,
          method: 'DELETE',
          path,
          body: null,
          label: `Hapus tugas "${taskTitle || taskId}"`,
        });
        return { queued: true, idempotencyKey };
      }
      throw err;
    }
  },
};
