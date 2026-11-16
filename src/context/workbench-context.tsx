import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  CreateRequestInput,
  DeliveryChange,
  DeliveryRequest,
  DeliveryVersion,
  LoadedDeliveryVersion,
  DeveloperProfile,
  HubUser,
  InvitationPreview,
  OpenChangeSummary,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  ReviewDiff,
  TaskComment,
  TaskExecution,
  TaskGraph,
  TaskGraphVersionPayload,
  TaskGroup,
} from '@/domain/workbench';
import { isLoadedVersion } from '@/domain/workbench';
import {
  authApi,
  deliveryRequestsApi,
  deliveryWorkflowApi,
  developersApi,
  invitationsApi,
  organizationInvitationsApi,
  organizationMembersApi,
  organizationsApi,
  profileApi,
  taskCommentsApi,
  taskExecutionsApi,
  taskGraphsApi,
  taskGroupsApi,
} from '@/lib/api/services';
import type { DeliveryRequestEditLease, PageQuery } from '@/lib/api/types';
import {
  mapDeliveryChange,
  mapDeliveryRequest,
  mapDeliveryRequestListItem,
  mapDeliveryVersion,
  mapDeveloperProfile,
  mapHubUser,
  mapInvitationPreview,
  mapOrganization,
  mapOrganizationInvitation,
  mapOrganizationMember,
  mapReviewDiff,
  mapTaskExecutions,
  mapTaskGraph,
  mapTaskGroup,
  mapTaskComments,
} from '@/lib/api/mappers';
import { ensureAuthenticated } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';
import { useCachedState } from '@/hooks/use-cached-read';
import { apiEnvironment } from '@/lib/api/config';
import { applyTaskGroupOrder, buildInviteUrl, mergeNodeComments, readTaskGroupOrder, saveTaskGroupOrder, moveRequestToGroup, nodeCommentCacheKey, reorderTaskGroups, rollbackRequestGroupMove, runKeyedSingleFlight, runSingleFlight, shouldResetRequestDetails } from './workbench-helpers';
import { streamTaskGraphRuntime } from './request-detail-loader';

interface SignUpInput {
  username: string;
  email: string;
  password: string;
  inviteCode?: string;
}

/** 邀请链接只在创建/重发的这一次调用里存在于内存，不写入任何 state 或存储。 */
export interface InvitationGrant {
  invitation: OrganizationInvitation;
  inviteUrl: string;
}

export interface WorkbenchContextValue {
  ready: boolean;
  organizationsLoaded: boolean;
  user: HubUser | null;
  organizations: Organization[];
  currentOrganization: Organization | null;
  groups: TaskGroup[];
  members: OrganizationMember[];
  invitations: OrganizationInvitation[];
  membersLoaded: boolean;
  invitationsLoaded: boolean;
  requests: DeliveryRequest[];
  developers: DeveloperProfile[];
  graphs: TaskGraph[];
  executionsByRequest: Record<string, TaskExecution[]>;
  loadedDetails: Record<string, boolean>;
  loadedCommentThreads: Record<string, boolean>;
  comments: TaskComment[];
  versions: DeliveryVersion[];
  changes: DeliveryChange[];
  reviewDiffs: Record<string, ReviewDiff>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (credential: string) => Promise<void>;
  signInWithGitHub: (code: string, codeVerifier: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
  selectOrganization: (id: string) => void;
  createOrganization: (name: string) => Promise<void>;
  renameOrganization: (name: string) => Promise<void>;
  loadOrganizationAccess: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  inviteMember: (email: string) => Promise<InvitationGrant>;
  resendInvitation: (id: string) => Promise<InvitationGrant>;
  revokeInvitation: (id: string) => Promise<void>;
  previewInvitation: (token: string) => Promise<InvitationPreview>;
  acceptInvitation: (token: string) => Promise<{ organizationId: string; organizationName: string }>;
  createRequest: (input: CreateRequestInput) => Promise<DeliveryRequest>;
  updateRequestContent: (requestId: string, title: string, description: string, expectedLockVersion: number) => Promise<DeliveryRequest>;
  moveRequest: (requestId: string, groupId: string) => Promise<void>;
  createGroup: (name: string) => Promise<void>;
  renameGroup: (id: string, name: string) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  reorderGroups: (sourceId: string, targetId: string, position: 'before' | 'after') => void;
  loadRequestDetails: (requestId: string) => Promise<void>;
  loadNodeComments: (requestId: string, nodeRef: string) => Promise<void>;
  /** Loads every listed task's thread in one request (communication tab). */
  loadRequestComments: (requestId: string, nodeRefs: string[]) => Promise<void>;
  /** Posts a customer reply to one task's thread, then reloads that thread. */
  addNodeComment: (requestId: string, nodeRef: string, content: string) => Promise<void>;
  loadVersion: (requestId: string, versionId: string) => Promise<LoadedDeliveryVersion | null>;
  loadReview: (requestId: string, changeId: string) => Promise<void>;
  acquireGraphLease: (requestId: string) => Promise<DeliveryRequestEditLease>;
  renewGraphLease: (requestId: string, leaseToken: string) => Promise<DeliveryRequestEditLease>;
  releaseGraphLease: (requestId: string, leaseToken: string) => Promise<void>;
  saveGraphVersion: (requestId: string, expectedCurrentVersionId: string, leaseToken: string, payload: TaskGraphVersionPayload, name: string, description: string) => Promise<LoadedDeliveryVersion>;
  submitGraphVersion: (requestId: string, versionId: string) => Promise<DeliveryChange>;
  restoreGraphVersion: (requestId: string, versionId: string, leaseToken?: string) => Promise<LoadedDeliveryVersion>;
  confirmChange: (id: string) => Promise<void>;
  requestChanges: (id: string, feedback: string) => Promise<void>;
  withdrawChange: (id: string) => Promise<void>;
  updateProfile: (displayName: string, contactInfo: Record<string, string>, avatarFile?: File | null) => Promise<void>;
}

export const WorkbenchContext = createContext<WorkbenchContextValue | null>(null);
const organizationStorageKey = 'wayline-user-current-organization';

async function collectPages<T>(fetchPage: (query: PageQuery) => Promise<{ items: T[]; next_cursor: string | null }>): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await fetchPage({ limit: 100, ...(cursor ? { cursor } : {}) });
    items.push(...page.items);
    cursor = page.next_cursor ?? undefined;
  } while (cursor);
  return items;
}

