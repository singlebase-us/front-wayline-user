import { describe, expect, it } from 'vitest';
import { decidePublicOnlyRoute, decideWorkspaceRoute } from './route-guards';

describe('route guards', () => {
  it('does not treat organizations that are still loading as an empty account', () => {
    expect(decidePublicOnlyRoute({
      ready: true,
      hasUser: true,
      organizationsLoaded: false,
      organizationCount: 0,
      returnTo: '/',
    })).toEqual({ type: 'loading' });

    expect(decideWorkspaceRoute({
      organizationsLoaded: false,
      organizationCount: 0,
      pathname: '/',
    })).toEqual({ type: 'loading' });
  });

  it('keeps onboarding for a loaded account without organizations', () => {
    expect(decidePublicOnlyRoute({
      ready: true,
      hasUser: true,
      organizationsLoaded: true,
      organizationCount: 0,
      returnTo: '/',
    })).toEqual({ type: 'redirect', to: '/onboarding' });
  });

  it('redirects an account with organizations away from onboarding', () => {
    expect(decideWorkspaceRoute({
      organizationsLoaded: true,
      organizationCount: 1,
      pathname: '/onboarding',
    })).toEqual({ type: 'redirect', to: '/' });
  });
});
