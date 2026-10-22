import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from './types';

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length(): number { return this.values.size; }
  clear(): void { this.values.clear(); }
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null; }
  removeItem(key: string): void { this.values.delete(key); }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

const session: AuthResponse = {
  access_token: 'access-token',
  refresh_token: 'refresh-token',
  token_type: 'Bearer',
  expires_in: 900,
  refresh_expires_in: 604_800,
  user: {
    id: '9f723f10-b43b-4a79-9a22-97c1de38cf27',
    username: 'Alice',
    email: 'alice@example.com',
    avatar_uri: null,
    contact_info: {},
  },
};

describe('authenticated API client', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
    vi.stubGlobal('sessionStorage', new MemoryStorage());
    vi.resetModules();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('adds the Bearer token and JSON accept header', async () => {
    const { useAuthStore } = await import('@/stores/auth-store');
    const { apiClient } = await import('./client');
    useAuthStore.getState().setSession(session);
    let captured: InternalAxiosRequestConfig | null = null;
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      captured = config;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };

    await apiClient.get('/hub/api/v1/organizations');

    expect(captured).not.toBeNull();
    const request = captured as unknown as InternalAxiosRequestConfig;
    expect(request.headers.Authorization).toBe('Bearer access-token');
    expect(request.headers.Accept).toBe('application/json');
  });
});
