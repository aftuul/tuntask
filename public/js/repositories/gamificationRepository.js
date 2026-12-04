/**
 * GamificationRepository: mengambil ringkasan XP, level, streak WIB, dan Safe Day.
 */

import { apiClient } from '../core/apiClient.js';
import { offlineStore } from '../core/offlineStore.js';

export const gamificationRepository = {
  async fetchGamification(userId) {
    const cacheKey = 'gamification';
    try {
      const res = await apiClient.request('/gamification');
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
};
