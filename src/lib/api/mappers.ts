import type {
  DeliveryRequestChange as ApiDeliveryChange,
  DeliveryRequestVersion as ApiDeliveryVersion,
  DeliveryRequestVersionSummary as ApiDeliveryVersionSummary,
  DeliveryRequestVersionDiff,
  DeveloperProfile as ApiDeveloperProfile,
  HubUserIdentity,
  InvitationPreview as ApiInvitationPreview,
  Organization as ApiOrganization,
  OrganizationInvitation as ApiOrganizationInvitation,
  OrganizationMember as ApiOrganizationMember,
  TaskExecutionDocument,
  TaskGraphDocument,
  TaskGroup as ApiTaskGroup,
  TaskNodeCommentWithAuthor as ApiTaskNodeCommentWithAuthor,
  DeliveryRequest as ApiDeliveryRequest,
  DeliveryRequestListItem as ApiDeliveryRequestListItem,
  CursorPage,
  ServicePointAccount as ApiServicePointAccount,
  ServicePointDeduction as ApiServicePointDeduction,
  ServicePointLedgerEntry as ApiServicePointLedgerEntry,
  ServicePointUsage as ApiServicePointUsage,
} from './types';
import {
  formatDuration,
  type DeliveryChange,
  type DeliveryRequest,
  type DeliveryVersion,
  type LoadedDeliveryVersion,
  type DeveloperProfile,
  type HubUser,
  type InvitationPreview,
  type Organization,
  type OrganizationInvitation,
  type OrganizationMember,
  type ReviewDiff,
  type TaskExecution,
  type TaskGraph,
  type TaskGroup,
  type TaskComment,
} from '@/domain/workbench';
import type {
  CursorList,
  ServicePointAccount,
  ServicePointDeduction,
  ServicePointEntry,
  ServicePointUsage,
} from '@/domain/service-points';

export function mapHubUser(user: HubUserIdentity): HubUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.username,
    email: user.email,
    avatarUri: user.avatar_uri,
    contactInfo: user.contact_info,
  };
}

export function mapOrganization(organization: ApiOrganization): Organization {
  return {
    id: organization.id,
    ownerHubUserId: organization.owner_hub_user_id,
    name: organization.name,
    status: organization.status,
    currentUserRole: organization.current_user_role,
  };
}

export function mapOrganizationMember(member: ApiOrganizationMember): OrganizationMember {
  return {
    membershipId: member.membership_id,
    hubUserId: member.hub_user_id,
    username: member.username,
    role: member.role,
    joinedAt: member.joined_at,
  };
}

export function mapOrganizationInvitation(invitation: ApiOrganizationInvitation): OrganizationInvitation {
  return {
    id: invitation.id,
    maskedEmail: invitation.email,
    status: invitation.status,
    deliveryStatus: invitation.delivery_status,
    invitedByHubUserId: invitation.invited_by_hub_user_id,
    invitedByUsername: invitation.invited_by_username,
    acceptedByUsername: invitation.accepted_by_username,
    expiresAt: invitation.expires_at,
    sentAt: invitation.sent_at,
    firstOpenedAt: invitation.first_opened_at,
    createdAt: invitation.created_at,
  };
}

export function mapInvitationPreview(preview: ApiInvitationPreview): InvitationPreview {
  return {
    organizationName: preview.organization_name,
    status: preview.status,
    expiresAt: preview.expires_at,
  };
}

export function mapTaskGroup(group: ApiTaskGroup): TaskGroup {
  return {
    id: group.id,
    organizationId: group.organization_id,
    name: group.name,
    isDefault: group.is_default,
  };
}

export function mapDeliveryRequest(request: ApiDeliveryRequest): DeliveryRequest {
  return {
    id: request.id,
    organizationId: request.organization_id,
    taskGroupId: request.task_group_id,
    title: request.title,
    description: request.description,
    status: request.status,
    currentVersionId: request.current_version_id,
    publishedVersionId: request.published_version_id,
    lockVersion: request.lock_version,
    userId: request.user_id,
    createdAt: request.created_at,
    updatedAt: request.updated_at,
    openChange: null,
  };
}

