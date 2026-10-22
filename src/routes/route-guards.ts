export type RouteGuardDecision =
  | { type: 'allow' }
  | { type: 'loading' }
  | { type: 'redirect'; to: string };

interface PublicOnlyRouteState {
  ready: boolean;
  hasUser: boolean;
  organizationsLoaded: boolean;
  organizationCount: number;
  returnTo: string;
}

interface WorkspaceRouteState {
  organizationsLoaded: boolean;
  organizationCount: number;
  pathname: string;
}

export function decidePublicOnlyRoute({
  ready,
  hasUser,
  organizationsLoaded,
  organizationCount,
  returnTo,
}: PublicOnlyRouteState): RouteGuardDecision {
  if (!ready) return { type: 'loading' };
  if (!hasUser) return { type: 'allow' };
  if (!organizationsLoaded) return { type: 'loading' };
  return {
    type: 'redirect',
    to: returnTo === '/' && organizationCount === 0 ? '/onboarding' : returnTo,
  };
}

export function decideWorkspaceRoute({
  organizationsLoaded,
  organizationCount,
  pathname,
}: WorkspaceRouteState): RouteGuardDecision {
  if (!organizationsLoaded) return { type: 'loading' };
  if (organizationCount > 0 && pathname === '/onboarding') {
    return { type: 'redirect', to: '/' };
  }
  if (organizationCount === 0 && pathname !== '/onboarding') {
    return { type: 'redirect', to: '/onboarding' };
  }
  return { type: 'allow' };
}
