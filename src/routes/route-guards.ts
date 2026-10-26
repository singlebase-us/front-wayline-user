import type { InvitationStatus } from '@/domain/workbench';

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

export type InvitationStage =
  | { type: 'checking' }
  | { type: 'invalid' }
  | { type: 'signIn' }
  | { type: 'join' }
  | { type: 'unusable'; reason: Exclude<InvitationStatus, 'pending'> };

interface InvitationRouteState {
  ready: boolean;
  hasUser: boolean;
  /** 预览失败或 token 非法时为 null，由 invalid 区分“还没查”和“查不到”。 */
  previewStatus: InvitationStatus | null;
  invalid: boolean;
  /** 预览请求仍在进行：此刻既不能说邀请有效，也不能说它无效。 */
  previewPending: boolean;
}

/** 邀请落地页是公开路由：它不把人踢走，只决定此刻该呈现哪一步。 */
export function decideInvitationRoute({
  ready,
  hasUser,
  previewStatus,
  invalid,
  previewPending,
}: InvitationRouteState): InvitationStage {
  if (!ready || previewPending) return { type: 'checking' };
  if (invalid || previewStatus === null) return { type: 'invalid' };
  if (previewStatus !== 'pending') return { type: 'unusable', reason: previewStatus };
  return hasUser ? { type: 'join' } : { type: 'signIn' };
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
