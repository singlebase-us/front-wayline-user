import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  CreateRequestInput,
  DeliveryChange,
  DeliveryRequest,
  DeliveryVersion,
  DeveloperProfile,
  HubUser,
  Organization,
  ReviewDiff,
  TaskComment,
  TaskExecution,
  TaskGraph,
  TaskGraphVersionPayload,
  TaskGroup,
} from '@/domain/workbench';
import {
  authApi,
  deliveryRequestsApi,
  deliveryWorkflowApi,
  developersApi,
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
  mapDeliveryVersion,
  mapDeveloperProfile,
  mapHubUser,
  mapOrganization,
  mapReviewDiff,
  mapTaskExecutions,
  mapTaskGraph,
  mapTaskGroup,
  mapTaskComments,
} from '@/lib/api/mappers';
import { ensureAuthenticated } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';
import { reorderTaskGroups } from './workbench-helpers';

interface SignUpInput {
  username: string;
  email: string;
  password: string;
}

interface WorkbenchContextValue {
  ready: boolean;
  user: HubUser | null;
  organizations: Organization[];
  currentOrganization: Organization | null;
  groups: TaskGroup[];
  requests: DeliveryRequest[];
  developers: DeveloperProfile[];
  graphs: TaskGraph[];
  executions: TaskExecution[];
  comments: TaskComment[];
  versions: DeliveryVersion[];
  changes: DeliveryChange[];
  reviewDiff: ReviewDiff;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (credential: string) => Promise<void>;
  signInWithGitHub: (code: string, codeVerifier: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
  selectOrganization: (id: string) => void;
  createOrganization: (name: string) => Promise<void>;
  renameOrganization: (name: string) => Promise<void>;
  createRequest: (input: CreateRequestInput) => Promise<DeliveryRequest>;
  moveRequest: (requestId: string, groupId: string) => Promise<void>;
  createGroup: (name: string) => Promise<void>;
  renameGroup: (id: string, name: string) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  reorderGroups: (sourceId: string, targetId: string, position: 'before' | 'after') => void;
  loadRequestDetails: (requestId: string, force?: boolean) => Promise<void>;
  loadReview: (requestId: string, changeId: string) => Promise<void>;
  acquireGraphLease: (requestId: string) => Promise<DeliveryRequestEditLease>;
  renewGraphLease: (requestId: string, leaseToken: string) => Promise<DeliveryRequestEditLease>;
  releaseGraphLease: (requestId: string, leaseToken: string) => Promise<void>;
  saveGraphVersion: (requestId: string, expectedCurrentVersionId: string, leaseToken: string, payload: TaskGraphVersionPayload, name: string, description: string) => Promise<DeliveryVersion>;
  submitGraphVersion: (requestId: string, versionId: string) => Promise<DeliveryChange>;
  restoreGraphVersion: (requestId: string, versionId: string, leaseToken?: string) => Promise<DeliveryVersion>;
  confirmChange: (id: string) => Promise<void>;
  requestChanges: (id: string, feedback: string) => Promise<void>;
  withdrawChange: (id: string) => Promise<void>;
  updateProfile: (displayName: string, contactInfo: Record<string, string>, avatarFile?: File | null) => Promise<void>;
}

const WorkbenchContext = createContext<WorkbenchContextValue | null>(null);
const organizationStorageKey = 'wayline-user-current-organization';
const emptyReviewDiff: ReviewDiff = { added: [], updated: [], removed: [] };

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

function upsertById<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some((current) => current.id === item.id)
    ? items.map((current) => current.id === item.id ? item : current)
    : [item, ...items];
}

