import axios, { type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/auth-store';
import { apiBaseUrl } from './config';
import { normalizeApiError } from './errors';
import type { ApiResponse, RefreshTokenResponse } from './types';
import { signInPath } from '@/lib/auth-return';

interface RetriableRequest extends InternalAxiosRequestConfig {
  _waylineRetried?: boolean;
}

const unauthenticatedPaths = [
  '/user/api/v1/user/login',
  '/user/api/v1/user/register',
  '/user/api/v1/user/oauth/google',
  '/user/api/v1/user/oauth/github',
  '/user/api/v1/user/token/refresh',
  '/user/api/v1/user/password/forgot',
  // 重置链接失效也是 401，必须直接展示文案，不能触发刷新并跳去登录页。
  '/user/api/v1/user/password/reset',
];

const bareClient = axios.create({ baseURL: apiBaseUrl, timeout: 30_000 });
export const apiClient = axios.create({ baseURL: apiBaseUrl, timeout: 30_000 });

let refreshPromise: Promise<string> | null = null;

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers.Accept = 'application/json';
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(normalizeApiError(error));
    const request = error.config as RetriableRequest | undefined;
    const path = request?.url ?? '';
    const canRefresh =
      error.response?.status === 401 &&
      request &&
      !request._waylineRetried &&
      !unauthenticatedPaths.some((publicPath) => path.includes(publicPath));

    if (!canRefresh) return Promise.reject(normalizeApiError(error));

    request._waylineRetried = true;
    try {
      const token = await refreshAccessToken();
      request.headers.Authorization = `Bearer ${token}`;
      return await apiClient.request(request);
    } catch (refreshError) {
      useAuthStore.getState().clear();
      if (window.location.pathname !== '/sign-in') {
        window.location.assign(signInPath(`${window.location.pathname}${window.location.search}`));
      }
      return Promise.reject(normalizeApiError(refreshError));
    }
  },
);

export function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) return Promise.reject(new Error('Authentication has expired'));

  refreshPromise = bareClient
    .post<ApiResponse<RefreshTokenResponse>>('/user/api/v1/user/token/refresh', {
      refresh_token: refreshToken,
    })
    .then(({ data }) => {
      useAuthStore.getState().setAccessToken(data.data.access_token, data.data.expires_in);
      return data.data.access_token;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

export async function ensureAuthenticated(): Promise<void> {
  const state = useAuthStore.getState();
  if (state.accessToken) return;
  if (!state.refreshToken) throw new Error('Not authenticated');
  await refreshAccessToken();
}
