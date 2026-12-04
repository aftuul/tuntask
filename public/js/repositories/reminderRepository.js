/**
 * ReminderRepository: pengingat mendekati deadline & notifikasi in-app (lonceng header).
 */

import { apiClient } from '../core/apiClient.js';
import { offlineStore } from '../core/offlineStore.js';
import { generateIdempotencyKey } from '../core/utils.js';

export const reminderRepository = {
  async fetchReminders(userId) {
    const cacheKey = 'reminders';
    try {
      const res = await apiClient.request('/reminders');
      offlineStore.setCache(userId, cacheKey, res.data);
      return { data: res.data, isFromCache: false };
    } catch (err) {
      if (apiClient.isNetworkFailure(err)) {
        const cached = offlineStore.getCache(userId, cacheKey);
        if (cached) {
          return { data: cached.data, isFromCache: true };
        }
      }
      throw err;
    }
  },

  async sendReminder(taskId, payload) {
    const res = await apiClient.request(`/tasks/${taskId}/remind`, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey: generateIdempotencyKey(),
    });
    return res.data;
  },

  async markAsRead(reminderId) {
    const res = await apiClient.request(`/reminders/${reminderId}/read`, {
      method: 'PATCH',
      idempotencyKey: generateIdempotencyKey(),
    });
    return res.data;
  },

  async markAllAsRead() {
    await apiClient.request('/reminders/read-all', {
      method: 'POST',
      idempotencyKey: generateIdempotencyKey(),
    });
  },
};
