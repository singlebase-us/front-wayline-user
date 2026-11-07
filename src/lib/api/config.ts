// The gateways disable workers.dev and are served through these custom domains.
const defaultDevelopmentBaseUrl = 'https://test.back.wayline.studio';
const defaultProductionBaseUrl = 'https://back.wayline.studio';
const defaultObjectBaseUrl = 'https://pdkgwytjwbiqsffuikxf.supabase.co/storage/v1/object/public/wayline';

export type ApiEnvironment = 'development' | 'production';

export function parseApiBaseUrl(value: string, variableName = 'VITE_API_BASE_URL'): string {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${variableName} must not be empty`);
  if (normalized.startsWith('/')) return normalized.replace(/\/$/u, '');
  try {
    const url = new URL(normalized);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('unsupported protocol');
  } catch {
    throw new Error(`${variableName} must be an absolute HTTP(S) URL or a same-origin path beginning with /`);
  }
  return normalized.replace(/\/$/u, '');
}

export function defaultApiBaseUrl(environment: ApiEnvironment): string {
  return environment === 'production' ? defaultProductionBaseUrl : defaultDevelopmentBaseUrl;
}

export const apiEnvironment: ApiEnvironment = import.meta.env.PROD ? 'production' : 'development';
export const apiBaseUrl = parseApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl(apiEnvironment),
);
export const objectBaseUrl = parseApiBaseUrl(
  import.meta.env.VITE_OSS_BASE_URL || defaultObjectBaseUrl,
  'VITE_OSS_BASE_URL',
);

export function apiUrl(path: string): string {
  return `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function objectContentUrl(uri: string | null | undefined): string | null {
  const value = uri?.trim();
  if (!value) return null;
  if (/^(?:https?:|blob:|data:)/iu.test(value)) return value;
  const path = value.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  return path ? `${objectBaseUrl}/${path}` : null;
}
