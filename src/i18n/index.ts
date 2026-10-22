import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

export const languageStorageKey = 'wayline-user-language';
export const supportedLanguages = ['zh-CN', 'en'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];
export const defaultLanguage: SupportedLanguage = 'en';

const zhCN = {
  language: { label: '切换语言', chinese: '中文', english: 'EN' },
  common: {
    cancel: '取消', close: '关闭', send: '发送', all: '全部', defaultGroup: '默认分组', taskGroup: '任务分组',
    current: '当前', published: '已发布', tasks: '任务', edges: '关联', nodes: '个任务', loading: '正在加载…', requestFailed: '操作失败，请稍后重试。',
    invalidInput: '请检查填写内容后重试。', signInFailed: '邮箱或密码不正确。', accountDisabled: '这个账号暂时无法使用，请联系 Wayline。',
    emailRegistered: '这个邮箱已经注册，可以直接登录。', forbidden: '你没有权限进行此操作。', notFound: '没有找到相关内容。',
    conflict: '内容已发生变化，请刷新后重试。', serviceUnavailable: '服务暂时不可用，请稍后重试。', oauthFailed: '登录没有完成，请重新尝试。', verifiedEmailRequired: '请先在登录平台完成邮箱验证。',
  },
  status: {
    planning: '规划中', developing: '开发中', completed: '已完成', not_started: '待开始', designing: '设计中',
    implementing: '实现中', waiting_review: '等待确认', changes_requested: '需要修改', applied: '已发布', withdrawn: '已撤回',
  },
  priority: { low: '低', medium: '中', high: '高', urgent: '紧急' },
  estimate: { pending: '待估算', ai: 'AI 估算', manual: '人工估算' },
  nav: {
    overview: '工作概览', requests: '交付需求', faq: '帮助与 FAQ', profile: '个人资料', organization: '组织设置', currentOrganization: '当前组织',
    newOrganization: '＋ 新建组织…', main: '主要导航', close: '关闭导航', closeBackdrop: '关闭导航遮罩', open: '打开导航',
    signOut: '退出登录', viewDelivery: '查看需求 →', helpCenter: '帮助中心 →', workspace: '工作空间',
  },
  authLayout: {
    aria: '产品介绍', headlineLine1: '看清每一次', headlineLine2: '交付的路径。',
    description: '从提出需求到确认交付，计划、进度和沟通始终清晰可见。', eyebrow: '交付全程可见',
    requestReceived: '需求已提交', planReady: '计划已准备', deliveryRunning: '交付进行中',
  },
  signIn: {
    eyebrow: '安全登录', title: '欢迎回来', description: '登录后查看需求进度、交付计划和待确认事项。', email: '邮箱', password: '密码',
    submitting: '正在登录…', submit: '登录 →', divider: '或使用', firstTime: '第一次使用 Wayline？',
    createAccount: '创建账号 →', demo: '请使用已注册的 Wayline 账号。', oauthUnavailable: '暂时无法使用这种登录方式。',
  },
  signUp: {
    eyebrow: '开始使用 Wayline', title: '创建账号', description: '创建账号，随时查看需求进度并确认交付计划。', displayName: '名称',
    email: '邮箱', password: '密码', confirmPassword: '确认密码', passwordHint: '密码长度为 8–32 个字符。',
    passwordMismatch: '两次输入的密码不一致。', submitting: '正在创建账号…', submit: '创建账号 →',
    existing: '已有账号？', back: '返回登录 →',
  },
  oauth: { title: '正在完成登录', description: '正在安全验证你的账号，请稍候…' },
  deviceAuth: {
    entry: {
      eyebrow: '连接命令行', title: '输入设备授权码', description: '在终端中运行 Wayline 登录命令，然后输入终端显示的一次性授权码。',
      checking: '正在核对授权请求', checkingDescription: '正在确认这次请求仍然有效，请稍候…', codeLabel: '设备授权码', codePlaceholder: 'ABCD-EFGH',
      codeHint: '授权码由 8 个字符组成，短横线可省略。', continue: '继续',
    },
    review: {
      eyebrow: '确认设备', title: '允许这台设备连接 Wayline？', description: '确认以下信息与你刚刚在终端发起的登录一致。',
      code: '授权码', matchCode: '应与终端中显示的授权码完全一致', application: '应用', device: '设备', requested: '发起时间', account: '账号',
      accessTitle: '允许后，Wayline CLI 可以', accessOrganizations: '查看你已有权限的组织和交付内容', accessDelivery: '代表你执行 Wayline CLI 支持的交付操作',
      accessBounded: '仅使用你当前已有的权限，不能扩大你的账号权限', safetyTitle: '不是你发起的？', safetyDescription: '请拒绝这次请求。Wayline 不会通过电话、邮件或聊天要求你批准陌生设备。',
      signedInAs: '当前登录账号', expiresIn: '{{time}} 后过期', expired: '授权码已过期',
    },
    actions: { approve: '允许并连接 →', approving: '正在连接…', deny: '拒绝', denying: '正在拒绝…', anotherCode: '输入其他授权码' },
    result: {
      approved: { eyebrow: '设备已连接', title: '授权成功', description: 'Wayline CLI 已可以使用你的账号权限。你可以关闭此页面并返回终端。', terminal: '返回终端继续' },
      denied: { eyebrow: '请求已拒绝', title: '设备未连接', description: '这次登录请求已被拒绝，没有向该设备授予权限。', terminal: '返回终端重新登录（如需要）' },
    },
    errors: {
      format: '请输入终端中显示的 8 位授权码。', unavailable: '这个授权码无效、已过期或已经使用。请在终端重新发起登录。',
      alreadyHandled: '这次请求已经处理，不能再次更改。请在终端查看结果。', decisionFailed: '暂时无法保存你的选择，请稍后重试。',
    },
    footer: { secure: '一次性授权码 · 限时有效', help: '只批准由你本人发起的登录' },
  },
  onboarding: {
    eyebrow: '开始设置', created: '协作空间已经准备好。', enter: '进入 Wayline →', title: '创建你的协作空间',
    description: '为你的团队创建一个空间，用来集中管理需求、计划和交付进度。',
    organizationName: '组织名称', placeholder: '例如：Northstar Studio', submit: '创建并进入 →',
  },
  createOrganization: {
    eyebrow: '新建协作空间', title: '新建组织', description: '为另一支团队或项目创建独立的需求与交付空间。',
    name: '组织名称', hint: '创建后会自动切换到新组织，并准备好默认任务分组。', placeholder: '例如：Northstar Studio',
    submit: '创建并切换 →', success: '已创建并切换到「{{name}}」',
  },
  overview: {
    eyebrow: '交付概览', greeting: '你好，{{name}}', description: '集中查看需求进度、近期更新和需要你确认的事项。', createRequest: '提交新需求',
    actionLabel: '需要你确认', actionTitle: '一份交付计划正在等待确认', actionDescription: '计划已经更新，请查看变更并确认是否符合你的预期。',
    summaryAria: '交付情况摘要', executing: '正在进行', visibleRequests: '项需求正在推进', planning: '正在规划', needsPlanning: '项需求正在制定计划',
    completed: '已经完成', loadedScope: '项需求已完成', recentLabel: '近期更新', recentRequests: '最近交付需求', viewAll: '查看全部 →',
    dataScopeLabel: '统计范围', dataScope: '以上数据统计自当前组织下的全部需求。',
  },
  requests: {
    eyebrow: '需求管理', title: '交付需求', description: '记录你希望完成的事项，并在一个地方跟进计划和进度。', create: '提交新需求', search: '搜索标题或描述',
    filterAria: '按状态筛选', groups: '任务分组', manageGroups: '管理分组', manageGroup: '管理分组「{{name}}」', newGroup: '新建分组', allRequests: '全部需求', listAria: '交付需求列表',
    columnRequest: '需求', columnStatus: '状态', columnGroup: '分组', columnUpdated: '更新时间', emptyTitle: '没有符合条件的需求',
    emptyDescription: '调整筛选条件，或发布一个新的交付需求。', loaded: '当前显示 {{count}} 项', created: '交付需求已创建',
    newRequestLabel: '提交新需求', dialogTitle: '提交交付需求', dialogDescription: '告诉我们你希望解决的问题、目标以及怎样算完成。',
    fieldTitle: '标题', titlePlaceholder: '一句话说明要完成什么', fieldDescription: '需求描述',
    descriptionHint: '建议包含背景、范围、约束和验收标准。', submit: '提交需求 →',
    groupDialogTitle: '管理任务分组', groupDialogDescription: '删除普通分组时，其中的需求会自动迁移到默认分组。',
    newGroupPlaceholder: '新分组名称', addGroup: '添加', deleteGroupAria: '删除 {{name}}', groupCreated: '分组已创建',
    groupRenamed: '分组已重命名', groupDeleted: '分组已删除，需求已移入默认分组', treeTitle: '任务分组与需求',
    dragGroup: '拖动分组「{{name}}」调整顺序', dragRequest: '拖动需求「{{name}}」移动分组', collapseGroup: '收起分组「{{name}}」', expandGroup: '展开分组「{{name}}」',
    dropGroupHint: '拖到此处移动需求', groupReordered: '分组顺序已更新', groupReorderedLocal: '顺序已临时调整，刷新页面后会恢复。', requestMoved: '需求已移动到目标分组', emptyGroup: '该分组还没有需求', noMatchingInGroup: '该分组没有符合筛选条件的需求', emptyTreeTitle: '还没有任务分组', emptyTreeDescription: '新建组织时会自动创建默认任务分组。',
    addRequestToGroup: '在「{{name}}」中添加需求', groupActionsDescription: '重命名或删除这个任务分组。', defaultGroupProtected: '默认分组由系统维护，不能重命名或删除。', groupName: '分组名称', renameGroup: '保存新名称', deleteGroup: '删除分组',
    newGroupLabel: '新建分组', createGroupTitle: '新建任务分组', createGroupDescription: '把相关需求整理在一起，查找和跟进会更方便。', deleteGroupTitle: '确认删除任务分组？', deleteGroupDescription: '「{{name}}」中的需求将移动到默认分组。此操作不能撤销。', confirmDeleteGroup: '确认删除',
  },
  requestDetail: {
    notFoundLabel: '需求未找到', publishedPlanLabel: '已发布计划', emptyGraphLabel: '计划准备中', nodeLabel: '任务',
    reference: '需求编号 {{id}}', untitledVersion: '未命名版本',
    commentAdded: '评论已添加', back: '返回交付需求', moved: '需求已移动', reviewTitle: '交付计划更新等待你的确认',
    reviewVersions: '当前计划有一份更新等待确认', review: '查看变更 →', progress: '整体进度',
    publishedVersion: '当前计划', structuralFact: '当前生效', workspace: '编辑中的计划', matchesPublished: '与当前计划一致',
    unpublished: '有尚未发布的修改', updated: '最近更新', graph: '任务计划', activity: '进度记录', versions: '历史版本',
    graphCounts: '{{tasks}} 个任务 · {{edges}} 个关联', graphHelp: '点击任务查看进度、负责人和沟通记录', selectedHelp: '橙色边框表示当前选中', graphLoading: '正在整理任务计划…',
    emptyGraphTitle: '交付计划正在准备中', emptyGraphDescription: '团队正在梳理需求，计划准备好后会在这里展示。',
    pendingSync: '待同步', status: '状态', priority: '优先级', estimate: '预计工时', plannedStart: '计划开始', unscheduled: '未安排',
    assignees: '负责人', unassigned: '尚未分配', comments: '沟通记录', noComments: '还没有沟通记录。', commentsReadonly: '这里展示交付团队在推进任务时留下的记录。', deliveryTeam: '交付团队', commentPlaceholder: '补充任务背景或验收细节…',
    send: '发送', noActivity: '暂无进度记录', waitingSync: '等待更新', executionStatus: '状态更新为「{{status}}」', queued: '任务尚未开始',
    current: '编辑中', published: '已发布', versionMeta: '{{count}} 个任务 · {{date}}',
    notFound: '没有找到这个交付需求', backToList: '返回需求列表 →', openEditor: '编辑任务计划', restore: '以此版本继续编辑', restored: '已根据历史记录创建新的编辑版本',
  },
  graphEditor: {
    requestLabel: '需求', nodeLabel: '任务', dependencyLabel: '任务关联', notFoundLabel: '计划未找到',
    back: '返回需求详情', title: '任务计划编辑器', description: '调整任务、先后关系和预计工时；实际进度与沟通记录由交付团队维护。',
    toolbar: '计划编辑工具栏', canvas: '任务计划画布', addTask: '添加任务', addTaskHint: '先添加任务，提交计划时会统一检查任务之间是否完整连通。', connect: '建立关联', cancelConnect: '取消关联', pickTarget: '选择下一项', autoLayout: '整理布局', fit: '显示全部', immersive: '全屏编辑', save: '保存草稿', submit: '提交确认',
    current: '编辑中', published: '已发布', candidate: '待确认', ready: '可以提交', draft: '可以保存草稿', validateOnSubmit: '提交时检查计划完整性', unsaved: '有未保存修改', leaseActive: '可以编辑', leaseRenewed: '编辑权限保留至 {{time}}', readOnlyLease: '仅查看', leaseRetry: '此计划正在其他页面编辑，{{time}} 后可重试', leaseOccupied: '此计划正在其他页面编辑，当前只能查看。', connectionNotice: '请选择这个任务完成后要进行的下一项；按 Esc 可取消。',
    summary: '最终目标', finalGoalLabel: '最终目标', task: '任务', summaryHint: '所有任务最终都指向这里', noRuntime: '暂无进度', notStarted: '尚未开始',
    execution: '任务进度', readOnly: '由交付团队维护', executionHelp: '状态、优先级、负责人和计划开始时间由交付团队更新，你可以在需求详情中查看沟通记录。',
    deleteNode: '删除任务', dependency: '任务关联', deleteEdge: '删除关联', selectTitle: '选择任务或关联', selectDescription: '点击画布中的任务或连线，在这里查看和编辑详细信息。', versionDetails: '本次修改说明',
    saved: '草稿已保存', submitted: '计划已提交确认', editUnavailable: '暂时无法编辑这份计划，你仍可以查看当前内容。', estimatePreview: '预计用时：{{duration}}',
    developerProfile: { open: '查看 {{name}} 的开发者资料', assigneeCount: '已分配 {{count}} 位负责人', unassigned: '未分配负责人', technologyStack: '技术栈', strengths: '专业优势' },
    fields: { title: '标题', description: '任务说明', estimate: '预计分钟数', estimateSource: '估算来源', versionName: '版本名称', versionNamePlaceholder: '例如：补充验收路径', versionDescription: '版本说明' },
    validation: { summaryCount: '计划必须且只能包含一个最终目标。', titleRequired: '每项任务都需要填写标题。', descriptionRequired: '任务「{{title}}」需要填写说明。', estimatePair: '预计工时与估算来源必须同时填写。', missingNode: '某个关联指向了不存在的任务。', selfConnection: '任务不能关联到自身。', duplicateConnection: '这个任务关联已经存在。', summaryOutgoing: '最终目标之后不能再安排其他任务。', taskWithoutPath: '每项任务最终都必须通向最终目标。', cycle: '任务之间不能形成循环关系。' },
    errors: { workspaceChanged: '计划已发生变化，请刷新后重试。', requestNotFound: '没有找到这个交付需求。', versionNotFound: '没有找到这个版本。', unknown: '操作失败，请重试。' },
  },
  review: {
    eyebrow: '计划确认', reference: '确认编号 {{id}}', youLabel: '你', changesLabel: '计划变更', notFound: '没有找到这条确认记录', backToList: '返回需求列表 →', feedbackSubmitted: '修改意见已提交', back: '返回需求详情', title: '确认交付计划变更',
    baseline: '当前计划', candidate: '更新后的计划', confirmed: '已确认', internalPending: '等待 Wayline 团队确认',
    decisionPending: '等待你的决定', changesTitle: '计划有哪些变化', added: '新增任务', updated: '调整任务', removed: '移除任务',
    estimateAdded: '预计用时 {{estimate}}，将加入更新后的计划。', acceptanceChanged: '任务内容调整', feedback: '修改意见',
    actionable: '请仔细查看本次计划更新后再做决定。', ended: '这次计划确认已经结束。', exactCandidate: '本次确认只适用于当前展示的计划，后续更新仍需再次确认。',
    withdraw: '撤回提交', requestChanges: '提出修改意见', confirm: '确认这份计划 →', confirmedToast: '计划已确认并发布',
    feedbackTitle: '提出修改意见', feedbackDescription: '请说明需要调整的内容。提交后，更新后的计划需要双方重新确认。', submitFeedback: '提交意见 →',
    timestamps: '创建于 {{created}} · 最近更新 {{updated}}',
  },
  profile: {
    eyebrow: '账号设置', title: '个人资料', description: '更新你的名称、头像和常用联系方式。', saved: '个人资料已保存', updateUnavailable: '暂时无法更新个人资料，请稍后重试。', avatarTooLarge: '头像不能超过 10 MB',
    identity: '基本信息', identityDescription: '名称和头像可随时修改，邮箱暂不支持修改。', avatarAlt: '头像预览', chooseAvatar: '选择头像',
    avatarHint: 'JPEG / PNG / WebP，最大 10 MB', displayName: '名称', displayNameHint: '会显示在导航和计划确认记录中。', email: '邮箱', contact: '联系方式',
    contactDescription: '方便交付团队在需要确认问题时及时联系你。', phone: '手机号码', phoneHint: '请包含国家或地区代码，例如 +8613800138000',
    mockSave: '修改会同步到你的 Wayline 账号。', submit: '保存资料 →',
  },
  organization: {
    eyebrow: '协作空间设置', title: '组织设置', description: '管理当前协作空间的名称和基本信息。', new: '新建组织', saved: '组织名称已更新', basics: '基础信息',
    basicsDescription: '组织名称会显示在导航和交付记录中。', name: '组织名称', role: '你的角色', ownerRole: '所有者',
    collaboratorRole: '协作者', save: '保存组织 →', statusAndAccess: '状态与权限', statusDescription: '查看这个协作空间是否可用，以及你可以管理哪些内容。',
    status: '组织状态', active: '正常使用', suspended: '已暂停', archived: '已归档', yourAccess: '你的权限', ownerAccess: '可以管理组织设置', collaboratorAccess: '可以查看和参与协作', boundary: '组织编号', owner: '所有者编号', guardrailLabel: '功能说明',
    guardrail: '成员邀请、权限调整和所有者转让功能将陆续开放。',
  },
  faq: {
    eyebrow: '帮助中心', title: '计划确认与版本说明', description: '了解一次计划修改如何经过双方确认，成为当前正式计划。',
    calloutTitle: '正式发布的是交付计划，不代表软件已经上线',
    calloutDescription: '双方确认后，这份任务计划会成为当前正式版本，作为后续执行和进度展示的依据。这不表示所有任务已经完成，也不代表软件已经部署到生产环境。',
    flowEyebrow: '确认流程', flowTitle: '一次计划更新如何正式生效',
    flow: {
      edit: { title: '编辑并保存版本', description: '自由调整任务与先后关系。每次保存都会留下一个不可修改的计划快照，但不会影响当前正式计划。' },
      submit: { title: '提交计划确认', description: '选择一个具体版本作为本次更新。确认期间看到的变化始终以这个版本为准。' },
      confirm: { title: '双方确认同一版本', description: '你和 Wayline 团队都需要明确确认同一个版本；仅仅提交计划不会自动完成确认。' },
      publish: { title: '成为当前正式计划', description: '双方确认完成后，该版本正式生效。之前的正式计划仍会保留在历史记录中。' },
    },
    questionsEyebrow: '常见问题', questionsTitle: '关于版本、确认与正式发布',
    questions: {
      version: { question: '什么是任务计划版本？', answer: '任务计划版本是某一时刻任务、任务说明、预计工时和先后关系的完整快照。版本保存后不会被直接改写，因此你可以清楚追溯每一次计划调整。' },
      editingVsPublished: { question: '编辑中的计划和当前正式计划有什么区别？', answer: '编辑中的计划可以继续调整，也可以暂时不完整；当前正式计划是双方最近一次共同确认的版本。保存编辑内容不会直接替换当前正式计划。' },
      submission: { question: '提交计划确认后会发生什么？', answer: 'Wayline 会固定本次提交的具体版本，并展示它相对当前正式计划的变化。双方将围绕这一个版本进行确认或提出修改意见。' },
      doubleConfirmation: { question: '为什么需要双方确认？', answer: '计划会影响交付范围、任务顺序和预计投入。由你和 Wayline 团队分别确认，可以确保双方理解并同意的是同一份计划。' },
      submittedByMe: { question: '我提交的版本会自动视为我已确认吗？', answer: '不会。提交表示“请双方查看这个版本”，确认则表示“我同意这个版本成为正式计划”。这两个动作相互独立。' },
      newVersionDuringReview: { question: '确认期间还能继续编辑计划吗？', answer: '可以。你仍然可以保存新的计划版本，但正在确认的版本不会因此改变。只有重新提交新的版本，确认内容才会更新。' },
      changesRequested: { question: '提出修改意见后，计划会正式发布吗？', answer: '不会。提出修改意见后，本次更新会等待调整。编辑并重新提交新版本后，双方需要重新确认。' },
      replacement: { question: '如果确认中的版本被替换，会保留原来的确认吗？', answer: '不会。确认只对当时看到的准确版本有效。换成新版本后，之前的确认会失效，双方需要根据新的变化再次确认。' },
      releaseMeaning: { question: '任务版本正式发布，是否等于产品已经发版上线？', answer: '不等于。这里的正式发布表示任务计划已成为双方认可的执行依据。具体的软件发布、部署和上线仍属于计划中的交付工作，并以相关任务进度为准。' },
      restore: { question: '恢复历史版本会立即替换正式计划吗？', answer: '不会。恢复历史记录会基于它创建一个新的编辑版本，不会改写历史，也不会直接替换当前正式计划。它仍需提交并经过双方确认后才能正式生效。' },
    },
    principleLabel: '核心原则', principleTitle: '保存留下记录，确认建立共识，发布确定执行依据。',
    principleDescription: '任何未经过双方确认的新版本，都不会静默替换当前正式计划。',
  },
  notFound: { title: '这个页面暂时无法访问', description: '你可以返回工作概览，继续查看交付进度。', back: '返回概览 →' },
  mock: {
    groups: { 'group-growth': '增长实验', 'group-platform': '平台维护' },
    requests: {
      'request-checkout': { title: '重构订阅结账与发票流程', description: '把结账、支付结果确认与发票申请拆成清晰步骤，并补齐失败恢复路径。' },
      'request-audit': { title: '生产环境安全基线审计', description: '检查权限、密钥、日志和备份策略，输出可执行的修复清单。' },
      'request-metrics': { title: '补齐核心业务监控指标', description: '为注册、支付和任务执行链路增加可观测性。' },
      'request-upload': { title: '大文件上传稳定性修复', description: '修复弱网下分片重试导致文件损坏的问题。' },
      'request-signal': { title: 'Webhook 重试策略', description: '为合作方 Webhook 增加指数退避与失败可见性。' },
    },
    nodes: {
      n_contract: { title: '梳理支付状态契约', description: '统一支付、退款与发票状态，并定义可恢复的失败边界。' },
      n_backend: { title: '实现结账编排接口', description: '实现幂等下单、支付结果确认和异常补偿。' },
      n_frontend: { title: '重做结账交互', description: '按步骤展示订单确认、支付与发票信息。' },
      n_observe: { title: '增加支付链路观测', description: '补齐关键日志、指标与失败告警。' },
    },
    summary: { summary: '结账与发票流程交付' },
    developers: {
      'dev-lin': { bio: '专注于构建可靠的分布式服务与交付基础设施。', technologyStack: 'Go · PostgreSQL · Kubernetes · OpenTelemetry', strengths: '系统边界、可靠性与故障恢复' },
      'dev-mira': { bio: '擅长把复杂产品流程转化为易用且可投入生产的体验。', technologyStack: 'TypeScript · React · 设计系统 · Playwright', strengths: '产品思维、交互设计与前端架构' },
      'dev-hao': { bio: '负责身份、密钥和云基础设施等安全交付路径的设计。', technologyStack: 'IAM · 云安全 · 威胁建模 · SIEM', strengths: '安全评审、风险排序与修复规划' },
    },
    comments: {
      'comment-1': '退款状态需要覆盖部分退款，我们目前已有两个客户在使用。',
      'comment-2': '收到，状态契约会保留 refunded_amount 并支持多次退款记录。',
      'comment-3': '移动端请优先保证付款结果页能完整显示发票抬头。',
    },
    versions: {
      'version-v4': { name: '补充移动端验收项', description: '加入移动端结果页和弱网恢复说明。' },
      'version-v3': { name: '正式执行计划', description: '双方确认后的当前正式版本。' },
      'version-v2': { name: '支付拆分方案', description: '根据第一次反馈调整依赖关系。' },
    },
    diff: {
      n_mobile: { title: '移动端验收与弱网恢复' },
      n_frontend: { before: '完成桌面端结账与支付结果展示', after: '完成响应式结账、支付结果与发票抬头展示' },
    },
  },
};

