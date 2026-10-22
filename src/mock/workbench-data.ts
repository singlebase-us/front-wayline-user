import type {
  DeliveryChange,
  DeliveryRequest,
  DeliveryVersion,
  DeveloperProfile,
  Organization,
  ReviewDiff,
  TaskComment,
  TaskExecution,
  TaskGraph,
  TaskGraphVersionPayload,
  TaskGroup,
} from '@/domain/workbench';

export const mockOrganizations: Organization[] = [
  { id: 'org-northstar', ownerHubUserId: 'user-alice', name: 'Northstar Studio', status: 'active', currentUserRole: 'owner' },
  { id: 'org-signal', ownerHubUserId: 'user-chen', name: 'Signal Foundry', status: 'active', currentUserRole: 'collaborator' },
];

export const mockGroups: TaskGroup[] = [
  { id: 'group-default', organizationId: 'org-northstar', name: null, isDefault: true },
  { id: 'group-growth', organizationId: 'org-northstar', name: '增长实验', isDefault: false },
  { id: 'group-platform', organizationId: 'org-northstar', name: '平台维护', isDefault: false },
  { id: 'group-signal-default', organizationId: 'org-signal', name: null, isDefault: true },
];

export const mockRequests: DeliveryRequest[] = [
  {
    id: 'request-checkout', organizationId: 'org-northstar', taskGroupId: 'group-growth',
    title: '重构订阅结账与发票流程', description: '把结账、支付结果确认与发票申请拆成清晰步骤，并补齐失败恢复路径。',
    status: 'developing', currentVersionId: 'version-v4', publishedVersionId: 'version-v3', lockVersion: 4,
    userId: 'user-alice', createdAt: '2026-10-14T02:30:00.000Z', updatedAt: '2026-10-22T06:42:00.000Z',
    openChange: { id: 'change-v4', status: 'waiting_review', userConfirmed: false, adminConfirmed: true, updatedAt: '2026-10-22T06:36:00.000Z' },
  },
  {
    id: 'request-audit', organizationId: 'org-northstar', taskGroupId: 'group-platform',
    title: '生产环境安全基线审计', description: '检查权限、密钥、日志和备份策略，输出可执行的修复清单。',
    status: 'planning', currentVersionId: 'version-audit-v2', publishedVersionId: 'version-audit-v1', lockVersion: 2,
    userId: 'user-alice', createdAt: '2026-10-20T09:00:00.000Z', updatedAt: '2026-10-22T03:18:00.000Z',
    openChange: null,
  },
  {
    id: 'request-metrics', organizationId: 'org-northstar', taskGroupId: 'group-default',
    title: '补齐核心业务监控指标', description: '为注册、支付和任务执行链路增加可观测性。',
    status: 'planning', currentVersionId: 'version-metrics-v1', publishedVersionId: 'version-metrics-v1', lockVersion: 0,
    userId: 'user-alice', createdAt: '2026-10-21T08:12:00.000Z', updatedAt: '2026-10-21T08:12:00.000Z',
    openChange: null,
  },
  {
    id: 'request-upload', organizationId: 'org-northstar', taskGroupId: 'group-platform',
    title: '大文件上传稳定性修复', description: '修复弱网下分片重试导致文件损坏的问题。',
    status: 'completed', currentVersionId: 'version-upload-v2', publishedVersionId: 'version-upload-v2', lockVersion: 3,
    userId: 'user-alice', createdAt: '2026-10-02T02:30:00.000Z', updatedAt: '2026-10-18T11:06:00.000Z',
    openChange: null,
  },
  {
    id: 'request-signal', organizationId: 'org-signal', taskGroupId: 'group-signal-default',
    title: 'Webhook 重试策略', description: '为合作方 Webhook 增加指数退避与失败可见性。',
    status: 'developing', currentVersionId: 'version-signal-v1', publishedVersionId: 'version-signal-v1', lockVersion: 1,
    userId: 'user-alice', createdAt: '2026-10-18T02:30:00.000Z', updatedAt: '2026-10-21T11:06:00.000Z',
    openChange: null,
  },
];

export const mockDevelopers: DeveloperProfile[] = [
  { id: 'dev-lin', name: 'Lin', initials: 'LN', role: 'Backend / Infra', avatarUri: null, bio: 'Builds reliable distributed services and delivery infrastructure.', technologyStack: 'Go · PostgreSQL · Kubernetes · OpenTelemetry', strengths: 'System boundaries, reliability, and incident recovery' },
  { id: 'dev-mira', name: 'Mira', initials: 'MR', role: 'Product Engineer', avatarUri: null, bio: 'Turns complex product workflows into accessible, production-ready experiences.', technologyStack: 'TypeScript · React · Design systems · Playwright', strengths: 'Product thinking, interaction design, and frontend architecture' },
  { id: 'dev-hao', name: 'Hao', initials: 'HO', role: 'Security Engineer', avatarUri: null, bio: 'Designs secure delivery paths across identity, secrets, and cloud infrastructure.', technologyStack: 'IAM · Cloud security · Threat modeling · SIEM', strengths: 'Security reviews, risk prioritization, and remediation planning' },
];

