/**
 * CourseRepository:
 * - Read: network-first dengan fallback cache offline (OfflineStore).
 * - Write: mengirimkan Idempotency-Key; jika offline/putus jaringan, masuk antrean tulis.
 */

import { apiClient } from '../core/apiClient.js';
import { offlineStore } from '../core/offlineStore.js';
import { generateIdempotencyKey } from '../core/utils.js';

export const courseRepository = {
  async fetchCourses(userId) {
    const cacheKey = 'courses_list';
    try {
      const res = await apiClient.request('/courses');
      const items = res.data || [];
      offlineStore.setCache(userId, cacheKey, items);
      return { items, isFromCache: false, cachedAt: null };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        const cached = offlineStore.getCache(userId, cacheKey);
        if (cached) {
          return { items: cached.data || [], isFromCache: true, cachedAt: cached.cachedAt };
        }
      }
      throw err;
    }
  },

  async createCourse(userId, payload) {
    const idempotencyKey = generateIdempotencyKey();
    try {
      const res = await apiClient.request('/courses', {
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
          path: '/courses',
          body: payload,
          label: `Tambah mata kuliah "${payload.name}"`,
        });
        return { queued: true, idempotencyKey };
      }
      throw err;
    }
  },

  async updateCourse(userId, courseId, payload) {
    const idempotencyKey = generateIdempotencyKey();
    const path = `/courses/${courseId}`;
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
          label: `Ubah mata kuliah "${payload.name}"`,
        });
        return { queued: true, idempotencyKey };
      }
      throw err;
    }
  },

  async deleteCourse(userId, courseId, courseName = '') {
    const idempotencyKey = generateIdempotencyKey();
    const path = `/courses/${courseId}`;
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
          label: `Hapus mata kuliah "${courseName || courseId}"`,
        });
        return { queued: true, idempotencyKey };
      }
      throw err;
    }
  },
};