const en = {
  language: { label: 'Switch language', chinese: '中文', english: 'EN' },
  common: {
    cancel: 'Cancel', close: 'Close', send: 'Send', all: 'All', defaultGroup: 'Default group', taskGroup: 'Task group',
    current: 'Current', published: 'Published', tasks: 'tasks', edges: 'connections', nodes: 'tasks', loading: 'Loading…', requestFailed: 'Something went wrong. Please try again.',
    invalidInput: 'Check the information you entered and try again.', signInFailed: 'The email or password is incorrect.', accountDisabled: 'This account is currently unavailable. Please contact Wayline.',
    emailRegistered: 'An account already exists for this email. Try signing in instead.', forbidden: 'You do not have permission to do that.', notFound: 'We could not find what you were looking for.',
    conflict: 'This content has changed. Refresh the page and try again.', serviceUnavailable: 'The service is temporarily unavailable. Please try again later.', oauthFailed: 'Sign-in did not complete. Please try again.', verifiedEmailRequired: 'Verify your email with the sign-in provider before continuing.',
  },
  status: {
    planning: 'Planning', developing: 'In development', completed: 'Completed', not_started: 'Not started', designing: 'Designing',
    implementing: 'Implementing', waiting_review: 'Awaiting review', changes_requested: 'Changes requested', applied: 'Published', withdrawn: 'Withdrawn',
  },
  priority: { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' },
  estimate: { pending: 'Pending estimate', ai: 'AI estimate', manual: 'Manual estimate' },
  nav: {
    overview: 'Overview', requests: 'Delivery requests', faq: 'Help & FAQ', profile: 'Profile', organization: 'Organization', currentOrganization: 'Current organization',
    newOrganization: '＋ New organization…', main: 'Primary navigation', close: 'Close navigation', closeBackdrop: 'Close navigation overlay', open: 'Open navigation',
    signOut: 'Sign out', viewDelivery: 'View requests →', helpCenter: 'Help center →', workspace: 'Workspace',
  },
  authLayout: {
    aria: 'Product introduction', headlineLine1: 'See every path', headlineLine2: 'to delivery.',
    description: 'From request to delivery, plans, progress, and decisions stay clear at every step.', eyebrow: 'Delivery, clearly visible',
    requestReceived: 'Request submitted', planReady: 'Plan ready', deliveryRunning: 'Delivery in progress',
  },
  signIn: {
    eyebrow: 'Secure sign in', title: 'Welcome back', description: 'Sign in to view progress, delivery plans, and items waiting for your confirmation.', email: 'Email', password: 'Password',
    submitting: 'Signing in…', submit: 'Sign in →', divider: 'or continue with', firstTime: 'New to Wayline?',
    createAccount: 'Create account →', demo: 'Use your registered Wayline account.', oauthUnavailable: 'This sign-in option is not available right now.',
  },
  signUp: {
    eyebrow: 'Get started with Wayline', title: 'Create account', description: 'Create an account to follow your requests and confirm delivery plans.', displayName: 'Name',
    email: 'Email', password: 'Password', confirmPassword: 'Confirm password', passwordHint: 'Use 8–32 characters.',
    passwordMismatch: 'The passwords do not match.', submitting: 'Creating account…', submit: 'Create account →',
    existing: 'Already have an account?', back: 'Back to sign in →',
  },
  oauth: { title: 'Completing sign in', description: 'Securely verifying your account. This will only take a moment…' },
  deviceAuth: {
    entry: {
      eyebrow: 'Connect the CLI', title: 'Enter your device code', description: 'Run the Wayline sign-in command in your terminal, then enter the one-time code shown there.',
      checking: 'Checking this request', checkingDescription: 'Making sure this request is still available. This will only take a moment…', codeLabel: 'Device code', codePlaceholder: 'ABCD-EFGH',
      codeHint: 'The code contains 8 characters. You can omit the dash.', continue: 'Continue',
    },
    review: {
      eyebrow: 'Confirm this device', title: 'Allow this device to connect to Wayline?', description: 'Check that these details match the sign-in you just started in your terminal.',
      code: 'Device code', matchCode: 'This must exactly match the code in your terminal', application: 'Application', device: 'Device', requested: 'Requested', account: 'Account',
      accessTitle: 'Wayline CLI will be able to', accessOrganizations: 'View organizations and delivery work you can already access', accessDelivery: 'Perform delivery actions supported by Wayline CLI on your behalf',
      accessBounded: 'Use only your existing permissions—it cannot expand your account access', safetyTitle: 'Didn’t start this request?', safetyDescription: 'Deny it. Wayline will never ask you by phone, email, or chat to approve an unfamiliar device.',
      signedInAs: 'Signed in as', expiresIn: 'Expires in {{time}}', expired: 'Code expired',
    },
    actions: { approve: 'Allow and connect →', approving: 'Connecting…', deny: 'Deny', denying: 'Denying…', anotherCode: 'Enter another code' },
    result: {
      approved: { eyebrow: 'Device connected', title: 'Authorization complete', description: 'Wayline CLI can now use your account permissions. You can close this page and return to your terminal.', terminal: 'Return to your terminal to continue' },
      denied: { eyebrow: 'Request denied', title: 'Device not connected', description: 'This sign-in request was denied. No access was granted to the device.', terminal: 'Return to your terminal to sign in again if needed' },
    },
    errors: {
      format: 'Enter the 8-character code shown in your terminal.', unavailable: 'This code is invalid, expired, or already used. Start sign-in again from your terminal.',
      alreadyHandled: 'This request has already been handled and cannot be changed. Check your terminal for the result.', decisionFailed: 'We could not save your choice. Please try again.',
    },
    footer: { secure: 'One-time code · Short-lived access', help: 'Only approve sign-ins you started yourself' },
  },
  onboarding: {
    eyebrow: 'Set up your workspace', created: 'Your workspace is ready.', enter: 'Enter Wayline →', title: 'Create your workspace',
    description: 'Create a space for your team to manage requests, plans, and delivery progress together.',
    organizationName: 'Organization name', placeholder: 'e.g. Northstar Studio', submit: 'Create and enter →',
  },
  createOrganization: {
    eyebrow: 'New workspace', title: 'New organization', description: 'Create a separate request and delivery space for another team or project.',
    name: 'Organization name', hint: 'Wayline will switch to the new organization and prepare a default task group.', placeholder: 'e.g. Northstar Studio',
    submit: 'Create and switch →', success: 'Created and switched to “{{name}}”',
  },
  overview: {
    eyebrow: 'Delivery overview', greeting: 'Welcome, {{name}}', description: 'See request progress, recent updates, and decisions that need your attention.', createRequest: 'Submit a request',
    actionLabel: 'Your confirmation needed', actionTitle: 'A delivery plan is ready for confirmation', actionDescription: 'The plan has been updated. Review the changes and confirm that they meet your expectations.',
    summaryAria: 'Delivery summary', executing: 'In progress', visibleRequests: 'requests moving forward', planning: 'In planning', needsPlanning: 'requests being planned',
    completed: 'Completed', loadedScope: 'requests completed', recentLabel: 'Recent updates', recentRequests: 'Recent delivery requests', viewAll: 'View all →',
    dataScopeLabel: 'Summary', dataScope: 'These totals include every request in the current organization.',
  },
  requests: {
    eyebrow: 'Request management', title: 'Delivery requests', description: 'Capture what you need and follow each plan and its progress in one place.', create: 'Submit a request', search: 'Search title or description',
    filterAria: 'Filter by status', groups: 'Task groups', manageGroups: 'Manage groups', manageGroup: 'Manage “{{name}}”', newGroup: 'New group', allRequests: 'All requests', listAria: 'Delivery request list',
    columnRequest: 'Request', columnStatus: 'Status', columnGroup: 'Group', columnUpdated: 'Updated', emptyTitle: 'No matching requests',
    emptyDescription: 'Change the filters or publish a new delivery request.', loaded: '{{count}} shown', created: 'Delivery request created',
    newRequestLabel: 'Submit a request', dialogTitle: 'Submit a delivery request', dialogDescription: 'Tell us what you want to solve, the outcome you need, and what success looks like.',
    fieldTitle: 'Title', titlePlaceholder: 'One sentence describing the outcome', fieldDescription: 'Request description',
    descriptionHint: 'Include context, scope, constraints, and acceptance criteria.', submit: 'Submit request →',
    groupDialogTitle: 'Manage task groups', groupDialogDescription: 'Deleting a custom group moves its requests into the default group.',
    newGroupPlaceholder: 'New group name', addGroup: 'Add', deleteGroupAria: 'Delete {{name}}', groupCreated: 'Group created',
    groupRenamed: 'Group renamed', groupDeleted: 'Group deleted; requests moved to the default group', treeTitle: 'Task groups and requests',
    dragGroup: 'Drag “{{name}}” to reorder', dragRequest: 'Drag “{{name}}” to another group', collapseGroup: 'Collapse “{{name}}”', expandGroup: 'Expand “{{name}}”',
    dropGroupHint: 'Drop here to move a request', groupReordered: 'Group order updated', groupReorderedLocal: 'Order changed for now and will reset after you refresh.', requestMoved: 'Request moved to the target group', emptyGroup: 'No requests in this group', noMatchingInGroup: 'No requests in this group match the filters', emptyTreeTitle: 'No task groups yet', emptyTreeDescription: 'A default task group is created with each organization.',
    addRequestToGroup: 'Add a request to “{{name}}”', groupActionsDescription: 'Rename or delete this task group.', defaultGroupProtected: 'The default group is managed by the system and cannot be renamed or deleted.', groupName: 'Group name', renameGroup: 'Save new name', deleteGroup: 'Delete group',
    newGroupLabel: 'New group', createGroupTitle: 'Create task group', createGroupDescription: 'Keep related requests together so they are easier to find and follow.', deleteGroupTitle: 'Delete this task group?', deleteGroupDescription: 'Requests in “{{name}}” will move to the default group. This cannot be undone.', confirmDeleteGroup: 'Delete group',
  },
  requestDetail: {
    notFoundLabel: 'Request not found', publishedPlanLabel: 'Published plan', emptyGraphLabel: 'Plan in progress', nodeLabel: 'Task',
    reference: 'Request {{id}}', untitledVersion: 'Untitled version',
    commentAdded: 'Comment added', back: 'Back to delivery requests', moved: 'Request moved', reviewTitle: 'An updated delivery plan needs your confirmation',
    reviewVersions: 'An update to the current plan is ready', review: 'View changes →', progress: 'Overall progress',
    publishedVersion: 'Current plan', structuralFact: 'Currently active', workspace: 'Plan being edited', matchesPublished: 'Matches the current plan',
    unpublished: 'Has unpublished changes', updated: 'Last updated', graph: 'Task plan', activity: 'Progress', versions: 'Version history',
    graphCounts: '{{tasks}} tasks · {{edges}} connections', graphHelp: 'Select a task to view progress, the assigned team, and updates', selectedHelp: 'An orange border marks the selected task', graphLoading: 'Preparing the task plan…',
    emptyGraphTitle: 'Your delivery plan is being prepared', emptyGraphDescription: 'The team is reviewing your request. The plan will appear here when it is ready.',
    pendingSync: 'Pending sync', status: 'Status', priority: 'Priority', estimate: 'Estimate', plannedStart: 'Planned start', unscheduled: 'Not scheduled',
    assignees: 'Assigned team', unassigned: 'Not assigned yet', comments: 'Updates', noComments: 'No updates yet.', commentsReadonly: 'Updates from the delivery team appear here as work moves forward.', deliveryTeam: 'Delivery team', commentPlaceholder: 'Add task context or acceptance details…',
    send: 'Send', noActivity: 'No progress updates yet', waitingSync: 'Waiting for an update', executionStatus: 'Status changed to “{{status}}”', queued: 'This task has not started yet',
    current: 'Editing', published: 'Published', versionMeta: '{{count}} tasks · {{date}}',
    notFound: 'We could not find this delivery request', backToList: 'Back to requests →', openEditor: 'Edit task plan', restore: 'Continue from this version', restored: 'A new editable version was created from this history',
  },
  graphEditor: {
    requestLabel: 'Request', nodeLabel: 'Task', dependencyLabel: 'Task connection', notFoundLabel: 'Plan not found',
    back: 'Back to request', title: 'Task plan editor', description: 'Adjust tasks, sequencing, and estimates. The delivery team maintains progress and updates.',
    toolbar: 'Plan editing tools', canvas: 'Task plan', addTask: 'Add task', addTaskHint: 'Add tasks in any order. Wayline checks that the full plan is connected when you submit.', connect: 'Connect tasks', cancelConnect: 'Cancel connection', pickTarget: 'Choose next task', autoLayout: 'Tidy layout', fit: 'Show all', immersive: 'Full screen', save: 'Save draft', submit: 'Submit for confirmation',
    current: 'Editing', published: 'Published', candidate: 'Awaiting confirmation', ready: 'Ready to submit', draft: 'Draft can be saved', validateOnSubmit: 'Plan checked on submission', unsaved: 'Unsaved changes', leaseActive: 'Editing available', leaseRenewed: 'Editing access held until {{time}}', readOnlyLease: 'View only', leaseRetry: 'This plan is open for editing elsewhere. Try again after {{time}}', leaseOccupied: 'This plan is being edited elsewhere, so it is currently view-only.', connectionNotice: 'Choose the task that should follow this one. Press Esc to cancel.',
    summary: 'Final goal', finalGoalLabel: 'Final goal', task: 'Task', summaryHint: 'Every task ultimately leads here', noRuntime: 'No progress yet', notStarted: 'Not started',
    execution: 'Task progress', readOnly: 'Maintained by the delivery team', executionHelp: 'The delivery team updates status, priority, assigned team members, and planned start dates. You can review their updates on the request page.',
    deleteNode: 'Delete task', dependency: 'Task connection', deleteEdge: 'Remove connection', selectTitle: 'Select a task or connection', selectDescription: 'Select an item on the plan to view and edit its details.', versionDetails: 'Describe your changes',
    saved: 'Draft saved', submitted: 'Plan submitted for confirmation', editUnavailable: 'This plan cannot be edited right now. You can still view its current contents.', estimatePreview: 'Estimated time: {{duration}}',
    developerProfile: { open: 'View {{name}}’s developer profile', assigneeCount: '{{count}} assignees', unassigned: 'No assignee', technologyStack: 'Technology stack', strengths: 'Professional strengths' },
    fields: { title: 'Title', description: 'Task description', estimate: 'Estimated minutes', estimateSource: 'Estimate source', versionName: 'Version name', versionNamePlaceholder: 'e.g. Add acceptance path', versionDescription: 'Version description' },
    validation: { summaryCount: 'The plan must contain exactly one final goal.', titleRequired: 'Every task needs a title.', descriptionRequired: 'Task “{{title}}” needs a description.', estimatePair: 'Estimate and estimate source must be provided together.', missingNode: 'A connection points to a task that no longer exists.', selfConnection: 'A task cannot connect to itself.', duplicateConnection: 'This task connection already exists.', summaryOutgoing: 'No task can follow the final goal.', taskWithoutPath: 'Every task must ultimately lead to the final goal.', cycle: 'Tasks cannot form a circular sequence.' },
    errors: { workspaceChanged: 'The plan has changed. Refresh and try again.', requestNotFound: 'We could not find this delivery request.', versionNotFound: 'We could not find this version.', unknown: 'Something went wrong. Try again.' },
  },
  review: {
    eyebrow: 'Plan confirmation', reference: 'Confirmation {{id}}', youLabel: 'You', changesLabel: 'Plan changes', notFound: 'We could not find this confirmation', backToList: 'Back to requests →', feedbackSubmitted: 'Feedback submitted', back: 'Back to request', title: 'Confirm delivery plan changes',
    baseline: 'Current plan', candidate: 'Updated plan', confirmed: 'Confirmed', internalPending: 'Waiting for the Wayline team',
    decisionPending: 'Waiting for your decision', changesTitle: 'What changed in the plan', added: 'Task added', updated: 'Task updated', removed: 'Task removed',
    estimateAdded: 'Estimated at {{estimate}} and included in the updated plan.', acceptanceChanged: 'Task details changed', feedback: 'Requested changes',
    actionable: 'Review the plan updates carefully before making your decision.', ended: 'This plan confirmation is closed.', exactCandidate: 'Your confirmation applies only to the plan shown here. Future updates will need a new confirmation.',
    withdraw: 'Withdraw submission', requestChanges: 'Suggest changes', confirm: 'Confirm this plan →', confirmedToast: 'Plan confirmed and published',
    feedbackTitle: 'Suggest changes', feedbackDescription: 'Describe what needs to change. The updated plan will need confirmation from both sides.', submitFeedback: 'Submit feedback →',
    timestamps: 'Created {{created}} · Updated {{updated}}',
  },
  profile: {
    eyebrow: 'Account settings', title: 'Profile', description: 'Update your name, avatar, and preferred contact details.', saved: 'Profile saved', updateUnavailable: 'Your profile cannot be updated right now. Please try again later.', avatarTooLarge: 'Avatar must be 10 MB or smaller',
    identity: 'Basic information', identityDescription: 'You can update your name and avatar at any time. Your email cannot be changed yet.', avatarAlt: 'Avatar preview', chooseAvatar: 'Choose avatar',
    avatarHint: 'JPEG / PNG / WebP, up to 10 MB', displayName: 'Name', displayNameHint: 'Shown in navigation and plan confirmations.', email: 'Email', contact: 'Contact details',
    contactDescription: 'Helps the delivery team reach you when something needs clarification.', phone: 'Phone number', phoneHint: 'Include the country or region code, for example +14155552671',
    mockSave: 'Changes are synced to your Wayline account.', submit: 'Save profile →',
  },
  organization: {
    eyebrow: 'Workspace settings', title: 'Organization settings', description: 'Manage the name and basic details of this workspace.', new: 'New organization', saved: 'Organization name updated', basics: 'Basic information',
    basicsDescription: 'The organization name appears in navigation and delivery records.', name: 'Organization name', role: 'Current role', ownerRole: 'Owner',
    collaboratorRole: 'Collaborator', save: 'Save organization →', statusAndAccess: 'Status and access', statusDescription: 'See whether this workspace is available and what you can manage.',
    status: 'Organization status', active: 'Ready to use', suspended: 'Paused', archived: 'Archived', yourAccess: 'Your access', ownerAccess: 'Can manage organization settings', collaboratorAccess: 'Can view and take part in work', boundary: 'Organization ID', owner: 'Owner ID', guardrailLabel: 'Coming soon',
    guardrail: 'Member invitations, permission controls, and ownership transfers are coming soon.',
  },
  faq: {
    eyebrow: 'Help center', title: 'Plan confirmation and versions', description: 'Learn how a plan update is reviewed by both sides and becomes the current official plan.',
    calloutTitle: 'The delivery plan is published—not the software itself',
    calloutDescription: 'After both sides confirm, that task plan becomes the current official version and guides delivery and progress reporting. This does not mean every task is complete or that software has been deployed to production.',
    flowEyebrow: 'Confirmation flow', flowTitle: 'How a plan update takes effect',
    flow: {
      edit: { title: 'Edit and save a version', description: 'Adjust tasks and sequencing freely. Each save creates an unchangeable snapshot without affecting the current official plan.' },
      submit: { title: 'Submit for confirmation', description: 'Choose one specific version for this update. Everyone reviews changes against that fixed version.' },
      confirm: { title: 'Both sides confirm', description: 'You and the Wayline team must each confirm the same version. Submitting a plan does not confirm it automatically.' },
      publish: { title: 'Become the official plan', description: 'Once both sides confirm, the version takes effect. The previous official plan remains available in history.' },
    },
    questionsEyebrow: 'Common questions', questionsTitle: 'Versions, confirmation, and publication',
    questions: {
      version: { question: 'What is a task plan version?', answer: 'A task plan version is a complete snapshot of the tasks, descriptions, estimates, and sequencing at a point in time. Saved versions are not overwritten, so every plan update remains traceable.' },
      editingVsPublished: { question: 'How is an edited plan different from the official plan?', answer: 'An edited plan can keep changing and may still be incomplete. The official plan is the most recent version confirmed by both sides. Saving edits does not replace it.' },
      submission: { question: 'What happens after a plan is submitted for confirmation?', answer: 'Wayline fixes the submitted version for this confirmation and shows how it differs from the current official plan. Both sides then confirm that exact version or suggest changes.' },
      doubleConfirmation: { question: 'Why do both sides need to confirm?', answer: 'The plan affects delivery scope, task order, and expected effort. Separate confirmation ensures that you and the Wayline team understand and agree to the same plan.' },
      submittedByMe: { question: 'If I submit a version, is it automatically confirmed by me?', answer: 'No. Submitting means “please review this version.” Confirming means “I agree that this should become the official plan.” They are separate actions.' },
      newVersionDuringReview: { question: 'Can the plan still be edited during confirmation?', answer: 'Yes. You can save newer versions without changing the version under confirmation. The confirmation only changes when a newer version is explicitly submitted.' },
      changesRequested: { question: 'Does a plan publish after someone suggests changes?', answer: 'No. The update waits for revision. After a new version is edited and submitted, both sides must confirm again.' },
      replacement: { question: 'Are earlier confirmations kept if the submitted version changes?', answer: 'No. A confirmation only applies to the exact version that was reviewed. Replacing it clears earlier confirmations so both sides can review the new changes.' },
      releaseMeaning: { question: 'Does publishing a task plan mean the product has shipped?', answer: 'No. Publishing here means the task plan is now the agreed delivery baseline. Software release, deployment, and launch remain delivery work tracked through the relevant tasks and progress.' },
      restore: { question: 'Does restoring an older version immediately replace the official plan?', answer: 'No. Restoring creates a new editable version based on that history. It does not rewrite history or replace the official plan until it is submitted and confirmed by both sides.' },
    },
    principleLabel: 'Core principle', principleTitle: 'Saving preserves a record. Confirmation creates agreement. Publication sets the delivery baseline.',
    principleDescription: 'No unconfirmed version can silently replace the current official plan.',
  },
  notFound: { title: 'This page is not available', description: 'Return to the overview to continue tracking delivery.', back: 'Back to overview →' },
  mock: {
    groups: { 'group-growth': 'Growth experiments', 'group-platform': 'Platform maintenance' },
    requests: {
      'request-checkout': { title: 'Refactor subscription checkout and invoicing', description: 'Separate checkout, payment confirmation, and invoice requests into clear steps with recovery paths.' },
      'request-audit': { title: 'Production security baseline audit', description: 'Audit access, secrets, logs, and backups, then produce an actionable remediation list.' },
      'request-metrics': { title: 'Add core business observability', description: 'Add metrics across registration, payments, and task execution.' },
      'request-upload': { title: 'Fix large-file upload reliability', description: 'Prevent chunk retries from corrupting files on unreliable networks.' },
      'request-signal': { title: 'Webhook retry strategy', description: 'Add exponential backoff and failure visibility for partner webhooks.' },
    },
    nodes: {
      n_contract: { title: 'Define the payment state contract', description: 'Unify payment, refund, and invoice states with recoverable failure boundaries.' },
      n_backend: { title: 'Implement checkout orchestration', description: 'Implement idempotent orders, payment confirmation, and failure compensation.' },
      n_frontend: { title: 'Redesign checkout interactions', description: 'Present order confirmation, payment, and invoice details as clear steps.' },
      n_observe: { title: 'Add payment-flow observability', description: 'Add critical logs, metrics, and failure alerts.' },
    },
    summary: { summary: 'Checkout and invoicing delivered' },
    developers: {
      'dev-lin': { bio: 'Builds reliable distributed services and delivery infrastructure.', technologyStack: 'Go · PostgreSQL · Kubernetes · OpenTelemetry', strengths: 'System boundaries, reliability, and incident recovery' },
      'dev-mira': { bio: 'Turns complex product workflows into accessible, production-ready experiences.', technologyStack: 'TypeScript · React · Design systems · Playwright', strengths: 'Product thinking, interaction design, and frontend architecture' },
      'dev-hao': { bio: 'Designs secure delivery paths across identity, secrets, and cloud infrastructure.', technologyStack: 'IAM · Cloud security · Threat modeling · SIEM', strengths: 'Security reviews, risk prioritization, and remediation planning' },
    },
    comments: {
      'comment-1': 'Refund states must cover partial refunds; two customers already depend on this.',
      'comment-2': 'Got it. The state contract will retain refunded_amount and support multiple refund records.',
      'comment-3': 'On mobile, please prioritize showing the full invoice title on the payment result page.',
    },
    versions: {
      'version-v4': { name: 'Add mobile acceptance criteria', description: 'Adds the mobile result page and recovery behavior for unreliable networks.' },
      'version-v3': { name: 'Published execution plan', description: 'The current plan confirmed by both parties.' },
      'version-v2': { name: 'Split payment workflow', description: 'Adjusts dependencies after the first feedback round.' },
    },
    diff: {
      n_mobile: { title: 'Mobile acceptance and offline recovery' },
      n_frontend: { before: 'Complete desktop checkout and payment result views', after: 'Complete responsive checkout, payment result, and invoice title views' },
    },
  },
};

export function resolveLanguage(storedLanguage: string | null): SupportedLanguage {
  return storedLanguage === 'zh-CN' || storedLanguage === 'en' ? storedLanguage : defaultLanguage;
}

function detectLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return defaultLanguage;
  return resolveLanguage(window.localStorage.getItem(languageStorageKey));
}

void i18n.use(initReactI18next).init({
  resources: {
    'zh-CN': { translation: zhCN },
    en: { translation: en },
  },
  lng: detectLanguage(),
  fallbackLng: defaultLanguage,
  supportedLngs: [...supportedLanguages],
  interpolation: { escapeValue: false },
  returnNull: false,
});

function syncLanguage(language: string) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
    document.title = 'Wayline';
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      language === 'en' ? 'Track requests, plans, and delivery progress with Wayline' : '使用 Wayline 跟进需求、计划与交付进度',
    );
  }
  if (typeof window !== 'undefined' && (language === 'zh-CN' || language === 'en')) {
    window.localStorage.setItem(languageStorageKey, language);
  }
}

i18n.on('languageChanged', syncLanguage);
syncLanguage(i18n.resolvedLanguage ?? i18n.language);

export default i18n;