export function mapDeliveryRequestListItem(request: ApiDeliveryRequestListItem): DeliveryRequest {
  return {
    ...mapDeliveryRequest(request),
    openChange: request.open_change ? {
      id: request.open_change.id,
      status: request.open_change.status,
      userConfirmed: request.open_change.user_confirmed,
      adminConfirmed: request.open_change.admin_confirmed,
      updatedAt: request.open_change.updated_at,
    } : null,
  };
}

function initials(name: string): string {
  return name.trim().split(/\s+/u).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase();
}

export function mapDeveloperProfile(profile: ApiDeveloperProfile): DeveloperProfile {
  return {
    id: profile.id,
    name: profile.name,
    initials: initials(profile.name),
    role: profile.technology_stack.split(/[·,，]/u)[0]?.trim() || 'Developer',
    avatarUri: profile.avatar_uri,
    bio: profile.bio,
    technologyStack: profile.technology_stack,
    strengths: profile.strengths,
  };
}

export function mapTaskComments(
  comments: ApiTaskNodeCommentWithAuthor[],
  requestId: string,
): TaskComment[] {
  return comments.map((comment) => ({
    id: comment.id,
    requestId,
    nodeRef: comment.node_ref,
    developerProfileId: comment.developer_profile_id ?? '',
    // Customer replies may come back without a developer profile.
    author: comment.developer_profile?.name ?? '',
    content: comment.content,
    createdAt: comment.created_at,
  }));
}

export function mapTaskGraph(document: TaskGraphDocument): TaskGraph {
  const summary = document.nodes.find((node) => node.type === 'summary');
  return {
    requestId: document.graph_id,
    publishedVersionId: document.published_version_id,
    nodes: document.nodes.filter((node) => node.type === 'task').map((node) => ({
      ref: node.ref,
      title: node.attributes.title,
      description: node.attributes.description,
      estimatedMinutes: node.attributes.estimated_minutes,
      estimateSource: node.attributes.estimate_source,
      commentCount: node.metadata.comment_count,
    })),
    edges: document.edges.map(({ ref, source, target }) => ({ ref, source, target })),
    summary: summary ? {
      ref: summary.ref,
      title: summary.attributes.title,
    } : null,
  };
}

export function mapTaskExecutions(document: TaskExecutionDocument): TaskExecution[] {
  return document.nodes.map((node) => ({
    nodeRef: node.node_ref,
    status: node.status,
    priority: node.priority,
    plannedStartAt: node.planned_start_at,
    assigneeIds: node.assignee_developer_profile_ids,
    updatedAt: node.updated_at,
  }));
}

export function mapDeliveryVersion(version: ApiDeliveryVersion): LoadedDeliveryVersion;
export function mapDeliveryVersion(version: ApiDeliveryVersion | ApiDeliveryVersionSummary): DeliveryVersion;
export function mapDeliveryVersion(version: ApiDeliveryVersion | ApiDeliveryVersionSummary): DeliveryVersion {
  const payload = 'version_payload' in version ? version.version_payload : null;
  return {
    id: version.id,
    requestId: version.delivery_request_id,
    name: version.name ?? '',
    description: version.description ?? '',
    createdBy: version.created_by_type,
    createdAt: version.created_at,
    nodeCount: payload ? payload.graph.nodes.filter((node) => node.type === 'task').length : null,
    versionPayload: payload,
  };
}

export function mapDeliveryChange(change: ApiDeliveryChange): DeliveryChange {
  return {
    id: change.id,
    requestId: change.delivery_request_id,
    baselineVersionId: change.baseline_version_id,
    candidateVersionId: change.candidate_version_id,
    status: change.status,
    userConfirmed: change.user_confirmed_version_id === change.candidate_version_id,
    adminConfirmed: change.admin_confirmed_version_id === change.candidate_version_id,
    feedback: change.feedback,
    lockVersion: change.lock_version,
    createdById: change.created_by_id,
    createdAt: change.created_at,
    updatedAt: change.updated_at,
  };
}

