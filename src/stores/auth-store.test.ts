import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponse } from '@/lib/api/types';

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

describe('Hub User auth store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-22T10:00:00.000Z'));
    vi.stubGlobal('localStorage', new MemoryStorage());
    vi.stubGlobal('sessionStorage', new MemoryStorage());
    vi.resetModules();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('restores an unexpired access and refresh session', async () => {
    const firstLoad = await import('./auth-store');
    firstLoad.useAuthStore.getState().setSession(session);

    vi.resetModules();
    const reloaded = await import('./auth-store');

    expect(reloaded.useAuthStore.getState()).toMatchObject({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: session.user,
    });
  });

  it('drops an expired access token while keeping a usable refresh session', async () => {
    const firstLoad = await import('./auth-store');
    firstLoad.useAuthStore.getState().setSession(session);
    vi.advanceTimersByTime(901_000);

    vi.resetModules();
    const reloaded = await import('./auth-store');

    expect(reloaded.useAuthStore.getState()).toMatchObject({
      accessToken: null,
      refreshToken: 'refresh-token',
      user: session.user,
    });
  });

  it('clears the whole session after the refresh token expires', async () => {
    const firstLoad = await import('./auth-store');
    firstLoad.useAuthStore.getState().setSession(session);
    vi.advanceTimersByTime(604_801_000);

    vi.resetModules();
    const reloaded = await import('./auth-store');

    expect(reloaded.useAuthStore.getState()).toMatchObject({
      accessToken: null,
      refreshToken: null,
      user: null,
    });
  });

  it('persists refreshed access tokens and identity updates', async () => {
    const firstLoad = await import('./auth-store');
    firstLoad.useAuthStore.getState().setSession(session);
    firstLoad.useAuthStore.getState().setAccessToken('next-access-token', 1_200);
    firstLoad.useAuthStore.getState().setUser({ ...session.user, username: 'Alice Chen' });

    vi.resetModules();
    const reloaded = await import('./auth-store');

    expect(reloaded.useAuthStore.getState()).toMatchObject({
      accessToken: 'next-access-token',
      refreshToken: 'refresh-token',
      user: { username: 'Alice Chen' },
    });
  });
});
