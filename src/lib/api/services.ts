import { apiClient } from './client';
import type {
  ApiResponse,
  AuthResponse,
  AcceptedInvitation,
  CreatedOrganizationInvitation,
  CursorPage,
  DeliveryRequest,
  DeliveryRequestListItem,
  DeliveryRequestChange,
  DeliveryRequestEditLease,
  DeliveryRequestVersion,
  DeliveryRequestVersionDiff,
  DeliveryRequestVersionSummary,
  DeliveryRequestWorkspace,
  DeliveryStatus,
  DeveloperProfile,
  HubUserIdentity,
  InspectedCliDeviceAuthorization,
  CliDeviceAuthorizationDecisionResponse,
  InvitationPreview,
  InvitationStatus,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRole,
  OrganizationStatus,
  PageQuery,
  ServicePointAccount,
  ServicePointDeduction,
  ServicePointEntryKind,
  ServicePointLedgerEntry,
  ServicePointUsage,
  TaskExecutionDocument,
  TaskGraphDocument,
  TaskGraphVersionPayload,
  TaskGroup,
  TaskNodeCommentsBatch,
} from './types';

const userBase = '/user/api/v1/user';
const hubBase = '/hub/api/v1';

function compactParams<T extends object>(params: T): T {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined),
  ) as T;
}

async function dataOf<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  return (await promise).data.data;
}

export const authApi = {
  login: (input: { email: string; password: string }) =>
    dataOf<AuthResponse>(apiClient.post(`${userBase}/login`, input)),
  register: (input: { username: string; email: string; password: string; invite_code?: string }) =>
    dataOf<AuthResponse>(apiClient.post(`${userBase}/register`, input)),
  loginWithGoogle: (credential: string) =>
    dataOf<AuthResponse>(apiClient.post(`${userBase}/oauth/google`, { credential })),
  loginWithGitHub: (input: { code: string; code_verifier: string }) =>
    dataOf<AuthResponse>(apiClient.post(`${userBase}/oauth/github`, input)),
  logout: (refreshToken: string) =>
    dataOf<{ revoked: true }>(apiClient.post(`${userBase}/logout`, { refresh_token: refreshToken })),
};

export const passwordApi = {
  forgot: (input: { email: string }) =>
    dataOf<{ accepted: true }>(apiClient.post(`${userBase}/password/forgot`, input)),
  reset: (input: { token: string; password: string }) =>
    dataOf<{ reset: true }>(apiClient.post(`${userBase}/password/reset`, input)),
};

export const cliDeviceAuthApi = {
  inspect: (userCode: string) =>
    dataOf<InspectedCliDeviceAuthorization>(
      apiClient.post(`${userBase}/cli/device-authorizations/inspect`, { user_code: userCode }),
    ),
  decide: (userCode: string, decision: 'approve' | 'deny') =>
    dataOf<CliDeviceAuthorizationDecisionResponse>(
      apiClient.post(`${userBase}/cli/device-authorizations/decision`, {
        user_code: userCode,
        decision,
      }),
    ),
};

export const profileApi = {
  me: () => dataOf<HubUserIdentity>(apiClient.get(`${userBase}/me`)),
  updateNickname: (username: string) =>
    dataOf<HubUserIdentity>(apiClient.patch(`${userBase}/me`, { username })),
  updateContact: (contactInfo: Record<string, string>) =>
    dataOf<HubUserIdentity>(apiClient.post(`${userBase}/contact`, { contact_info: contactInfo })),
  uploadAvatar: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return dataOf<{ avatar_uri: string }>(apiClient.post(`${userBase}/avatar`, form));
  },
  setAvatar: (avatarUri: string) =>
    dataOf<HubUserIdentity>(apiClient.patch(`${userBase}/avatar`, { avatar_uri: avatarUri })),
};

export const organizationsApi = {
  list: (query: PageQuery & { status?: OrganizationStatus } = {}) =>
    dataOf<CursorPage<Organization>>(apiClient.get(`${hubBase}/organizations`, { params: compactParams(query) })),
  get: (id: string) => dataOf<Organization>(apiClient.get(`${hubBase}/organizations/${id}`)),
  create: (name: string) => dataOf<Organization>(apiClient.post(`${hubBase}/organizations`, { name })),
  update: (id: string, input: { name?: string; status?: OrganizationStatus }) =>
    dataOf<Organization>(apiClient.patch(`${hubBase}/organizations/${id}`, input)),
};

export const organizationMembersApi = {
  list: (organizationId: string, query: PageQuery & { role?: OrganizationRole } = {}) =>
    dataOf<CursorPage<OrganizationMember>>(
      apiClient.get(`${hubBase}/organizations/${organizationId}/members`, { params: compactParams(query) }),
    ),
};