export const mockGraphs: TaskGraph[] = [
  {
    requestId: 'request-checkout', publishedVersionId: 'version-v3',
    nodes: [
      { ref: 'n_contract', title: '梳理支付状态契约', description: '统一支付、退款与发票状态，并定义可恢复的失败边界。', estimatedMinutes: 180, estimateSource: 'ai', commentCount: 2 },
      { ref: 'n_backend', title: '实现结账编排接口', description: '实现幂等下单、支付结果确认和异常补偿。', estimatedMinutes: 480, estimateSource: 'manual', commentCount: 1 },
      { ref: 'n_frontend', title: '重做结账交互', description: '按步骤展示订单确认、支付与发票信息。', estimatedMinutes: 360, estimateSource: 'ai', commentCount: 3 },
      { ref: 'n_observe', title: '增加支付链路观测', description: '补齐关键日志、指标与失败告警。', estimatedMinutes: 240, estimateSource: 'manual', commentCount: 0 },
    ],
    edges: [
      { ref: 'e1', source: 'n_contract', target: 'n_backend' }, { ref: 'e2', source: 'n_contract', target: 'n_frontend' },
      { ref: 'e3', source: 'n_backend', target: 'n_observe' }, { ref: 'e4', source: 'n_frontend', target: 'n_observe' },
      { ref: 'e5', source: 'n_observe', target: 'summary' },
    ],
    summary: { ref: 'summary', title: '结账与发票流程交付' },
  },
];

export const mockExecutions: TaskExecution[] = [
  { nodeRef: 'n_contract', status: 'completed', priority: 'high', plannedStartAt: '2026-10-16T01:00:00.000Z', assigneeIds: ['dev-lin'], updatedAt: '2026-10-18T08:20:00.000Z' },
  { nodeRef: 'n_backend', status: 'implementing', priority: 'urgent', plannedStartAt: '2026-10-19T01:00:00.000Z', assigneeIds: ['dev-lin', 'dev-hao'], updatedAt: '2026-10-22T06:42:00.000Z' },
  { nodeRef: 'n_frontend', status: 'implementing', priority: 'high', plannedStartAt: '2026-10-20T01:00:00.000Z', assigneeIds: ['dev-mira'], updatedAt: '2026-10-22T05:11:00.000Z' },
  { nodeRef: 'n_observe', status: 'not_started', priority: 'medium', plannedStartAt: '2026-10-24T01:00:00.000Z', assigneeIds: ['dev-hao'], updatedAt: '2026-10-20T04:30:00.000Z' },
];

export const mockComments: TaskComment[] = [
  { id: 'comment-1', requestId: 'request-checkout', nodeRef: 'n_contract', developerProfileId: 'dev-lin', author: 'Lin', content: '退款状态需要覆盖部分退款，我们目前已有两个客户在使用。', createdAt: '2026-10-16T03:20:00.000Z' },
  { id: 'comment-2', requestId: 'request-checkout', nodeRef: 'n_contract', developerProfileId: 'dev-lin', author: 'Lin', content: '收到，状态契约会保留 refunded_amount 并支持多次退款记录。', createdAt: '2026-10-16T05:45:00.000Z' },
  { id: 'comment-3', requestId: 'request-checkout', nodeRef: 'n_frontend', developerProfileId: 'dev-mira', author: 'Mira', content: '移动端请优先保证付款结果页能完整显示发票抬头。', createdAt: '2026-10-21T07:12:00.000Z' },
];

