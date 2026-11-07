import { create } from 'zustand';
import { apiEnvironment } from '@/lib/api/config';
import type { AuthResponse, HubUserIdentity } from '@/lib/api/types';
import { readCache } from '@/lib/read-cache';

const legacyStorageKey = 'wayline-user-prototype-session';
export const authStorageKey = `wayline-user-session:${apiEnvironment}`;
const accessTokenExpiryLeewayMs = 30_000;

interface StoredSession {
  accessToken?: string;
  accessTokenExpiresAt?: number;
  refreshToken: string;
  refreshTokenExpiresAt: number;
  user: HubUserIdentity;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: HubUserIdentity | null;
  setSession: (session: AuthResponse) => void;
  setAccessToken: (accessToken: string, expiresInSeconds: number) => void;
  setUser: (user: HubUserIdentity) => void;
  clear: () => void;
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(authStorageKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StoredSession>;
    if (!value.refreshToken || !value.refreshTokenExpiresAt || !value.user) return null;
    if (value.refreshTokenExpiresAt - Date.now() <= accessTokenExpiryLeewayMs) {
      localStorage.removeItem(authStorageKey);
      return null;
    }
    return value as StoredSession;
  } catch {
    return null;
  }
}

function persist(session: StoredSession): void {
  localStorage.setItem(authStorageKey, JSON.stringify(session));
}

const stored = readStoredSession();
const restoredAccessToken =
  stored?.accessToken &&
  stored.accessTokenExpiresAt &&
  stored.accessTokenExpiresAt - Date.now() > accessTokenExpiryLeewayMs
    ? stored.accessToken
    : null;

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: restoredAccessToken,
  refreshToken: stored?.refreshToken ?? null,
  user: stored?.user ?? null,
  setSession: (session) => {
    if (get().user && get().user?.id !== session.user.id) readCache.clear();
    persist({
      accessToken: session.access_token,
      accessTokenExpiresAt: Date.now() + session.expires_in * 1000,
      refreshToken: session.refresh_token,
      refreshTokenExpiresAt: Date.now() + session.refresh_expires_in * 1000,
      user: session.user,
    });
    set({
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      user: session.user,
    });
  },
  setAccessToken: (accessToken, expiresInSeconds) => set((state) => {
    if (state.refreshToken && state.user) {
      const previous = readStoredSession();
      persist({
        accessToken,
        accessTokenExpiresAt: Date.now() + expiresInSeconds * 1000,
        refreshToken: state.refreshToken,
        refreshTokenExpiresAt: previous?.refreshTokenExpiresAt ?? Date.now(),
        user: state.user,
      });
    }
    return { accessToken };
  }),
  setUser: (user) => {
    const previous = readStoredSession();
    if (previous) persist({ ...previous, user });
    set({ user });
  },
  clear: () => {
    readCache.clear();
    localStorage.removeItem(authStorageKey);
    sessionStorage.removeItem(legacyStorageKey);
    set({ accessToken: null, refreshToken: null, user: null });
  },
}));