export const organizationInvitationsApi = {
  list: (organizationId: string, query: PageQuery & { status?: InvitationStatus } = {}) =>
    dataOf<CursorPage<OrganizationInvitation>>(
      apiClient.get(`${hubBase}/organizations/${organizationId}/invitations`, { params: compactParams(query) }),
    ),
  create: (organizationId: string, email: string) =>
    dataOf<CreatedOrganizationInvitation>(
      apiClient.post(`${hubBase}/organizations/${organizationId}/invitations`, { email }),
    ),
  resend: (organizationId: string, invitationId: string) =>
    dataOf<CreatedOrganizationInvitation>(
      apiClient.post(`${hubBase}/organizations/${organizationId}/invitations/${invitationId}/resend`),
    ),
  revoke: (organizationId: string, invitationId: string) =>
    dataOf<{ id: string; status: InvitationStatus }>(
      apiClient.delete(`${hubBase}/organizations/${organizationId}/invitations/${invitationId}`),
    ),
};

export const invitationsApi = {
  preview: (token: string) =>
    dataOf<InvitationPreview>(apiClient.get(`${hubBase}/invitations`, { params: { token } })),
  accept: (token: string) =>
    dataOf<AcceptedInvitation>(apiClient.post(`${hubBase}/invitations/accept`, { token })),
};

export const taskGroupsApi = {
  list: (organizationId: string) =>
    dataOf<TaskGroup[]>(apiClient.get(`${hubBase}/organizations/${organizationId}/task-groups`)),
  create: (organizationId: string, name: string) =>
    dataOf<TaskGroup>(apiClient.post(`${hubBase}/organizations/${organizationId}/task-groups`, { name })),
  rename: (id: string, name: string) =>
    dataOf<TaskGroup>(apiClient.patch(`${hubBase}/task-groups/${id}`, { name })),
  delete: (id: string) => dataOf<{ id: string }>(apiClient.delete(`${hubBase}/task-groups/${id}`)),
};

export const deliveryRequestsApi = {
  list: (organizationId: string, query: PageQuery & { task_group_id?: string; status?: DeliveryStatus } = {}) =>
    dataOf<CursorPage<DeliveryRequestListItem>>(
      apiClient.get(`${hubBase}/organizations/${organizationId}/delivery-requests`, { params: compactParams(query) }),
    ),
  get: (id: string) => dataOf<DeliveryRequest>(apiClient.get(`${hubBase}/delivery-requests/${id}`)),
  create: (organizationId: string, input: { task_group_id?: string; title: string; description: string }) =>
    dataOf<DeliveryRequest>(apiClient.post(`${hubBase}/organizations/${organizationId}/delivery-requests`, input)),
  updateContent: (
    id: string,
    input: { title: string; description: string; expected_lock_version: number },
  ) => dataOf<DeliveryRequest>(apiClient.patch(`${hubBase}/delivery-requests/${id}/content`, input)),
  moveToGroup: (id: string, taskGroupId: string) =>
    dataOf<DeliveryRequest>(apiClient.put(`${hubBase}/delivery-requests/${id}/task-group`, { task_group_id: taskGroupId })),
};

export const developersApi = {
  list: (query: PageQuery = {}) =>
    dataOf<CursorPage<DeveloperProfile>>(apiClient.get(`${hubBase}/developer-profiles`, { params: compactParams(query) })),
  get: (id: string) => dataOf<DeveloperProfile>(apiClient.get(`${hubBase}/developer-profiles/${id}`)),
  batchGet: (ids: string[]) =>
    dataOf<{ items: DeveloperProfile[] }>(apiClient.post(`${hubBase}/developer-profiles/batch`, { ids }))
      .then(({ items }) => items),
};

export const taskGraphsApi = {
  get: (id: string) => dataOf<TaskGraphDocument>(apiClient.get(`${hubBase}/delivery-requests/${id}/task-graph`)),
};

export const taskExecutionsApi = {
  get: (id: string) => dataOf<TaskExecutionDocument>(apiClient.get(`${hubBase}/delivery-requests/${id}/task-execution`)),
};

export const taskCommentsApi = {
  /** 一次拉取多个节点的评论；评论作者随响应内嵌返回，无需再回查开发者资料。 */
  listByNodes: (id: string, nodeRefs: string[]) =>
    dataOf<TaskNodeCommentsBatch>(
      apiClient.get(`${hubBase}/delivery-requests/${id}/task-graph/comments`, {
        params: { node_refs: nodeRefs.join(',') },
      }),
    ),
  /** Customer reply on a task thread. Execution state itself stays read-only for Hub Users. */
  create: (id: string, nodeRef: string, content: string) =>
    dataOf<unknown>(apiClient.post(`${hubBase}/delivery-requests/${id}/task-graph/nodes/${encodeURIComponent(nodeRef)}/comments`, { content })),
};