/** 列表摘要缺少任务图负载，读到完整版本后就地替换，未出现过的版本追加到末尾。 */
function replaceOrAppendVersion(items: DeliveryVersion[], version: LoadedDeliveryVersion): DeliveryVersion[] {
  return items.some((item) => item.id === version.id)
    ? items.map((item) => item.id === version.id ? version : item)
    : [...items, version];
}

function upsertById<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some((current) => current.id === item.id)
    ? items.map((current) => current.id === item.id ? item : current)
    : [item, ...items];
}

function openChangeSummary(change: DeliveryChange): OpenChangeSummary | null {
  if (change.status !== 'waiting_review' && change.status !== 'changes_requested') return null;
  return {
    id: change.id,
    status: change.status,
    userConfirmed: change.userConfirmed,
    adminConfirmed: change.adminConfirmed,
    updatedAt: change.updatedAt,
  };
}

function mergeRequestSnapshot(items: DeliveryRequest[], snapshot: DeliveryRequest): DeliveryRequest[] {
  const existing = items.find((item) => item.id === snapshot.id);
  return upsertById(items, {
    ...snapshot,
    openChange: snapshot.openChange ?? existing?.openChange ?? null,
  });
}

function updateRequestOpenChange(items: DeliveryRequest[], change: DeliveryChange): DeliveryRequest[] {
  return items.map((item) => item.id === change.requestId
    ? { ...item, openChange: openChangeSummary(change) }
    : item);
}

