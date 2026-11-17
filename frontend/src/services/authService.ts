import { apiClient } from '../api/client';
import type { User } from '../types';

export const authService = {
  login: async (credentials: { email: string; password: string }): Promise<{ user: User; token: string }> => {
    const res = await apiClient.post('/auth/login', credentials);
    const token = res.data.access_token || res.data.token;
    const refreshToken = res.data.refresh_token;
    if (token) {
      localStorage.setItem('token', token);
    }
    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken);
    }
    const user = res.data.user;
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    }
    return { user, token };
  },

  register: async (payload: any): Promise<{ user: User; token: string }> => {
    const res = await apiClient.post('/auth/register', payload);
    const token = res.data.access_token || res.data.token;
    const refreshToken = res.data.refresh_token;
    if (token) {
      localStorage.setItem('token', token);
    }
    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken);
    }
    const user = res.data.user;
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    }
    return { user, token };
  },

  getMe: async (): Promise<{ user: User }> => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },

  updateProfile: async (payload: any): Promise<{ user: User; message: string }> => {
    const res = await apiClient.put('/auth/profile', payload);
    return res.data;
  },

  refreshToken: async (): Promise<{ token: string; refreshToken: string } | null> => {
    const currentRefreshToken = localStorage.getItem('refresh_token');
    if (!currentRefreshToken) return null;

    try {
      if (typeof apiClient?.post === 'function') {
        const res = await apiClient.post(
          '/auth/refresh',
          { refresh_token: currentRefreshToken },
          { headers: { Authorization: `Bearer ${currentRefreshToken}` } }
        );
        const newToken = res.data.access_token;
        const newRefreshToken = res.data.refresh_token;
        if (newToken) {
          localStorage.setItem('token', newToken);
        }
        if (newRefreshToken) {
          localStorage.setItem('refresh_token', newRefreshToken);
        }
        return { token: newToken, refreshToken: newRefreshToken || currentRefreshToken };
      }
      return null;
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      return null;
    }
  },

  logout: async (): Promise<{ serverRevoked: boolean }> => {
    const token = localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refresh_token');

    // Immediately clear local authorization credentials and domain-specific cached data
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('shareplate_draft_donation');
    localStorage.removeItem('shareplate_cached_coords');
    sessionStorage.clear();

    let serverRevoked = false;
    try {
      if (token && typeof apiClient?.post === 'function') {
        await apiClient.post(
          '/auth/logout',
          refreshToken ? { refresh_token: refreshToken } : {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        serverRevoked = true;
      }
    } catch {
      serverRevoked = false;
    }

    return { serverRevoked };
  },
};