/** 服务工时对 Hub User 只读：充值、调整和扣除只能由交付团队在后台完成。 */
export const servicePointsApi = {
  account: (organizationId: string) =>
    dataOf<ServicePointAccount>(apiClient.get(`${hubBase}/organizations/${organizationId}/service-point-account`)),
  listEntries: (organizationId: string, query: PageQuery & { kind?: ServicePointEntryKind } = {}) =>
    dataOf<CursorPage<ServicePointLedgerEntry>>(
      apiClient.get(`${hubBase}/organizations/${organizationId}/service-point-entries`, { params: compactParams(query) }),
    ),
  usage: (requestId: string) =>
    dataOf<ServicePointUsage>(apiClient.get(`${hubBase}/delivery-requests/${requestId}/service-point-usage`)),
  listRequestDeductions: (requestId: string, query: PageQuery = {}) =>
    dataOf<CursorPage<ServicePointDeduction>>(
      apiClient.get(`${hubBase}/delivery-requests/${requestId}/deductions`, { params: compactParams(query) }),
    ),
  listNodeDeductions: (requestId: string, nodeRef: string, query: PageQuery = {}) =>
    dataOf<CursorPage<ServicePointDeduction>>(
      apiClient.get(
        `${hubBase}/delivery-requests/${requestId}/task-graph/nodes/${encodeURIComponent(nodeRef)}/deductions`,
        { params: compactParams(query) },
      ),
    ),
};

function workflowPath(id: string): string {
  return `${hubBase}/delivery-requests/${id}`;
}

export type UserChangeCommand =
  | { action: 'confirm'; expected_lock_version: number; candidate_version_id: string }
  | { action: 'request_changes'; expected_lock_version: number; feedback: string }
  | { action: 'withdraw'; expected_lock_version: number };

export const deliveryWorkflowApi = {
  workspace: (id: string) =>
    dataOf<DeliveryRequestWorkspace>(apiClient.get(`${workflowPath(id)}/workspace`)),
  acquireLease: (id: string) =>
    dataOf<DeliveryRequestEditLease>(apiClient.post(`${workflowPath(id)}/edit-lease`)),
  renewLease: (id: string, leaseToken: string) =>
    dataOf<DeliveryRequestEditLease>(
      apiClient.put(`${workflowPath(id)}/edit-lease`, { lease_token: leaseToken }),
    ),
  releaseLease: (id: string, leaseToken: string) =>
    dataOf<{ id: string }>(
      apiClient.delete(`${workflowPath(id)}/edit-lease`, { data: { lease_token: leaseToken } }),
    ),
  saveVersion: (
    id: string,
    input: {
      expected_current_version_id: string;
      lease_token: string;
      payload: TaskGraphVersionPayload;
      name?: string;
      description?: string;
      is_autosaved?: boolean;
    },
  ) => dataOf<DeliveryRequestVersion>(apiClient.post(`${workflowPath(id)}/versions`, input)),
  listVersions: (id: string, query: PageQuery = {}) =>
    dataOf<CursorPage<DeliveryRequestVersionSummary>>(
      apiClient.get(`${workflowPath(id)}/versions`, { params: compactParams(query) }),
    ),
  getVersion: (id: string, versionId: string) =>
    dataOf<DeliveryRequestVersion>(apiClient.get(`${workflowPath(id)}/versions/${versionId}`)),
  restoreVersion: (
    id: string,
    versionId: string,
    input: { expected_current_version_id: string; lease_token: string },
  ) => dataOf<DeliveryRequestVersion>(
    apiClient.post(`${workflowPath(id)}/versions/${versionId}/restore`, input),
  ),
  diffVersions: (id: string, before: string, after: string) =>
    dataOf<DeliveryRequestVersionDiff>(
      apiClient.get(`${workflowPath(id)}/version-diff`, { params: { before, after } }),
    ),
  createChange: (id: string, input: { candidate_version_id: string; expected_published_version_id: string }) =>
    dataOf<DeliveryRequestChange>(apiClient.post(`${workflowPath(id)}/changes`, input)),
  listChanges: (id: string, query: PageQuery = {}) =>
    dataOf<CursorPage<DeliveryRequestChange>>(
      apiClient.get(`${workflowPath(id)}/changes`, { params: compactParams(query) }),
    ),
  getChange: (id: string, changeId: string) =>
    dataOf<{ change: DeliveryRequestChange; diff: DeliveryRequestVersionDiff }>(
      apiClient.get(`${workflowPath(id)}/changes/${changeId}`),
    ),
  commandChange: (id: string, changeId: string, command: UserChangeCommand) =>
    dataOf<DeliveryRequestChange>(
      apiClient.post(`${workflowPath(id)}/changes/${changeId}/commands`, command),
    ),
};