export function WorkbenchProvider({ children }: { children: ReactNode }) {
  const initialIdentity = useAuthStore.getState().user;
  const [ready, setReady] = useState(false);
  const [organizationsLoaded, setOrganizationsLoaded] = useState(false);
  const [user, setUser] = useState<HubUser | null>(() => initialIdentity ? mapHubUser(initialIdentity) : null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrganizationId, setCurrentOrganizationId] = useState('');
  const scope = JSON.stringify([apiEnvironment, user?.id, currentOrganizationId]);
  const [groups, setGroups] = useCachedState<TaskGroup[]>(`${scope}:groups`, []);
  const [members, setMembers] = useCachedState<OrganizationMember[]>(`${scope}:members`, []);
  const [invitations, setInvitations] = useCachedState<OrganizationInvitation[]>(`${scope}:invitations`, []);
  const [membersLoaded, setMembersLoaded] = useCachedState(`${scope}:membersLoaded`, false);
  const [invitationsLoaded, setInvitationsLoaded] = useCachedState(`${scope}:invitationsLoaded`, false);
  const [requests, setRequests] = useCachedState<DeliveryRequest[]>(`${scope}:requests`, []);
  const [developers, setDevelopers] = useCachedState<DeveloperProfile[]>(`${scope}:developers`, []);
  const [graphs, setGraphs] = useCachedState<TaskGraph[]>(`${scope}:graphs`, []);
  const [executionsByRequest, setExecutionsByRequest] = useCachedState<Record<string, TaskExecution[]>>(`${scope}:executions`, {});
  const [loadedDetails, setLoadedDetails] = useCachedState<Record<string, boolean>>(`${scope}:detailsLoaded`, {});
  const [loadedCommentThreads, setLoadedCommentThreads] = useCachedState<Record<string, boolean>>(`${scope}:commentsLoaded`, {});
  const [comments, setComments] = useCachedState<TaskComment[]>(`${scope}:comments`, []);
  const [versions, setVersions] = useCachedState<DeliveryVersion[]>(`${scope}:versions`, []);
  const [changes, setChanges] = useCachedState<DeliveryChange[]>(`${scope}:changes`, []);
  const [reviewDiffs, setReviewDiffs] = useCachedState<Record<string, ReviewDiff>>(`${scope}:reviews`, {});
  const resourceOrganizationId = useRef<string | null>(null);
  const resourceScope = useRef('');
  const requestDetailRequests = useRef(new Map<string, Promise<void>>());
  const organizationResourceRequests = useRef(new Map<string, Promise<void>>());
  const nodeCommentRequests = useRef(new Map<string, Promise<void>>());
  const developerIndex = useRef(new Map<string, DeveloperProfile>());
  const versionRequests = useRef(new Map<string, Promise<LoadedDeliveryVersion>>());
  const versionCache = useRef(new Map<string, LoadedDeliveryVersion>());
  const detailsGeneration = useRef(0);
  const createOrganizationRequest = useRef<Promise<void> | null>(null);
  const createDeliveryRequest = useRef<Promise<DeliveryRequest> | null>(null);
  const updateRequestContentRequests = useRef(new Map<string, Promise<DeliveryRequest>>());
  const createTaskGroupRequest = useRef<Promise<void> | null>(null);
  const accessOrganizationId = useRef<string | null>(null);
  const organizationAccessRequests = useRef(new Map<string, Promise<void>>());
  const invitationCreateRequests = useRef(new Map<string, Promise<InvitationGrant>>());
  const invitationResendRequests = useRef(new Map<string, Promise<InvitationGrant>>());
  const invitationRevokeRequests = useRef(new Map<string, Promise<void>>());

  const currentOrganization = organizations.find((item) => item.id === currentOrganizationId) ?? null;

  const resetRequestDetails = useCallback(() => {
    detailsGeneration.current += 1;
    developerIndex.current.clear();
    versionCache.current.clear();
    versionRequests.current.clear();
    nodeCommentRequests.current.clear();
    requestDetailRequests.current.clear();
  }, []);

  const registerDevelopers = useCallback((incoming: DeveloperProfile[]) => {
    if (!incoming.length) return;
    incoming.forEach((item) => { developerIndex.current.set(item.id, item); });
    setDevelopers((items) => incoming.reduce((next, developer) => upsertById(next, developer), items));
  }, [setDevelopers]);

  const resetOrganizationAccess = useCallback(() => {
    accessOrganizationId.current = null;
    organizationAccessRequests.current.clear();
  }, []);

  const loadOrganizations = useCallback(async () => {
    resetOrganizationAccess();
    const result = (await collectPages((query) => organizationsApi.list(query))).map(mapOrganization);
    setOrganizations(result);
    const storedId = localStorage.getItem(organizationStorageKey);
    const nextId = result.some((item) => item.id === storedId) ? storedId ?? '' : result[0]?.id ?? '';
    setCurrentOrganizationId(nextId);
    if (nextId) localStorage.setItem(organizationStorageKey, nextId);
    return result;
  }, [resetOrganizationAccess]);

  const loadOrganizationResources = useCallback(async (organizationId: string) => {
    if (resourceScope.current !== scope || shouldResetRequestDetails(resourceOrganizationId.current, organizationId)) {
      resourceScope.current = scope;
      resourceOrganizationId.current = organizationId;
      resetRequestDetails();
    }
    await runKeyedSingleFlight(organizationResourceRequests.current, scope, async () => {
      const [groupResult, requestResult] = await Promise.all([
        taskGroupsApi.list(organizationId),
        collectPages((query) => deliveryRequestsApi.list(organizationId, query)),
      ]);
      if (resourceOrganizationId.current !== organizationId) return;
      setGroups(applyTaskGroupOrder(groupResult.map(mapTaskGroup), organizationId, readTaskGroupOrder(organizationId)));
      setRequests(requestResult.map(mapDeliveryRequestListItem));
    });
  }, [resetRequestDetails, scope, setGroups, setRequests]);

  /** 成员与邀请只在组织设置页需要，因此不进 loadOrganizationResources，避免每次切组织多打两次请求。 */
  const loadOrganizationAccess = useCallback(async () => {
    const organizationId = currentOrganizationId;
    if (!organizationId) return;
    await runKeyedSingleFlight(organizationAccessRequests.current, organizationId, async () => {
      accessOrganizationId.current = organizationId;
      const [memberPage, invitationPage] = await Promise.all([
        collectPages((query) => organizationMembersApi.list(organizationId, query)),
        collectPages((query) => organizationInvitationsApi.list(organizationId, query)),
      ]);
      if (accessOrganizationId.current !== organizationId) return;
      setMembers(memberPage.map(mapOrganizationMember));
      setInvitations(invitationPage.map(mapOrganizationInvitation));
      setMembersLoaded(true);
      setInvitationsLoaded(true);
    });
  }, [currentOrganizationId, setMembers, setInvitations, setMembersLoaded, setInvitationsLoaded]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const auth = useAuthStore.getState();
      if (!auth.accessToken && !auth.refreshToken) {
        if (active) {
          setOrganizationsLoaded(true);
          setReady(true);
        }
        return;
      }
      try {
        await ensureAuthenticated();
        // 身份和组织列表互不依赖，并发取回，首屏少一个完整往返。
        const [identity] = await Promise.all([profileApi.me(), loadOrganizations()]);
        if (!active) return;
        useAuthStore.getState().setUser(identity);
        setUser(mapHubUser(identity));
      } catch {
        useAuthStore.getState().clear();
        if (active) setUser(null);
      } finally {
        if (active) {
          setOrganizationsLoaded(true);
          setReady(true);
        }
      }
    };
    void bootstrap();
    return () => { active = false; };
  }, [loadOrganizations]);

  useEffect(() => {
    if (!ready || !user || !currentOrganizationId) return;
    void loadOrganizationResources(currentOrganizationId);
  }, [currentOrganizationId, loadOrganizationResources, ready, user]);

  const loadRequestDetails = useCallback((requestId: string): Promise<void> => {
    return runKeyedSingleFlight(requestDetailRequests.current, requestId, async () => {
      const runtime = streamTaskGraphRuntime({
        graph: taskGraphsApi.get(requestId).then(mapTaskGraph),
        executions: taskExecutionsApi.get(requestId).then(mapTaskExecutions),
        onGraph: (mapped) => {
          setGraphs((items) => items.some((item) => item.requestId === mapped.requestId)
            ? items.map((item) => item.requestId === mapped.requestId ? mapped : item)
            : [mapped, ...items]);
        },
        onExecutions: (mapped) => {
          setExecutionsByRequest((items) => ({ ...items, [requestId]: mapped }));
        },
        loadSupplementary: async (mappedExecutions) => {
          const unknownIds = [...new Set(mappedExecutions.flatMap((item) => item.assigneeIds))]
            .filter((id) => !developerIndex.current.has(id));
          if (!unknownIds.length) return;
          registerDevelopers((await developersApi.batchGet(unknownIds)).map(mapDeveloperProfile));
        },
      });
      void runtime.supplementary.catch(() => undefined);
      const [, workspace, versionPage, changePage] = await Promise.all([
        runtime.core,
        deliveryWorkflowApi.workspace(requestId),
        collectPages((query) => deliveryWorkflowApi.listVersions(requestId, query)),
        collectPages((query) => deliveryWorkflowApi.listChanges(requestId, query)),
      ]);

      // 版本列表只是摘要；工作区返回的当前/发布版本与已缓存版本带完整任务图，按列表顺序替换进去。
      const loadedVersions = new Map([workspace.current, workspace.published].map((item) => [item.id, mapDeliveryVersion(item)]));
      const mappedVersions = [...versionPage, workspace.current, workspace.published]
        .filter((item, index, all) => all.findIndex((candidate) => candidate.id === item.id) === index)
        .map((item) => loadedVersions.get(item.id) ?? versionCache.current.get(item.id) ?? mapDeliveryVersion(item));
      const mappedChanges = changePage.map(mapDeliveryChange);
      const workspaceChange = workspace.change ? mapDeliveryChange(workspace.change) : null;
      // 在 updater 之外完成映射：updater 在渲染阶段执行，响应异常会让整个 Provider 崩溃。
      const workspaceRequest: DeliveryRequest = {
        ...mapDeliveryRequest(workspace.request),
        openChange: workspaceChange ? openChangeSummary(workspaceChange) : null,
      };
      setRequests((items) => upsertById(items, workspaceRequest));
      setVersions((items) => [
        ...items.filter((item) => item.requestId !== requestId),
        ...mappedVersions,
      ]);
      setChanges((items) => [
        ...items.filter((item) => item.requestId !== requestId),
        ...mappedChanges,
      ]);
      setLoadedDetails((items) => ({ ...items, [requestId]: true }));
    });
  }, [registerDevelopers, setGraphs, setExecutionsByRequest, setRequests, setVersions, setChanges, setLoadedDetails]);

  /** 沟通记录只在选中的任务节点上展示，因此按节点取一次并缓存，不再随任务图全量扇出。 */
  const loadNodeComments = useCallback((requestId: string, nodeRef: string): Promise<void> => {
    const cacheKey = nodeCommentCacheKey(requestId, nodeRef);
    return runKeyedSingleFlight(nodeCommentRequests.current, cacheKey, async () => {
      const generation = detailsGeneration.current;
      const batch = await taskCommentsApi.listByNodes(requestId, [nodeRef]);
      if (detailsGeneration.current !== generation) return;
      setLoadedCommentThreads((items) => ({ ...items, [cacheKey]: true }));
      setComments((items) => mergeNodeComments(
        items,
        requestId,
        nodeRef,
        mapTaskComments(batch.items.flatMap((group) => group.comments), requestId),
      ));
    });
  }, [setComments, setLoadedCommentThreads]);

  const loadRequestComments = useCallback(async (requestId: string, nodeRefs: string[]): Promise<void> => {
    const missing = nodeRefs;
    if (!missing.length) return;
    const generation = detailsGeneration.current;
    const batch = await taskCommentsApi.listByNodes(requestId, missing);
    if (detailsGeneration.current !== generation) return;
    setComments((items) => missing.reduce((next, ref) => {
      const group = batch.items.find((item) => item.node_ref === ref);
      return mergeNodeComments(next, requestId, ref, mapTaskComments(group?.comments ?? [], requestId));
    }, items));
    setLoadedCommentThreads((items) => ({ ...items, ...Object.fromEntries(missing.map((ref) => [nodeCommentCacheKey(requestId, ref), true])) }));
  }, [setComments, setLoadedCommentThreads]);

  const addNodeComment = useCallback(async (requestId: string, nodeRef: string, content: string): Promise<void> => {
    await taskCommentsApi.create(requestId, nodeRef, content);
    // The create response shape is not relied on: reload the thread so author and order come from the server.
    await loadNodeComments(requestId, nodeRef);
  }, [loadNodeComments]);

  const loadVersion = useCallback(async (requestId: string, versionId: string): Promise<LoadedDeliveryVersion | null> => {
    const listed = versions.find((item) => item.id === versionId);
    if (listed && isLoadedVersion(listed)) return listed;
    const cached = versionCache.current.get(versionId);
    if (cached) {
      setVersions((items) => replaceOrAppendVersion(items, cached));
      return cached;
    }
    return runKeyedSingleFlight(versionRequests.current, versionId, async () => {
      const mapped = mapDeliveryVersion(await deliveryWorkflowApi.getVersion(requestId, versionId));
      versionCache.current.set(versionId, mapped);
      setVersions((items) => replaceOrAppendVersion(items, mapped));
      return mapped;
    });
  }, [versions, setVersions]);

  const signInWithGitHub = useCallback(async (code: string, codeVerifier: string) => {
    const session = await authApi.loginWithGitHub({ code, code_verifier: codeVerifier });
    setOrganizationsLoaded(false);
    useAuthStore.getState().setSession(session);
    try {
      await loadOrganizations();
      setUser(mapHubUser(session.user));
    } finally {
      setOrganizationsLoaded(true);
    }
  }, [loadOrganizations]);

  const signInWithGoogle = useCallback(async (credential: string) => {
    const session = await authApi.loginWithGoogle(credential);
    setOrganizationsLoaded(false);
    useAuthStore.getState().setSession(session);
    try {
      await loadOrganizations();
      setUser(mapHubUser(session.user));
    } finally {
      setOrganizationsLoaded(true);
    }
  }, [loadOrganizations]);

  const loadReview = useCallback(async (requestId: string, changeId: string) => {
    const detail = await deliveryWorkflowApi.getChange(requestId, changeId);
    const mapped = mapDeliveryChange(detail.change);
    const diff = mapReviewDiff(detail.diff);
    setChanges((items) => upsertById(items, mapped));
    setReviewDiffs((items) => ({ ...items, [JSON.stringify([requestId, changeId])]: diff }));
  }, [setChanges, setReviewDiffs]);

  const releaseGraphLease = useCallback(async (requestId: string, leaseToken: string) => {
    await deliveryWorkflowApi.releaseLease(requestId, leaseToken);
  }, []);

  const inviteMember = useCallback(async (email: string): Promise<InvitationGrant> => {
    if (!currentOrganization) throw new Error('organizationRequired');
    const organizationId = currentOrganization.id;
    return runKeyedSingleFlight(invitationCreateRequests.current, `${organizationId}:${email.trim()}`, async () => {
      const created = await organizationInvitationsApi.create(organizationId, email.trim());
      const invitation = mapOrganizationInvitation(created);
      setInvitations((items) => upsertById(items, invitation));
      return { invitation, inviteUrl: buildInviteUrl(window.location.origin, created.invite_token) };
    });
  }, [currentOrganization, setInvitations]);

  const resendInvitation = useCallback(async (id: string): Promise<InvitationGrant> => {
    if (!currentOrganization) throw new Error('organizationRequired');
    return runKeyedSingleFlight(invitationResendRequests.current, id, async () => {
      const created = await organizationInvitationsApi.resend(currentOrganization.id, id);
      const invitation = mapOrganizationInvitation(created);
      setInvitations((items) => upsertById(items, invitation));
      return { invitation, inviteUrl: buildInviteUrl(window.location.origin, created.invite_token) };
    });
  }, [currentOrganization, setInvitations]);

  const revokeInvitation = useCallback(async (id: string): Promise<void> => {
    if (!currentOrganization) return;
    await runKeyedSingleFlight(invitationRevokeRequests.current, id, async () => {
      const revoked = await organizationInvitationsApi.revoke(currentOrganization.id, id);
      setInvitations((items) => items.map((item) => (
        item.id === revoked.id ? { ...item, status: revoked.status } : item
      )));
    });
  }, [currentOrganization, setInvitations]);

  const previewInvitation = useCallback(async (token: string): Promise<InvitationPreview> => {
    return mapInvitationPreview(await invitationsApi.preview(token));
  }, []);

  const acceptInvitation = useCallback(async (token: string) => {
    const accepted = await invitationsApi.accept(token);
    // 新成员必须先出现在 organizations 里，否则 WorkspaceRoute 会把他踢回 /onboarding。
    // 邀请只多出一个组织，按 ID 取回即可，不必重铺整个分页。
    const organization = mapOrganization(await organizationsApi.get(accepted.organization_id));
    setOrganizations((items) => upsertById(items, organization));
    resetOrganizationAccess();
    setCurrentOrganizationId(accepted.organization_id);
    localStorage.setItem(organizationStorageKey, accepted.organization_id);
    return {
      organizationId: accepted.organization_id,
      organizationName: accepted.organization_name,
    };
  }, [resetOrganizationAccess]);

  const refreshWorkspace = useCallback(() => currentOrganizationId
    ? loadOrganizationResources(currentOrganizationId) : Promise.resolve(), [currentOrganizationId, loadOrganizationResources]);

  const value = useMemo<WorkbenchContextValue>(() => ({
    ready,
    organizationsLoaded,
    user,
    organizations,
    currentOrganization,
    groups,
    members,
    invitations,
    membersLoaded,
    invitationsLoaded,
    requests,
    developers,
    graphs,
    executionsByRequest,
    loadedDetails,
    loadedCommentThreads,
    comments,
    versions,
    changes,
    reviewDiffs,
    async signIn(email, password) {
      const session = await authApi.login({ email, password });
      setOrganizationsLoaded(false);
      useAuthStore.getState().setSession(session);
      try {
        await loadOrganizations();
        setUser(mapHubUser(session.user));
      } finally {
        setOrganizationsLoaded(true);
      }
    },
    signInWithGoogle,
    signInWithGitHub,
    async signUp({ inviteCode, ...input }) {
      const trimmedInviteCode = inviteCode?.trim();
      const session = await authApi.register({
        ...input,
        ...(trimmedInviteCode ? { invite_code: trimmedInviteCode } : {}),
      });
      useAuthStore.getState().setSession(session);
      setUser(mapHubUser(session.user));
      setOrganizations([]);
      setCurrentOrganizationId('');
      resourceOrganizationId.current = null;
      resetOrganizationAccess();
      resetRequestDetails();
      setOrganizationsLoaded(true);
    },
    async signOut() {
      const refreshToken = useAuthStore.getState().refreshToken;
      try {
        if (refreshToken) await authApi.logout(refreshToken);
      } finally {
        useAuthStore.getState().clear();
        setUser(null);
        setOrganizations([]);
        setCurrentOrganizationId('');
        setOrganizationsLoaded(true);
        setGroups([]);
        setRequests([]);
        resourceOrganizationId.current = null;
        resetOrganizationAccess();
        resetRequestDetails();
      }
    },
    selectOrganization(id) {
      if (!organizations.some((item) => item.id === id)) return;
      localStorage.setItem(organizationStorageKey, id);
      resetOrganizationAccess();
      setCurrentOrganizationId(id);
    },
    loadOrganizationAccess,
    refreshWorkspace,
    inviteMember,
    resendInvitation,
    revokeInvitation,
    previewInvitation,
    acceptInvitation,
    async createOrganization(name) {
      return runSingleFlight(createOrganizationRequest, async () => {
        const created = mapOrganization(await organizationsApi.create(name.trim()));
        setOrganizations((items) => [...items, created]);
        localStorage.setItem(organizationStorageKey, created.id);
        setCurrentOrganizationId(created.id);
      });
    },
    async renameOrganization(name) {
      if (!currentOrganization) return;
      const updated = mapOrganization(await organizationsApi.update(currentOrganization.id, { name: name.trim() }));
      setOrganizations((items) => items.map((item) => item.id === updated.id ? updated : item));
    },
    async createRequest(input) {
      if (!currentOrganization) throw new Error('organizationRequired');
      return runSingleFlight(createDeliveryRequest, async () => {
        const created = mapDeliveryRequest(await deliveryRequestsApi.create(currentOrganization.id, {
          task_group_id: input.taskGroupId,
          title: input.title,
          description: input.description,
        }));
        setRequests((items) => [created, ...items]);
        return created;
      });
    },
    async updateRequestContent(requestId, title, description, expectedLockVersion) {
      return runKeyedSingleFlight(updateRequestContentRequests.current, requestId, async () => {
        const updated = mapDeliveryRequest(await deliveryRequestsApi.updateContent(requestId, {
          title: title.trim(),
          description,
          expected_lock_version: expectedLockVersion,
        }));
        setRequests((items) => mergeRequestSnapshot(items, updated));
        return updated;
      });
    },
    async moveRequest(requestId, groupId) {
      const previous = requests.find((item) => item.id === requestId);
      if (!previous || previous.taskGroupId === groupId) return;
      setRequests((items) => moveRequestToGroup(items, requestId, groupId));
      try {
        const updated = mapDeliveryRequest(await deliveryRequestsApi.moveToGroup(requestId, groupId));
        setRequests((items) => mergeRequestSnapshot(items, updated));
      } catch (error) {
        setRequests((items) => rollbackRequestGroupMove(items, previous, groupId));
        throw error;
      }
    },
    async createGroup(name) {
      if (!currentOrganization) return;
      return runSingleFlight(createTaskGroupRequest, async () => {
        const created = mapTaskGroup(await taskGroupsApi.create(currentOrganization.id, name));
        setGroups((items) => [...items, created]);
      });
    },
    async renameGroup(id, name) {
      const updated = mapTaskGroup(await taskGroupsApi.rename(id, name));
      setGroups((items) => items.map((item) => item.id === id ? updated : item));
    },
    async deleteGroup(id) {
      await taskGroupsApi.delete(id);
      if (currentOrganization) await loadOrganizationResources(currentOrganization.id);
    },
    reorderGroups(sourceId, targetId, position) {
      if (!currentOrganization || sourceId === targetId) return;
      const organizationId = currentOrganization.id;
      setGroups((items) => {
        const next = reorderTaskGroups(items, organizationId, sourceId, targetId, position);
        saveTaskGroupOrder(next, organizationId);
        return next;
      });
    },
    loadRequestDetails,
    loadNodeComments,
    loadRequestComments,
    addNodeComment,
    loadVersion,
    loadReview,
    acquireGraphLease: deliveryWorkflowApi.acquireLease,
    renewGraphLease: deliveryWorkflowApi.renewLease,
    releaseGraphLease,
    async saveGraphVersion(requestId, expectedCurrentVersionId, leaseToken, payload, name, description) {
      const saved = mapDeliveryVersion(await deliveryWorkflowApi.saveVersion(requestId, {
        expected_current_version_id: expectedCurrentVersionId,
        lease_token: leaseToken,
        payload,
        ...(name.trim() ? { name: name.trim() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
      }));
      setVersions((items) => upsertById(items, saved));
      const request = mapDeliveryRequest(await deliveryRequestsApi.get(requestId));
      setRequests((items) => mergeRequestSnapshot(items, request));
      return saved;
    },
    async submitGraphVersion(requestId, versionId) {
      const request = requests.find((item) => item.id === requestId);
      if (!request) throw new Error('requestNotFound');
      const existing = changes.find((item) => item.requestId === requestId && (item.status === 'waiting_review' || item.status === 'changes_requested'));
      if (existing) {
        const withdrawn = mapDeliveryChange(await deliveryWorkflowApi.commandChange(requestId, existing.id, {
          action: 'withdraw',
          expected_lock_version: existing.lockVersion,
        }));
        setChanges((items) => upsertById(items, withdrawn));
      }
      const created = mapDeliveryChange(await deliveryWorkflowApi.createChange(requestId, {
        candidate_version_id: versionId,
        expected_published_version_id: request.publishedVersionId,
      }));
      setChanges((items) => [created, ...items.filter((item) => item.id !== existing?.id)]);
      setRequests((items) => updateRequestOpenChange(items, created));
      return created;
    },
    async restoreGraphVersion(requestId, versionId, leaseToken) {
      const request = requests.find((item) => item.id === requestId);
      if (!request) throw new Error('requestNotFound');
      const acquired = leaseToken ? null : await deliveryWorkflowApi.acquireLease(requestId);
      const effectiveLeaseToken = leaseToken ?? acquired?.lease_token;
      if (!effectiveLeaseToken) throw new Error('leaseRequired');
      let restored: LoadedDeliveryVersion;
      try {
        restored = mapDeliveryVersion(await deliveryWorkflowApi.restoreVersion(requestId, versionId, {
          expected_current_version_id: request.currentVersionId,
          lease_token: effectiveLeaseToken,
        }));
      } finally {
        if (acquired) await deliveryWorkflowApi.releaseLease(requestId, effectiveLeaseToken).catch(() => undefined);
      }
      setVersions((items) => upsertById(items, restored));
      const updatedRequest = mapDeliveryRequest(await deliveryRequestsApi.get(requestId));
      setRequests((items) => mergeRequestSnapshot(items, updatedRequest));
      return restored;
    },
    async confirmChange(id) {
      const change = changes.find((item) => item.id === id);
      if (!change) throw new Error('changeNotFound');
      const updated = mapDeliveryChange(await deliveryWorkflowApi.commandChange(change.requestId, id, {
        action: 'confirm',
        expected_lock_version: change.lockVersion,
        candidate_version_id: change.candidateVersionId,
      }));
      setChanges((items) => upsertById(items, updated));
      setRequests((items) => updateRequestOpenChange(items, updated));
      if (updated.status === 'applied') await loadRequestDetails(updated.requestId);
    },
    async requestChanges(id, feedback) {
      const change = changes.find((item) => item.id === id);
      if (!change) throw new Error('changeNotFound');
      const updated = mapDeliveryChange(await deliveryWorkflowApi.commandChange(change.requestId, id, {
        action: 'request_changes',
        expected_lock_version: change.lockVersion,
        feedback,
      }));
      setChanges((items) => upsertById(items, updated));
      setRequests((items) => updateRequestOpenChange(items, updated));
    },
    async withdrawChange(id) {
      const change = changes.find((item) => item.id === id);
      if (!change) throw new Error('changeNotFound');
      const updated = mapDeliveryChange(await deliveryWorkflowApi.commandChange(change.requestId, id, {
        action: 'withdraw',
        expected_lock_version: change.lockVersion,
      }));
      setChanges((items) => upsertById(items, updated));
      setRequests((items) => updateRequestOpenChange(items, updated));
    },
    async updateProfile(displayName, contactInfo, avatarFile) {
      let identity = await profileApi.updateNickname(displayName.trim());
      useAuthStore.getState().setUser(identity);
      setUser(mapHubUser(identity));
      identity = await profileApi.updateContact(contactInfo);
      useAuthStore.getState().setUser(identity);
      setUser(mapHubUser(identity));
      if (avatarFile) {
        const upload = await profileApi.uploadAvatar(avatarFile);
        identity = await profileApi.setAvatar(upload.avatar_uri);
        useAuthStore.getState().setUser(identity);
        setUser(mapHubUser(identity));
      }
    },
  }), [
    acceptInvitation,
    changes,
    comments,
    currentOrganization,
    developers,
    executionsByRequest,
    loadedDetails,
    loadedCommentThreads,
    graphs,
    groups,
    invitations,
    invitationsLoaded,
    inviteMember,
    loadOrganizationAccess,
    refreshWorkspace,
    loadOrganizationResources,
    loadOrganizations,
    loadRequestDetails,
    loadNodeComments,
    loadRequestComments,
    addNodeComment,
    loadVersion,
    loadReview,
    members,
    membersLoaded,
    organizations,
    organizationsLoaded,
    previewInvitation,
    ready,
    releaseGraphLease,
    resendInvitation,
    resetOrganizationAccess,
    requests,
    reviewDiffs,
    resetRequestDetails,
    revokeInvitation,
    signInWithGoogle,
    signInWithGitHub,
    user,
    versions,
    setChanges,
    setGroups,
    setRequests,
    setVersions,
  ]);

  return <WorkbenchContext.Provider value={value}>{children}</WorkbenchContext.Provider>;
}

export function useWorkbench(): WorkbenchContextValue {
  const context = useContext(WorkbenchContext);
  if (!context) throw new Error('useWorkbench must be used inside WorkbenchProvider');
  return context;
}
