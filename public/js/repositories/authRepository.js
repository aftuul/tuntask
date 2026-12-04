/**
 * AuthRepository: mengelola login, register, logout, dan profil pengguna aktif.
 */

import { apiClient } from '../core/apiClient.js';

export const authRepository = {
  async login(email, password) {
    const res = await apiClient.request('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    apiClient.setToken(res.data.token);
    return res.data;
  },

  async register({ name, email, phone, password, password_confirmation }) {
    const res = await apiClient.request('/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone: phone || null, password, password_confirmation }),
    });
    apiClient.setToken(res.data.token);
    return res.data;
  },

  async getMe() {
    const res = await apiClient.request('/me');
    return res.data;
  },

  async getProfile() {
    const res = await apiClient.request('/profile');
    return res.data;
  },

  async updateProfile(payload) {
    const res = await apiClient.request('/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async logout() {
    try {
      await apiClient.request('/logout', { method: 'POST' });
    } finally {
      apiClient.clearToken();
    }
  },
};
