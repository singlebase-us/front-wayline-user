export interface ApiResponse<T> {
  code: 0;
  message: 'ok';
  data: T;
}

export interface CursorPage<T> {
  items: T[];
  next_cursor: string | null;
}

export interface PageQuery {
  limit?: number;
  cursor?: string;
}

export interface HubUserIdentity {
  id: string;
  username: string;
  email: string;
  avatar_uri: string | null;
  contact_info: Record<string, string>;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_expires_in: number;
  user: HubUserIdentity;
}

export interface RefreshTokenResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
}

export interface InspectedCliDeviceAuthorization {
  client_id: string;
  device_name: string;
  requested_at: string;
  expires_at: string;
}

export interface CliDeviceAuthorizationDecisionResponse {
  decided: true;
}

export type OrganizationStatus = 'active' | 'suspended' | 'archived';
export type OrganizationRole = 'owner' | 'collaborator';
export type DeliveryStatus = 'planning' | 'developing' | 'completed';
export type TaskStatus = 'not_started' | 'designing' | 'implementing' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Organization {
  id: string;
  owner_hub_user_id: string;
  name: string;
  status: OrganizationStatus;
  current_user_role: OrganizationRole;
  created_at: string;
  updated_at: string;
}

export interface TaskGroup {
  id: string;
  organization_id: string;
  name: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';
export type InvitationDeliveryStatus = 'queued' | 'sent' | 'failed';

export interface OrganizationMember {
  membership_id: string;
  hub_user_id: string;
  username: string | null;
  role: OrganizationRole;
  joined_at: string;
}

export interface OrganizationInvitation {
  id: string;
  organization_id: string;
  email: string | null;
  role: 'collaborator';
  status: InvitationStatus;
  delivery_status: InvitationDeliveryStatus;
  delivery_attempts: number;
  invited_by_hub_user_id: string;
  invited_by_username: string | null;
  accepted_by_hub_user_id: string | null;
  accepted_by_username: string | null;
  expires_at: string;
  sent_at: string | null;
  first_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

/** 仅出现在创建/重发的 201 响应里；不得写入任何持久化存储。 */
export interface CreatedOrganizationInvitation extends OrganizationInvitation {
  invite_token: string;
}

export interface InvitationPreview {
  organization_name: string;
  status: InvitationStatus;
  expires_at: string;
}

export interface AcceptedInvitation {
  organization_id: string;
  organization_name: string;
  membership: OrganizationMember;
}

export interface DeliveryRequest {
  id: string;
  organization_id: string;
  task_group_id: string;
  title: string;
  description: string;
  status: DeliveryStatus;
  current_version_id: string;
  published_version_id: string;
  lock_version: number;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface OpenChangeSummary {
  id: string;
  status: 'waiting_review' | 'changes_requested';
  user_confirmed: boolean;
  admin_confirmed: boolean;
  updated_at: string;
}

export interface DeliveryRequestListItem extends DeliveryRequest {
  open_change: OpenChangeSummary | null;
}

export interface DeveloperProfile {
  id: string;
  name: string;
  avatar_uri: string | null;
  bio: string;
  technology_stack: string;
  strengths: string;
  created_at: string;
  updated_at: string;
}

export interface TaskGraphTaskNode {
  ref: string;
  type: 'task';
  attributes: {
    title: string;
    description: string;
    estimated_minutes: number | null;
    estimate_source: 'manual' | 'ai' | null;
  };
  metadata: { comment_count: number };
}

export interface TaskGraphSummaryNode {
  ref: string;
  type: 'summary';
  attributes: { title: string };
  metadata: { comment_count: number };
}

export type TaskGraphNode = TaskGraphTaskNode | TaskGraphSummaryNode;

export interface TaskGraphDocument {
  schema_version: 'graph-document/v3';
  graph_type: 'task-graph/v1';
  graph_id: string;
  published_version_id: string;
  nodes: TaskGraphNode[];
  edges: Array<{ ref: string; source: string; target: string; attributes: Record<string, never> }>;
}

export interface TaskExecutionNode {
  node_ref: string;
  status: TaskStatus;
  priority: TaskPriority;
  planned_start_at: string | null;
  assignee_developer_profile_ids: string[];
  lock_version: number;
  updated_at: string;
}

export interface TaskExecutionDocument {
  schema_version: 'task-execution-document/v1';
  delivery_request_id: string;
  nodes: TaskExecutionNode[];
}

export interface TaskNodeComment {
  id: string;
  node_ref: string;
  developer_profile_id: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface TaskCommentAuthor {
  id: string;
  name: string;
  avatar_uri: string | null;
}

export interface TaskNodeCommentWithAuthor extends TaskNodeComment {
  /** Null when the comment was written by a Hub User (customer reply). */
  developer_profile: TaskCommentAuthor | null;
}

export interface TaskNodeCommentsBatch {
  items: Array<{ node_ref: string; comments: TaskNodeCommentWithAuthor[] }>;
}

export interface TaskGraphVersionPayload {
  schema_version: 'task-graph-version/v1';
  graph: {
    nodes: Array<
      | Omit<TaskGraphTaskNode, 'metadata'>
      | Omit<TaskGraphSummaryNode, 'metadata'>
    >;
    edges: Array<{ ref: string; source: string; target: string }>;
  };
}

export interface DeliveryRequestVersion {
  id: string;
  delivery_request_id: string;
  version_payload: TaskGraphVersionPayload;
  content_hash: string;
  name: string | null;
  description: string | null;
  is_autosaved: boolean;
  source_agent_analysis_id: string | null;
  created_by_type: 'user' | 'admin' | 'agent' | 'system';
  created_by_id: string | null;
  created_at: string;
}

/** 版本列表只返回元数据，任务图负载需按版本单独读取。 */
export type DeliveryRequestVersionSummary = Omit<DeliveryRequestVersion, 'version_payload'>;

export type DeliveryChangeStatus = 'waiting_review' | 'changes_requested' | 'applied' | 'withdrawn';

export interface DeliveryRequestChange {
  id: string;
  delivery_request_id: string;
  baseline_version_id: string;
  candidate_version_id: string;
  status: DeliveryChangeStatus;
  user_confirmed_version_id: string | null;
  user_confirmed_at: string | null;
  admin_confirmed_version_id: string | null;
  admin_confirmed_by: string | null;
  admin_confirmed_at: string | null;
  feedback: string | null;
  lock_version: number;
  created_by_type: 'user' | 'admin' | 'agent';
  created_by_id: string;
  updated_by_type: 'user' | 'admin' | 'agent';
  updated_by_id: string;
  applied_at: string | null;
  withdrawn_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryRequestWorkspace {
  request: DeliveryRequest;
  current: DeliveryRequestVersion;
  published: DeliveryRequestVersion;
  change: DeliveryRequestChange | null;
  lease: { editor_type: string; editor_id: string; expires_at: string } | null;
}

export interface DeliveryRequestEditLease {
  delivery_request_id: string;
  editor_type: 'user' | 'admin';
  editor_id: string;
  lease_token: string;
  expires_at: string;
  acquired_at: string;
  updated_at: string;
}

export interface DeliveryRequestVersionDiff {
  nodes: {
    added: TaskGraphVersionPayload['graph']['nodes'];
    removed: TaskGraphVersionPayload['graph']['nodes'];
    updated: Array<{
      before: TaskGraphVersionPayload['graph']['nodes'][number];
      after: TaskGraphVersionPayload['graph']['nodes'][number];
    }>;
  };
  edges: {
    added: TaskGraphVersionPayload['graph']['edges'];
    removed: TaskGraphVersionPayload['graph']['edges'];
    updated: Array<{
      before: TaskGraphVersionPayload['graph']['edges'][number];
      after: TaskGraphVersionPayload['graph']['edges'][number];
    }>;
  };
}

export type ServicePointEntryKind = 'grant' | 'adjustment' | 'task_deduction';
export type ServiceRateType = 'workday' | 'weekend';

/** 1 点 = 1 分钟；组织尚未充值时 `updated_at` 为 null、余额为 0。 */
export interface ServicePointAccount {
  organization_id: string;
  balance_points: number;
  lock_version: number;
  updated_at: string | null;
}

/** 组织流水：`points` 带符号，入账为正、扣除为负；任务字段只在 task_deduction 上出现。 */
export interface ServicePointLedgerEntry {
  id: string;
  kind: ServicePointEntryKind;
  points: number;
  delivery_request_id: string | null;
  node_ref: string | null;
  work_minutes: number | null;
  rate_type: ServiceRateType | null;
  multiplier_bp: number | null;
  note: string;
  created_at: string;
}

/** 扣费记录直接取自流水行，`points` 与流水一致为负数。 */
export interface ServicePointDeduction {
  id: string;
  delivery_request_id: string;
  node_ref: string;
  work_minutes: number;
  rate_type: ServiceRateType;
  multiplier_bp: number;
  points: number;
  note: string;
  created_at: string;
}

export interface ServicePointUsageNode {
  node_ref: string;
  estimated_minutes: number | null;
  deducted_minutes: number;
  remaining_minutes: number | null;
  deducted_points: number;
  deductible: boolean;
  /** 不可扣除的原因（no_estimate / quota_exhausted），可扣除时为 null；扣除只由 Admin 操作。 */
  not_deductible_reason: 'no_estimate' | 'quota_exhausted' | null;
}

export interface ServicePointUsage {
  delivery_request_id: string;
  published_version_id: string;
  account: ServicePointAccount;
  nodes: ServicePointUsageNode[];
  /** `deducted_*` 含已从正式版本删除的节点上的历史扣除，`estimated_minutes` 只统计当前节点。 */
  totals: {
    estimated_minutes: number;
    deducted_minutes: number;
    deducted_points: number;
  };
}
