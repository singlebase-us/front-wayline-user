import { describe, expect, it } from 'vitest';
import { forgotPasswordPath, returnToFromSearch, safeReturnTo, signInPath, signUpPath } from './auth-return';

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

  it('carries an invitation token through sign-in and sign-up', () => {
    const path = '/invite?token=0123456789abcdef0123456789abcdef';
    expect(safeReturnTo(path)).toBe(path);
    expect(returnToFromSearch(`?return_to=${encodeURIComponent(path)}`)).toBe(path);
    expect(signInPath(path)).toBe(`/sign-in?return_to=${encodeURIComponent(path)}`);
    expect(signUpPath(path)).toBe(`/sign-up?return_to=${encodeURIComponent(path)}`);
    expect(signUpPath('/')).toBe('/sign-up');
  });

  it('carries the return path into the password recovery flow', () => {
    const path = '/invite?token=0123456789abcdef0123456789abcdef';
    expect(forgotPasswordPath(path)).toBe(`/forgot-password?return_to=${encodeURIComponent(path)}`);
    expect(forgotPasswordPath('/')).toBe('/forgot-password');
    expect(forgotPasswordPath('https://example.com')).toBe('/forgot-password');
  });
});
