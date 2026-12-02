/**
 * Lapisan ApiClient: komunikasi HTTP ke /api/v1 dengan Bearer Token,
 * dukungan Idempotency-Key, penanganan 401, dan deteksi gangguan jaringan/offline.
 */

const API_BASE = '/api/v1';
const TOKEN_KEY = 'tuntask_token';

class ApiClient {
  constructor() {
    this.onUnauthorized = null;
  }

  setUnauthorizedHandler(handler) {
    this.onUnauthorized = handler;
  }

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
  }

  clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  isNetworkFailure(err) {
    if (!navigator.onLine) return true;
    return Boolean(err?.isNetworkError);
  }

  async request(path, options = {}) {
    if (!navigator.onLine) {
      const err = new Error('Koneksi internet terputus (offline).');
      err.isNetworkError = true;
      throw err;
    }

    const token = this.getToken();
    const headers = {
      'Accept': 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
      ...(options.headers || {}),
    };

    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, {
        method: options.method || 'GET',
        body: options.body,
        headers,
      });
    } catch {
      const err = new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      err.isNetworkError = true;
      throw err;
    }

    let payload = null;
    if (response.status !== 204) {
      try {
        payload = await response.json();
      } catch {
        payload = { message: 'Respons server tidak valid.' };
      }
    }

    if (response.status === 401) {
      const isAuthEndpoint = path === '/login' || path === '/register';
      if (!isAuthEndpoint) {
        this.clearToken();
        if (typeof this.onUnauthorized === 'function') {
          this.onUnauthorized(payload?.message || 'Sesi berakhir. Silakan masuk kembali.');
        }
      }
      const err = new Error(payload?.message || 'Tidak terautentikasi.');
      err.status = 401;
      err.payload = payload;
      throw err;
    }

    if (!response.ok) {
      const err = new Error(payload?.message || 'Terjadi kesalahan saat memproses permintaan.');
      err.status = response.status;
      err.payload = payload;
      throw err;
    }

    return payload;
  }
}

export const apiClient = new ApiClient();
