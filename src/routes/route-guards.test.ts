import { describe, expect, it } from 'vitest';
import { decideInvitationRoute, decidePublicOnlyRoute, decideWorkspaceRoute } from './route-guards';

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

describe('decideInvitationRoute', () => {
  it('waits for the session before asking an invitee to sign in', () => {
    expect(decideInvitationRoute({
      ready: false,
      hasUser: false,
      previewStatus: 'pending',
      invalid: false,
      previewPending: false,
    })).toEqual({ type: 'checking' });
  });

  it('sends an anonymous invitee to sign in or register instead of joining', () => {
    expect(decideInvitationRoute({
      ready: true,
      hasUser: false,
      previewStatus: 'pending',
      invalid: false,
      previewPending: false,
    })).toEqual({ type: 'signIn' });
    expect(decideInvitationRoute({
      ready: true,
      hasUser: true,
      previewStatus: 'pending',
      invalid: false,
      previewPending: false,
    })).toEqual({ type: 'join' });
  });

  it('treats an unusable link as invalid instead of offering to join', () => {
    expect(decideInvitationRoute({
      ready: true,
      hasUser: true,
      previewStatus: null,
      invalid: true,
      previewPending: false,
    })).toEqual({ type: 'invalid' });
    expect(decideInvitationRoute({
      ready: true,
      hasUser: true,
      previewStatus: 'expired',
      invalid: false,
      previewPending: false,
    })).toEqual({ type: 'unusable', reason: 'expired' });
  });

  it('keeps showing the loading stage while the preview request is still in flight', () => {
    expect(decideInvitationRoute({
      ready: true,
      hasUser: false,
      previewStatus: null,
      invalid: false,
      previewPending: true,
    })).toEqual({ type: 'checking' });
  });
});
