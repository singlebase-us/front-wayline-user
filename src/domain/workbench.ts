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
  summary: { ref: string; title: string };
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
  nodeCount: number;
  versionPayload: TaskGraphVersionPayload;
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
}

export interface CreateRequestInput {
  title: string;
  description: string;
  taskGroupId: string;
}

export function formatDuration(minutes: number | null, pendingLabel = '—'): string {
  if (minutes === null) return pendingLabel;
  if (minutes < 60) return `${minutes}m`;
  const hours = minutes / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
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

