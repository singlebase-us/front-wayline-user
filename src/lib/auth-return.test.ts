import { describe, expect, it } from 'vitest';
import { returnToFromSearch, safeReturnTo, signInPath } from './auth-return';

describe('authentication return paths', () => {
  it('keeps local paths including a device authorization code', () => {
    const path = '/cli/activate?user_code=WDJN-KQHP';
    expect(safeReturnTo(path)).toBe(path);
    expect(returnToFromSearch(`?return_to=${encodeURIComponent(path)}`)).toBe(path);
    expect(signInPath(path)).toBe(`/sign-in?return_to=${encodeURIComponent(path)}`);
  });

  it('rejects absolute and protocol-relative redirects', () => {
    expect(safeReturnTo('https://example.com')).toBe('/');
    expect(safeReturnTo('//example.com')).toBe('/');
    expect(safeReturnTo('/\\example.com')).toBe('/');
    expect(signInPath('https://example.com')).toBe('/sign-in');
  });
});