const checkoutV3: TaskGraphVersionPayload = {
  schema_version: 'task-graph-version/v1',
  graph: {
    nodes: [
      { ref: 'n_contract', type: 'task', attributes: { title: '梳理支付状态契约', description: '统一支付、退款与发票状态，并定义可恢复的失败边界。', estimated_minutes: 180, estimate_source: 'ai' } },
      { ref: 'n_backend', type: 'task', attributes: { title: '实现结账编排接口', description: '实现幂等下单、支付结果确认和异常补偿。', estimated_minutes: 480, estimate_source: 'manual' } },
      { ref: 'n_frontend', type: 'task', attributes: { title: '重做结账交互', description: '按步骤展示订单确认、支付与发票信息。', estimated_minutes: 360, estimate_source: 'ai' } },
      { ref: 'n_observe', type: 'task', attributes: { title: '增加支付链路观测', description: '补齐关键日志、指标与失败告警。', estimated_minutes: 240, estimate_source: 'manual' } },
      { ref: 'summary', type: 'summary', attributes: { title: '结账与发票流程交付' } },
    ],
    edges: [
      { ref: 'e1', source: 'n_contract', target: 'n_backend' },
      { ref: 'e2', source: 'n_contract', target: 'n_frontend' },
      { ref: 'e3', source: 'n_backend', target: 'n_observe' },
      { ref: 'e4', source: 'n_frontend', target: 'n_observe' },
      { ref: 'e5', source: 'n_observe', target: 'summary' },
    ],
  },
};

const checkoutV4: TaskGraphVersionPayload = {
  schema_version: 'task-graph-version/v1',
  graph: {
    nodes: [
      ...checkoutV3.graph.nodes.map((node) => node.ref === 'n_frontend' && node.type === 'task' ? {
        ...node,
        attributes: { ...node.attributes, description: '完成响应式结账、支付结果与发票抬头展示。' },
      } : node),
      { ref: 'n_mobile', type: 'task', attributes: { title: '移动端验收与弱网恢复', description: '验证移动端付款结果页，并覆盖弱网恢复路径。', estimated_minutes: 180, estimate_source: 'ai' } },
    ],
    edges: [
      ...checkoutV3.graph.edges,
      { ref: 'e6', source: 'n_mobile', target: 'n_observe' },
    ],
  },
};

const checkoutV2: TaskGraphVersionPayload = {
  ...checkoutV3,
  graph: {
    nodes: checkoutV3.graph.nodes.map((node) => ({ ...node, attributes: { ...node.attributes } })) as TaskGraphVersionPayload['graph']['nodes'],
    edges: checkoutV3.graph.edges.map((edge) => ({ ...edge })),
  },
};

export const mockVersions: DeliveryVersion[] = [
  { id: 'version-v4', requestId: 'request-checkout', name: '补充移动端验收项', description: '加入移动端结果页和弱网恢复说明。', createdBy: 'agent', createdAt: '2026-10-22T06:10:00.000Z', nodeCount: 5, versionPayload: checkoutV4 },
  { id: 'version-v3', requestId: 'request-checkout', name: '正式执行计划', description: '双方确认后的当前正式版本。', createdBy: 'admin', createdAt: '2026-10-19T04:30:00.000Z', nodeCount: 4, versionPayload: checkoutV3 },
  { id: 'version-v2', requestId: 'request-checkout', name: '支付拆分方案', description: '根据第一次反馈调整依赖关系。', createdBy: 'agent', createdAt: '2026-10-17T09:20:00.000Z', nodeCount: 4, versionPayload: checkoutV2 },
];

export const mockChanges: DeliveryChange[] = [
  { id: 'change-v4', requestId: 'request-checkout', baselineVersionId: 'version-v3', candidateVersionId: 'version-v4', status: 'waiting_review', userConfirmed: false, adminConfirmed: true, feedback: null, lockVersion: 2, createdById: 'dev-mira', createdAt: '2026-10-22T06:18:00.000Z', updatedAt: '2026-10-22T06:36:00.000Z' },
];

export const mockReviewDiff: ReviewDiff = {
  added: [{ ref: 'n_mobile', title: '移动端验收与弱网恢复', estimate: '3h' }],
  updated: [{ ref: 'n_frontend', before: '完成桌面端结账与支付结果展示', after: '完成响应式结账、支付结果与发票抬头展示' }],
  removed: [],
  graph: {
    nodes: {
      added: [{ ref: 'n_mobile', type: 'task', attributes: { title: '移动端验收与弱网恢复', description: '验证移动端付款结果页，并覆盖弱网恢复路径。', estimated_minutes: 180, estimate_source: 'ai' } }],
      removed: [],
      updated: [{
        before: { ref: 'n_frontend', type: 'task', attributes: { title: '前端结账体验', description: '完成桌面端结账与支付结果展示。', estimated_minutes: 300, estimate_source: 'manual' } },
        after: { ref: 'n_frontend', type: 'task', attributes: { title: '前端结账体验', description: '完成响应式结账、支付结果与发票抬头展示。', estimated_minutes: 300, estimate_source: 'manual' } },
      }],
    },
    edges: {
      added: [{ ref: 'e6', source: 'n_mobile', target: 'n_observe' }],
      removed: [],
      updated: [],
    },
  },
};

