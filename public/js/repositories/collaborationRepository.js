/**
 * CollaborationRepository: mengelola undangan kode 6 digit, anggota email, dan sub-tugas (PIC).
 */

import { apiClient } from '../core/apiClient.js';
import { generateIdempotencyKey } from '../core/utils.js';

export const collaborationRepository = {
  async generateInviteCode(taskId) {
    const res = await apiClient.request(`/tasks/${taskId}/invite-code`, {
      method: 'POST',
      idempotencyKey: generateIdempotencyKey(),
    });
    return res.data;
  },

  async joinByCode(inviteCode) {
    const res = await apiClient.request('/tasks/join', {
      method: 'POST',
      body: JSON.stringify({ invite_code: inviteCode }),
      idempotencyKey: generateIdempotencyKey(),
    });
    return res.data;
  },

  async inviteMember(taskId, email) {
    const res = await apiClient.request(`/tasks/${taskId}/members`, {
      method: 'POST',
      body: JSON.stringify({ email }),
      idempotencyKey: generateIdempotencyKey(),
    });
    return res.data;
  },

  async removeMember(taskId, userId) {
    await apiClient.request(`/tasks/${taskId}/members/${userId}`, {
      method: 'DELETE',
      idempotencyKey: generateIdempotencyKey(),
    });
  },

  async storeSubtask(taskId, payload) {
    const res = await apiClient.request(`/tasks/${taskId}/subtasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey: generateIdempotencyKey(),
    });
    return res.data;
  },

  async updateSubtask(subtaskId, payload) {
    const res = await apiClient.request(`/subtasks/${subtaskId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      idempotencyKey: generateIdempotencyKey(),
    });
    return res.data;
  },

  async deleteSubtask(subtaskId) {
    await apiClient.request(`/subtasks/${subtaskId}`, {
      method: 'DELETE',
      idempotencyKey: generateIdempotencyKey(),
    });
  },
};
