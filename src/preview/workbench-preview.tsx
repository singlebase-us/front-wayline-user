/** Explicit local UI preview. Dynamically imported only by the development entry point. */
import { useMemo, useState, type ReactNode } from 'react';
import { WorkbenchContext, type WorkbenchContextValue } from '@/context/workbench-context';
import { applyTaskGroupOrder, readTaskGroupOrder, reorderTaskGroups, saveTaskGroupOrder } from '@/context/workbench-helpers';
import { isLoadedVersion } from '@/domain/workbench';
import { ApiError } from '@/lib/api/errors';
import { apiClient } from '@/lib/api/client';
import { mockOrganizations, mockGroups, mockRequests, mockDevelopers, mockGraphs, mockExecutions, mockComments, mockVersions, mockChanges, mockReviewDiff } from '@/mock/workbench-data';
import { previewAdapter } from './preview-adapter';

if (!import.meta.env.DEV) throw new Error('UI preview is development-only');
// Direct service calls (e.g. service-time panels) must also remain offline.
apiClient.defaults.adapter = previewAdapter;

const sessionKey = 'wayline-ui-preview-session';
const previewUser = { id: 'user-alice', username: 'alice', displayName: 'Alice Chen', email: 'alice@example.com', avatarUri: null, contactInfo: {} };
const done = async () => undefined;
const readOnly = async (): Promise<never> => { throw new ApiError('UI preview', 403, 'UI_PREVIEW'); };
const lease = async (requestId: string) => ({
  delivery_request_id: requestId, editor_type: 'user' as const, editor_id: previewUser.id,
  lease_token: 'local-ui-preview', acquired_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  expires_at: new Date(Date.now() + 60_000).toISOString(),
});

export default function WorkbenchPreview({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(() => sessionStorage.getItem(sessionKey) === 'true');
  const [organizationId, setOrganizationId] = useState(mockOrganizations[0].id);
  const [groups, setGroups] = useState(() => mockOrganizations.reduce((items, org) => applyTaskGroupOrder(items, org.id, readTaskGroupOrder(org.id)), mockGroups));
  const value = useMemo<WorkbenchContextValue>(() => ({
    ready: true, organizationsLoaded: true, user: signedIn ? previewUser : null,
    organizations: signedIn ? mockOrganizations : [],
    currentOrganization: mockOrganizations.find((item) => item.id === organizationId) ?? null,
    groups, requests: mockRequests, developers: mockDevelopers,
    graphs: mockGraphs, executions: mockExecutions, comments: mockComments,
    versions: mockVersions, changes: mockChanges, reviewDiff: mockReviewDiff,
    membersLoaded: true, invitationsLoaded: true, invitations: [],
    members: [{ membershipId: 'preview-member', hubUserId: 'user-alice', username: 'Alice Chen', role: 'owner', joinedAt: '2026-10-14T02:30:00Z' }],
    async signIn() { sessionStorage.setItem(sessionKey, 'true'); setSignedIn(true); },
    async signOut() { sessionStorage.removeItem(sessionKey); setSignedIn(false); },
    signInWithGoogle: readOnly, signInWithGitHub: readOnly, signUp: readOnly,
    selectOrganization: setOrganizationId,
    createOrganization: readOnly, renameOrganization: readOnly, loadOrganizationAccess: done,
    inviteMember: readOnly, resendInvitation: readOnly, revokeInvitation: readOnly,
    previewInvitation: readOnly, acceptInvitation: readOnly,
    createRequest: readOnly, updateRequestContent: readOnly, moveRequest: readOnly,
    createGroup: readOnly, renameGroup: readOnly, deleteGroup: readOnly,
    reorderGroups(sourceId, targetId, position) {
      setGroups((items) => { const next = reorderTaskGroups(items, organizationId, sourceId, targetId, position); saveTaskGroupOrder(next, organizationId); return next; });
    },
    loadRequestDetails: done, loadNodeComments: done, loadRequestComments: done, addNodeComment: readOnly, loadReview: done,
    async loadVersion(requestId, versionId) {
      const version = mockVersions.find((item) => item.requestId === requestId && item.id === versionId);
      return version && isLoadedVersion(version) ? version : null;
    },
    acquireGraphLease: lease, renewGraphLease: lease, releaseGraphLease: done,
    saveGraphVersion: readOnly, submitGraphVersion: readOnly, restoreGraphVersion: readOnly,
    confirmChange: readOnly, requestChanges: readOnly, withdrawChange: readOnly, updateProfile: readOnly,
  }), [signedIn, organizationId, groups]);
  return <WorkbenchContext.Provider value={value}>{children}</WorkbenchContext.Provider>;
}
