import { describe, expect, it } from 'vitest';
import { defaultApiBaseUrl, objectContentUrl, parseApiBaseUrl } from './config';

describe('API environment config', () => {
  it('uses a different Gateway URL for development and production builds', () => {
    expect(defaultApiBaseUrl('development')).toBe(
      'https://back-wayline-gateway-dev.wayline-cc4.workers.dev',
    );
    expect(defaultApiBaseUrl('production')).toBe(
      'https://back-wayline-gateway-prod.wayline-cc4.workers.dev',
    );
    expect(defaultApiBaseUrl('development')).not.toBe(defaultApiBaseUrl('production'));
  });

  it('normalizes valid absolute and same-origin base URLs', () => {
    expect(parseApiBaseUrl('https://api.example.com/')).toBe('https://api.example.com');
    expect(parseApiBaseUrl('/api-gateway/')).toBe('/api-gateway');
  });

  it('rejects empty and non-HTTP base URLs', () => {
    expect(() => parseApiBaseUrl('')).toThrow('must not be empty');
    expect(() => parseApiBaseUrl('ftp://api.example.com')).toThrow('must be an absolute HTTP(S) URL');
  });

  it('resolves object keys while preserving browser-safe URLs', () => {
    expect(objectContentUrl('avatar/profile image.jpg')).toBe(
      'https://pdkgwytjwbiqsffuikxf.supabase.co/storage/v1/object/public/wayline/avatar/profile%20image.jpg',
    );
    expect(objectContentUrl('https://example.com/avatar.jpg?token=temporary')).toBe(
      'https://example.com/avatar.jpg?token=temporary',
    );
    expect(objectContentUrl(null)).toBeNull();
  });
});
