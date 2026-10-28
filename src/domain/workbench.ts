export type DeliveryStatus = 'planning' | 'developing' | 'completed';
export type TaskStatus = 'not_started' | 'designing' | 'implementing' | 'completed';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type ChangeStatus = 'waiting_review' | 'changes_requested' | 'applied' | 'withdrawn';

export interface HubUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUri: string | null;
  contactInfo: Record<string, string>;
}

export interface Organization {
  id: string;
  ownerHubUserId: string;
  name: string;
  status: 'active' | 'suspended' | 'archived';
  currentUserRole: 'owner' | 'collaborator';
}

export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';
export type InvitationDeliveryStatus = 'queued' | 'sent' | 'failed';

/** 成员展示名；服务端补不到时为 null，届时只能按加入时间指代，不得渲染内部 ID。 */
export interface OrganizationMember {
  membershipId: string;
  hubUserId: string;
  username: string | null;
  role: 'owner' | 'collaborator';
  joinedAt: string;
}

export interface OrganizationInvitation {
  id: string;
  /** 服务端脱敏后的投递地址；接受后为 null。 */
  maskedEmail: string | null;
  status: InvitationStatus;
  deliveryStatus: InvitationDeliveryStatus;
  invitedByHubUserId: string;
  invitedByUsername: string | null;
  acceptedByUsername: string | null;
  expiresAt: string;
  sentAt: string | null;
  firstOpenedAt: string | null;
  createdAt: string;
}

export interface InvitationPreview {
  organizationName: string;
  status: InvitationStatus;
  expiresAt: string;
}

export interface TaskGroup {
  id: string;
  organizationId: string;
  name: string | null;
  isDefault: boolean;
}

export interface DeliveryRequest {
  id: string;
  organizationId: string;
  taskGroupId: string;
  title: string;
  description: string;
  status: DeliveryStatus;
  currentVersionId: string;
  publishedVersionId: string;
  lockVersion: number;
  userId: string;
  createdAt: string;
  updatedAt: string;
  openChange: OpenChangeSummary | null;
}

export interface OpenChangeSummary {
  id: string;
  status: Extract<ChangeStatus, 'waiting_review' | 'changes_requested'>;
  userConfirmed: boolean;
  adminConfirmed: boolean;
  updatedAt: string;
}

export interface DeveloperProfile {
  id: string;
  name: string;
  initials: string;
  role: string;
  avatarUri: string | null;
  bio: string;
  technologyStack: string;
  strengths: string;
}

export interface TaskNode {
  ref: string;
  title: string;
  description: string;
  estimatedMinutes: number | null;
  estimateSource: 'manual' | 'ai' | null;
  commentCount: number;
}

export interface TaskExecution {
  nodeRef: string;
  status: TaskStatus;
  priority: Priority;
  plannedStartAt: string | null;
  assigneeIds: string[];
  updatedAt: string;
}

export interface TaskGraph {
  requestId: string;
  publishedVersionId: string;
  nodes: TaskNode[];
  edges: Array<{ ref: string; source: string; target: string }>;
  summary: { ref: string; title: string } | null;
}

export interface TaskGraphVersionTaskNode {
  ref: string;
  type: 'task';
  attributes: {
    title: string;
    description: string;
    estimated_minutes: number | null;
    estimate_source: 'manual' | 'ai' | null;
  };
}

export interface TaskGraphVersionSummaryNode {
  ref: string;
  type: 'summary';
  attributes: { title: string };
}

export type TaskGraphVersionNode = TaskGraphVersionTaskNode | TaskGraphVersionSummaryNode;

export interface TaskGraphVersionPayload {
  schema_version: 'task-graph-version/v1';
  graph: {
    nodes: TaskGraphVersionNode[];
    edges: Array<{ ref: string; source: string; target: string }>;
  };
}

export interface TaskComment {
  id: string;
  requestId: string;
  nodeRef: string;
  developerProfileId: string;
  author: string;
  content: string;
  createdAt: string;
}

export interface DeliveryVersion {
  id: string;
  requestId: string;
  name: string;
  description: string;
  createdBy: 'user' | 'admin' | 'agent' | 'system';
  createdAt: string;
  /** 来自版本列表的摘要没有任务图负载，此时两项均为 null。 */
  nodeCount: number | null;
  versionPayload: TaskGraphVersionPayload | null;
}

export interface LoadedDeliveryVersion extends DeliveryVersion {
  nodeCount: number;
  versionPayload: TaskGraphVersionPayload;
}

export function isLoadedVersion(version: DeliveryVersion): version is LoadedDeliveryVersion {
  return version.versionPayload !== null && version.nodeCount !== null;
}

export interface DeliveryChange {
  id: string;
  requestId: string;
  baselineVersionId: string;
  candidateVersionId: string;
  status: ChangeStatus;
  userConfirmed: boolean;
  adminConfirmed: boolean;
  feedback: string | null;
  lockVersion: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewDiff {
  added: Array<{ ref: string; title: string; estimate: string }>;
  updated: Array<{ ref: string; before: string; after: string }>;
  removed: Array<{ ref: string; title: string }>;
  graph: TaskGraphVersionDiff;
}

export interface TaskGraphVersionDiff {
  nodes: {
    added: TaskGraphVersionNode[];
    removed: TaskGraphVersionNode[];
    updated: Array<{ before: TaskGraphVersionNode; after: TaskGraphVersionNode }>;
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

export interface CreateRequestInput {
  title: string;
  description: string;
  taskGroupId: string;
}

export function formatDuration(minutes: number | null, pendingLabel = '—'): string {
  if (minutes === null) return pendingLabel;
  if (minutes <= 60) return `${minutes} MIN`;
  if (minutes <= 24 * 60) return `${(minutes / 60).toFixed(1)} HOUR`;
  return `${(minutes / (24 * 60)).toFixed(1)} DAY`;
}

export function formatDateTime(value: string, locale = 'zh-CN'): string {
  return new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));
}