function nodeTitle(node: DeliveryRequestVersionDiff['nodes']['added'][number]): string {
  return node.attributes.title;
}

export function mapReviewDiff(diff: DeliveryRequestVersionDiff): ReviewDiff {
  return {
    added: diff.nodes.added.map((node) => ({
      ref: node.ref,
      title: nodeTitle(node),
      estimate: node.type === 'task' && node.attributes.estimated_minutes !== null
        ? formatDuration(node.attributes.estimated_minutes)
        : '—',
    })),
    updated: diff.nodes.updated.map(({ before, after }) => ({
      ref: after.ref,
      before: nodeTitle(before),
      after: nodeTitle(after),
    })),
    removed: diff.nodes.removed.map((node) => ({ ref: node.ref, title: nodeTitle(node) })),
    graph: {
      nodes: {
        added: diff.nodes.added,
        removed: diff.nodes.removed,
        updated: diff.nodes.updated,
      },
      edges: {
        added: diff.edges.added,
        removed: diff.edges.removed,
        updated: diff.edges.updated,
      },
    },
  };
}

export function mapCursorPage<T, U>(page: CursorPage<T>, mapItem: (item: T) => U): CursorList<U> {
  return { items: page.items.map(mapItem), nextCursor: page.next_cursor };
}

export function mapServicePointAccount(account: ApiServicePointAccount): ServicePointAccount {
  return {
    organizationId: account.organization_id,
    balancePoints: account.balance_points,
    updatedAt: account.updated_at,
  };
}

export function mapServicePointEntry(entry: ApiServicePointLedgerEntry): ServicePointEntry {
  return {
    id: entry.id,
    kind: entry.kind,
    points: entry.points,
    requestId: entry.delivery_request_id,
    nodeRef: entry.node_ref,
    workMinutes: entry.work_minutes,
    rate: entry.rate_type !== null && entry.multiplier_bp !== null
      ? { type: entry.rate_type, multiplierBp: entry.multiplier_bp }
      : null,
    note: entry.note,
    createdAt: entry.created_at,
  };
}

export function mapServicePointDeduction(deduction: ApiServicePointDeduction): ServicePointDeduction {
  return {
    id: deduction.id,
    requestId: deduction.delivery_request_id,
    nodeRef: deduction.node_ref,
    workMinutes: deduction.work_minutes,
    rate: { type: deduction.rate_type, multiplierBp: deduction.multiplier_bp },
    // 扣费记录沿用流水的带符号点数（扣除为负）；页面统一展示为"扣掉了多少点"。
    chargedPoints: Math.abs(deduction.points),
    note: deduction.note,
    createdAt: deduction.created_at,
  };
}

export function mapServicePointUsage(usage: ApiServicePointUsage): ServicePointUsage {
  const nodes = usage.nodes.map((node) => ({
    nodeRef: node.node_ref,
    estimatedMinutes: node.estimated_minutes,
    deductedMinutes: node.deducted_minutes,
    remainingMinutes: node.remaining_minutes,
    deductedPoints: node.deducted_points,
    deductible: node.deductible,
    overEstimate: node.estimated_minutes !== null && node.deducted_minutes > node.estimated_minutes,
  }));
  const listedMinutes = nodes.reduce((sum, node) => sum + node.deductedMinutes, 0);
  return {
    requestId: usage.delivery_request_id,
    publishedVersionId: usage.published_version_id,
    nodes,
    totals: {
      estimatedMinutes: usage.totals.estimated_minutes,
      deductedMinutes: usage.totals.deducted_minutes,
      deductedPoints: usage.totals.deducted_points,
    },
    removedTaskMinutes: Math.max(0, usage.totals.deducted_minutes - listedMinutes),
  };
}