export function WorkbenchProvider({ children }: { children: ReactNode }) {
  const initialIdentity = useAuthStore.getState().user;
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<HubUser | null>(() => initialIdentity ? mapHubUser(initialIdentity) : null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrganizationId, setCurrentOrganizationId] = useState('');
  const [groups, setGroups] = useState<TaskGroup[]>([]);
  const [requests, setRequests] = useState<DeliveryRequest[]>([]);
  const [developers, setDevelopers] = useState<DeveloperProfile[]>([]);
  const [graphs, setGraphs] = useState<TaskGraph[]>([]);
  const [executions, setExecutions] = useState<TaskExecution[]>([]);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [versions, setVersions] = useState<DeliveryVersion[]>([]);
  const [changes, setChanges] = useState<DeliveryChange[]>([]);
  const [reviewDiff, setReviewDiff] = useState<ReviewDiff>(emptyReviewDiff);
  const loadedRequestIds = useRef(new Set<string>());

  const currentOrganization = organizations.find((item) => item.id === currentOrganizationId) ?? null;

  const loadOrganizations = useCallback(async () => {
    const result = (await collectPages((query) => organizationsApi.list(query))).map(mapOrganization);
    setOrganizations(result);
    const storedId = localStorage.getItem(organizationStorageKey);
    const nextId = result.some((item) => item.id === storedId) ? storedId ?? '' : result[0]?.id ?? '';
    setCurrentOrganizationId(nextId);
    if (nextId) localStorage.setItem(organizationStorageKey, nextId);
    return result;
  }, []);

  const loadOrganizationResources = useCallback(async (organizationId: string) => {
    const [groupResult, requestResult] = await Promise.all([
      taskGroupsApi.list(organizationId),
      collectPages((query) => deliveryRequestsApi.list(organizationId, query)),
    ]);
    const workspaceResults = await Promise.allSettled(
      requestResult.map((request) => deliveryWorkflowApi.workspace(request.id)),
    );
    const workspaces = workspaceResults.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
    const workspaceVersions = workspaces
      .flatMap((workspace) => [workspace.current, workspace.published])
      .filter((version, index, items) => items.findIndex((item) => item.id === version.id) === index)
      .map(mapDeliveryVersion);
    setGroups(groupResult.map(mapTaskGroup));
    setRequests(requestResult.map(mapDeliveryRequest));
    setGraphs([]);
    setExecutions([]);
    setComments([]);
    setVersions(workspaceVersions);
    setChanges(workspaces.flatMap((workspace) => workspace.change ? [mapDeliveryChange(workspace.change)] : []));
    loadedRequestIds.current.clear();
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const auth = useAuthStore.getState();
      if (!auth.accessToken && !auth.refreshToken) {
        if (active) setReady(true);
        return;
      }
      try {
        await ensureAuthenticated();
        const identity = await profileApi.me();
        if (!active) return;
        useAuthStore.getState().setUser(identity);
        setUser(mapHubUser(identity));
        await loadOrganizations();
      } catch {
        useAuthStore.getState().clear();
        if (active) setUser(null);
      } finally {
        if (active) setReady(true);
      }
    };
    void bootstrap();
    return () => { active = false; };
  }, [loadOrganizations]);

  useEffect(() => {
    if (!ready || !user || !currentOrganizationId) return;
    void loadOrganizationResources(currentOrganizationId);
  }, [currentOrganizationId, loadOrganizationResources, ready, user]);

  const loadRequestDetails = useCallback(async (requestId: string, force = false) => {
    if (!force && loadedRequestIds.current.has(requestId)) return;
    const [request, graph, execution, workspace, versionPage, changePage] = await Promise.all([
      deliveryRequestsApi.get(requestId),
      taskGraphsApi.get(requestId),
      taskExecutionsApi.get(requestId),
      deliveryWorkflowApi.workspace(requestId),
      collectPages((query) => deliveryWorkflowApi.listVersions(requestId, query)),
      collectPages((query) => deliveryWorkflowApi.listChanges(requestId, query)),
    ]);

    const mappedGraph = mapTaskGraph(graph);
    const mappedExecutions = mapTaskExecutions(execution);
    const commentPages = await Promise.all(
      mappedGraph.nodes.map(async (node) => ({
        nodeRef: node.ref,
        page: await collectPages((query) => taskCommentsApi.list(requestId, node.ref, query)),
      })),
    );
    const rawComments = commentPages.flatMap(({ page }) => page);
    const developerIds = [...new Set([
      ...mappedExecutions.flatMap((item) => item.assigneeIds),
      ...rawComments.map((comment) => comment.developer_profile_id),
    ])];
    const developerResult = developerIds.length ? await developersApi.batchGet(developerIds) : [];
    const mappedDevelopers = developerResult.map(mapDeveloperProfile);

    const mappedVersions = [...versionPage, workspace.current, workspace.published]
      .filter((item, index, all) => all.findIndex((candidate) => candidate.id === item.id) === index)
      .map(mapDeliveryVersion);
    const mappedChanges = changePage.map(mapDeliveryChange);
    setRequests((items) => upsertById(items, mapDeliveryRequest(request)));
    setGraphs((items) => items.some((item) => item.requestId === mappedGraph.requestId)
      ? items.map((item) => item.requestId === mappedGraph.requestId ? mappedGraph : item)
      : [mappedGraph, ...items]);
    setExecutions(mappedExecutions);
    setDevelopers(mappedDevelopers);
    setComments(mapTaskComments(rawComments, requestId, mappedDevelopers));
    setVersions((items) => [
      ...items.filter((item) => item.requestId !== requestId),
      ...mappedVersions,
    ]);
    setChanges((items) => [
      ...items.filter((item) => item.requestId !== requestId),
      ...mappedChanges,
    ]);
    loadedRequestIds.current.add(requestId);
  }, []);

  const signInWithGitHub = useCallback(async (code: string, codeVerifier: string) => {
    const session = await authApi.loginWithGitHub({ code, code_verifier: codeVerifier });
    useAuthStore.getState().setSession(session);
    setUser(mapHubUser(session.user));
    await loadOrganizations();
  }, [loadOrganizations]);

  const signInWithGoogle = useCallback(async (credential: string) => {
    const session = await authApi.loginWithGoogle(credential);
    useAuthStore.getState().setSession(session);
    setUser(mapHubUser(session.user));
    await loadOrganizations();
  }, [loadOrganizations]);

  const loadReview = useCallback(async (requestId: string, changeId: string) => {
    const detail = await deliveryWorkflowApi.getChange(requestId, changeId);
    const mapped = mapDeliveryChange(detail.change);
    setChanges((items) => upsertById(items, mapped));
    setReviewDiff(mapReviewDiff(detail.diff));
  }, []);

  const releaseGraphLease = useCallback(async (requestId: string, leaseToken: string) => {
    await deliveryWorkflowApi.releaseLease(requestId, leaseToken);
  }, []);

  const value = useMemo<WorkbenchContextValue>(() => ({
    ready,
    user,
    organizations,
    currentOrganization,
    groups,
    requests,
    developers,
    graphs,
    executions,
    comments,
    versions,
    changes,
    reviewDiff,
    async signIn(email, password) {
      const session = await authApi.login({ email, password });
      useAuthStore.getState().setSession(session);
      setUser(mapHubUser(session.user));
      await loadOrganizations();
    },
    signInWithGoogle,
    signInWithGitHub,
    async signUp(input) {
      const session = await authApi.register(input);
      useAuthStore.getState().setSession(session);
      setUser(mapHubUser(session.user));
      setOrganizations([]);
      setCurrentOrganizationId('');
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
        setGroups([]);
        setRequests([]);
      }
    },
    selectOrganization(id) {
      if (!organizations.some((item) => item.id === id)) return;
      localStorage.setItem(organizationStorageKey, id);
      setCurrentOrganizationId(id);
    },
    async createOrganization(name) {
      const created = mapOrganization(await organizationsApi.create(name.trim()));
      setOrganizations((items) => [...items, created]);
      localStorage.setItem(organizationStorageKey, created.id);
      setCurrentOrganizationId(created.id);
    },
    async renameOrganization(name) {
      if (!currentOrganization) return;
      const updated = mapOrganization(await organizationsApi.update(currentOrganization.id, { name: name.trim() }));
      setOrganizations((items) => items.map((item) => item.id === updated.id ? updated : item));
    },
    async createRequest(input) {
      if (!currentOrganization) throw new Error('organizationRequired');
      const created = mapDeliveryRequest(await deliveryRequestsApi.create(currentOrganization.id, {
        task_group_id: input.taskGroupId,
        title: input.title,
        description: input.description,
      }));
      setRequests((items) => [created, ...items]);
      return created;
    },
    async moveRequest(requestId, groupId) {
      const updated = mapDeliveryRequest(await deliveryRequestsApi.moveToGroup(requestId, groupId));
      setRequests((items) => items.map((item) => item.id === requestId ? updated : item));
    },
    async createGroup(name) {
      if (!currentOrganization) return;
      const created = mapTaskGroup(await taskGroupsApi.create(currentOrganization.id, name));
      setGroups((items) => [...items, created]);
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
      setGroups((items) => reorderTaskGroups(items, currentOrganization.id, sourceId, targetId, position));
    },
    loadRequestDetails,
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
      setRequests((items) => upsertById(items, request));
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
      return created;
    },
    async restoreGraphVersion(requestId, versionId, leaseToken) {
      const request = requests.find((item) => item.id === requestId);
      if (!request) throw new Error('requestNotFound');
      const acquired = leaseToken ? null : await deliveryWorkflowApi.acquireLease(requestId);
      const effectiveLeaseToken = leaseToken ?? acquired?.lease_token;
      if (!effectiveLeaseToken) throw new Error('leaseRequired');
      let restored: DeliveryVersion;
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
      setRequests((items) => upsertById(items, updatedRequest));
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
      if (updated.status === 'applied') await loadRequestDetails(updated.requestId, true);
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
    },
    async withdrawChange(id) {
      const change = changes.find((item) => item.id === id);
      if (!change) throw new Error('changeNotFound');
      const updated = mapDeliveryChange(await deliveryWorkflowApi.commandChange(change.requestId, id, {
        action: 'withdraw',
        expected_lock_version: change.lockVersion,
      }));
      setChanges((items) => upsertById(items, updated));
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
    changes,
    comments,
    currentOrganization,
    developers,
    executions,
    graphs,
    groups,
    loadOrganizationResources,
    loadOrganizations,
    loadRequestDetails,
    loadReview,
    organizations,
    ready,
    releaseGraphLease,
    requests,
    reviewDiff,
    signInWithGoogle,
    signInWithGitHub,
    user,
    versions,
  ]);

  return <WorkbenchContext.Provider value={value}>{children}</WorkbenchContext.Provider>;
}

export function useWorkbench(): WorkbenchContextValue {
  const context = useContext(WorkbenchContext);
  if (!context) throw new Error('useWorkbench must be used inside WorkbenchProvider');
  return context;
}
