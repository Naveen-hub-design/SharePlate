import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { authApi, apiClient } from '../api/client';
import { authService } from '../services/authService';

// Mock authApi & apiClient
vi.mock('../api/client', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    getMe: vi.fn().mockResolvedValue({ data: { user: null } }),
    updateProfile: vi.fn(),
    logout: vi.fn(),
    refreshToken: vi.fn(),
  },
  apiClient: {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

describe('AuthContext and authService', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('provides authentication helpers and initializes with null user', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toBeNull();
    expect(result.current.isDonor).toBe(false);
    expect(result.current.isReceiver).toBe(false);
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.isVerified).toBe(false);
  });

  it('correctly sets role helpers and stores access & refresh tokens on login', async () => {
    const fakeDonor = {
      id: 'donor-123',
      email: 'donor@tajhotels.demo',
      full_name: 'Taj Banquet Kitchen',
      role: 'DONOR',
      is_active: true,
      created_at: new Date().toISOString(),
      organization: {
        id: 'org-1',
        name: 'Taj Hotels Bangalore',
        verification_status: 'VERIFIED',
      },
    };

    (apiClient.post as any).mockResolvedValueOnce({
      data: {
        access_token: 'fake-jwt-access-token-123',
        refresh_token: 'fake-jwt-refresh-token-456',
        user: fakeDonor,
      },
    });

    const logged = await authService.login({ email: 'donor@tajhotels.demo', password: 'password123' });
    expect(logged.user.id).toBe('donor-123');
    expect(logged.token).toBe('fake-jwt-access-token-123');
    expect(localStorage.getItem('token')).toBe('fake-jwt-access-token-123');
    expect(localStorage.getItem('refresh_token')).toBe('fake-jwt-refresh-token-456');
  });

  it('correctly stores access and refresh tokens on registration', async () => {
    const fakeReceiver = {
      id: 'receiver-123',
      email: 'shelter@bangalore.demo',
      full_name: 'Community Shelter',
      role: 'RECEIVER',
      is_active: true,
    };

    (apiClient.post as any).mockResolvedValueOnce({
      data: {
        access_token: 'fake-jwt-register-access-token',
        refresh_token: 'fake-jwt-register-refresh-token',
        user: fakeReceiver,
      },
    });

    const registered = await authService.register({ email: 'shelter@bangalore.demo' });
    expect(registered.user.id).toBe('receiver-123');
    expect(localStorage.getItem('token')).toBe('fake-jwt-register-access-token');
    expect(localStorage.getItem('refresh_token')).toBe('fake-jwt-register-refresh-token');
  });

  it('executes refresh requests and updates rotated tokens', async () => {
    localStorage.setItem('token', 'old-access-token');
    localStorage.setItem('refresh_token', 'old-refresh-token');

    (apiClient.post as any).mockResolvedValueOnce({
      data: {
        access_token: 'new-rotated-access-token',
        refresh_token: 'new-rotated-refresh-token',
      },
    });

    const result = await authService.refreshToken();
    expect(result).not.toBeNull();
    expect(result?.token).toBe('new-rotated-access-token');
    expect(result?.refreshToken).toBe('new-rotated-refresh-token');
    expect(localStorage.getItem('token')).toBe('new-rotated-access-token');
    expect(localStorage.getItem('refresh_token')).toBe('new-rotated-refresh-token');
    expect(apiClient.post).toHaveBeenCalledWith(
      '/auth/refresh',
      { refresh_token: 'old-refresh-token' },
      { headers: { Authorization: 'Bearer old-refresh-token' } }
    );
  });

  it('sends server-side revocation on logout and reports serverRevoked accurately', async () => {
    localStorage.setItem('token', 'live-access-token');
    localStorage.setItem('refresh_token', 'live-refresh-token');

    (apiClient.post as any).mockResolvedValueOnce({ data: { message: 'Tokens revoked' } });

    const logoutResult = await authService.logout();
    expect(logoutResult.serverRevoked).toBe(true);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(apiClient.post).toHaveBeenCalledWith(
      '/auth/logout',
      { refresh_token: 'live-refresh-token' },
      { headers: { Authorization: 'Bearer live-access-token' } }
    );
  });

  it('does not falsely report serverRevoked when server-side revocation fails', async () => {
    localStorage.setItem('token', 'failing-access-token');
    localStorage.setItem('refresh_token', 'failing-refresh-token');

    (apiClient.post as any).mockRejectedValueOnce(new Error('Network error or 500'));

    const logoutResult = await authService.logout();
    expect(logoutResult.serverRevoked).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
  });

  it('clears context state on logout', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });
});
