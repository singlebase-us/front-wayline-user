# front-wayline-user 阶段 1：产品范围 SDD

> 状态：已审批（2026-10-22）；图编辑、分组树与昵称能力增补已确认（2026-10-22）
>
> 版本：0.7
>
> 日期：2026-10-22
>
> 设计基线：[`DESIGN.md`](../../../DESIGN.md)
>
> 模板基线：[shadcndashboard/shadcndashboard](https://github.com/shadcndashboard/shadcndashboard)，调研 commit `386235c3199168fa743db593d7acf014a40f1ca1`

## 1. 目标

`front-wayline-user` 是 Wayline 客户使用的 Hub，不是内部管理后台，也不是通用项目管理工具。第一轮前端交付要让客户完成一条可验证的核心链路：

```text
注册或登录
→ 创建或进入组织
→ 创建交付需求
→ 编辑任务图并保存结构版本
→ 查看任务执行进度
→ 审阅候选版本并确认或要求修改
```

产品首要价值是降低交付过程的信息差。订阅额度、实际工时和 Demo 链接仍是目标能力，但当前后端没有相应模型或 API，本轮不伪造为可用功能。

## 2. 判断依据与优先级

范围冲突时按以下优先级判断：

1. 当前后端领域模型、路由和 Zod/OpenAPI 契约；
2. `back-wayline-ts/docs/sdd/sdd-n8n-like-workflow.md` 等当前 SDD；
3. `back-wayline-ts/docs/prd/prd.md`；
4. 根目录早期需求文档，如 `Workbench需求分析V1.md`。

原因是早期 PRD 的七段 Delivery Request 状态、需求 Revision 和“预估/实际工时概览”等内容，已经与当前三状态、不可变 Version、双审批和独立 Execution State 模型存在差异。

2026-10-22 的产品决定将 User 图结构编辑提升为目标能力，覆盖当前后端“仅 Admin 直接编辑”的旧约束。
前端阶段 2 先按新目标完成 Mock 原型，阶段 3 定义目标 Client 契约，阶段 4 必须先补齐后端能力再接入；
Task Execution 的 User 只读边界不变。

## 3. 用户与权限边界

本端只服务 `HubUser`：

- 可以管理自己的会话与个人资料；
- 可以创建、查看和修改自己有 Membership 的 Organization；
- 可以管理组织内任务分组和 Delivery Request；
- 可以取得共享工作区 Edit Lease，编辑 Task Graph 结构并保存、恢复不可变 Version；
- 可以只读查看 Task Execution State 及其节点评论；
- 可以查看 Version、Diff 和 Change，并执行用户侧审批动作；
- 不可以新增、编辑或删除 Task Node 评论；节点评论属于 Execution 只读面；
- 可以提交自己或其他参与方创建的 Version；开放 Change 存在时可以用新 Version 替换 Candidate；
- 不可以修改任务执行状态、负责人、优先级或计划开始时间；
- 不可以进入 Admin 后台或获得 Admin 权限。

Owner 与 Collaborator 都按有效 Organization Membership 获得上述图结构编辑能力。User 与 Admin
共享同一个排他编辑租约；任一方持有租约时，另一方只能以只读模式进入工作区。

## 4. 阶段 2 应实现的基础功能

阶段 2 使用与真实契约同形的 Mock 数据完成全部界面和交互，不访问后端。

### 4.1 身份入口

页面：

- 登录；
- 注册；
- Google 登录入口及处理中/失败状态；
- GitHub OAuth 跳转与 callback 状态；
- 未登录路由保护；
- 退出登录。

阶段 2 只模拟认证结果。真实 OAuth、Token 刷新和会话持久化属于阶段 3、4。

### 4.2 首次使用与组织

页面或流程：

- 无组织用户的创建组织引导；
- 多组织切换；
- 组织基础信息展示；
- 修改组织名称；
- 组织状态的只读提示。

后端虽支持修改 Organization 状态，但用户端第一版不主动提供暂停或归档入口，避免把治理动作藏在普通设置中。若后续需要，应独立设计危险操作流程。

### 4.3 工作概览

概览只展示现有接口可以可靠支持的内容：

- 当前组织和当前用户；
- 最近的 Delivery Request；
- 快速创建交付需求；
- 进入需求列表和待处理审批的快捷入口。

本阶段不展示“任务总数”“各状态精确数量”“本周/本月额度”等看似精确但现有分页接口无法可靠聚合的数据。若需要完整统计，应先增加后端 summary API。

### 4.4 交付需求与任务分组

页面和操作：

- 按任务分组浏览 Delivery Request；
- 按 `planning / developing / completed` 筛选；
- 游标式加载更多；
- 创建 Delivery Request；
- 创建、重命名和删除普通任务分组；
- 任务分组以默认展开的 Tree View 展示，并可通过拖放调整同一组织内的分组顺序；
- 每个普通分组通过就地管理浮层完成重命名或删除；删除前必须二次确认，并说明其中需求将迁移到默认分组；
- 通过拖放在分组之间移动 Delivery Request；分组与需求行在 hover/focus 时于左侧显示拖动把手；
- 每个分组右侧提供“＋”入口，打开新建需求表单时自动预选该分组；
- 完整的空状态、加载状态、无权限和失败状态。

默认分组由后端标记 `is_default`，前端本地化显示“默认分组”，不根据名称猜测。

### 4.5 交付需求详情

详情页采用一个主页面承载以下视图：

- 需求标题、描述、状态、创建和更新时间；
- 已发布 Task Graph 的 DAG，以及进入当前共享工作区编辑器的入口；
- 将 Task Graph 结构与 Task Execution State 按 `node_ref` 合并显示；
- Task Node 的预计工时、估算来源、执行状态、负责人、优先级和计划开始时间；
- 根据负责人 ID 批量读取 Developer Profile 后展示头像与姓名；
- 点击节点打开详情抽屉；
- 节点评论只读时间线和游标加载更多；
- 当前工作区、已发布版本及开放审批的关系提示。

详情页默认展示 Published Graph；独立图编辑器加载 Current Version。编辑器允许新增、删除和修改
Task Node，修改唯一 Summary Node，创建或删除 Dependency Edge，并保存为新的不可变 Version。
节点坐标属于本地画布表现，不进入 Version，因此拖动仅用于当前视图整理；结构布局由客户端重新计算。

Execution State 始终作为只读叠加层展示。User 不能修改状态、优先级、负责人、计划开始时间或
节点评论；这些数据不得进入 Version Payload，也不得通过 User API Client 暴露写方法。详细交互和状态机见
[`phase-2-graph-editor-design.md`](./phase-2-graph-editor-design.md)。

### 4.6 版本与审批

页面和操作：

- 查看不可变 Version 历史；
- 查看任意两个 Version 的节点和边 Diff；
- 查看开放 Change 的 baseline、candidate、双方确认状态和反馈；
- 保存新的结构 Version，或将历史 Version 恢复为一个新的 Current Version；
- 从已有 Version 发起审批；
- 开放 Change 存在时以新 Version 替换 Candidate；
- 对当前 candidate 执行“确认”或“要求修改”；
- 原发起人撤回审批；
- 正确展示 `waiting_review / changes_requested / applied / withdrawn`。

提交 Candidate 不等于自动确认。无论 Candidate 由 User、Admin 或 Agent 创建，User 与 Admin 都必须
分别对准确的 Candidate Version 显式确认；替换 Candidate 会清除双方已有确认。

### 4.7 个人资料

页面和操作：

- 查看登录用户名和邮箱；
- 编辑用于产品界面展示的昵称；
- 编辑联系方式；
- 上传并设置头像；
- 展示上传格式、大小和失败反馈。

登录用户名、邮箱和密码保持只读；昵称是独立的可编辑展示字段。若后端 HubUser 尚无 `display_name`，
阶段 3 将其加入目标 Client 契约，阶段 4 补齐持久化接口。

### 4.8 国际化

- 客户端提供简体中文与英文；
- 首次访问固定默认英文；缺失翻译回退到英文；
- 用户可在认证页、onboarding 与工作台中随时切换，偏好保存在浏览器；
- 页面文案、状态、日期、表单、提示和内置 Mock 业务内容均需本地化；用户输入内容保持原文。

## 5. 明确不在本轮范围

- 官网、定价页、购买或支付；
- 订阅周期、额度、已用/预留/实际工时和账单；
- Demo 链接与验收；
- 组织角色管理和 Owner 转让（成员列表与邮箱邀请见 `phase-5-organization-invitations.md`）；
- AI 对话界面和需求文件上传；
- 通知中心；
- 任务执行态修改和开发者分配；
- 节点评论的新增、编辑和删除；
- Admin 后台已有的用户、开发者、Prompt 和跨组织治理能力；
- 浅色主题。

上述能力只有在产品决策和后端契约就绪后才能进入后续阶段。

## 6. 信息架构与路由草案

| 路由 | 用途 | 访问级别 |
| --- | --- | --- |
| `/sign-in` | 登录与 OAuth 入口 | 游客 |
| `/sign-up` | 注册 | 游客 |
| `/oauth/github/callback` | GitHub OAuth 回调状态 | 游客 |
| `/onboarding` | 无组织时创建组织 | 已登录 |
| `/` | 工作概览 | 组织成员 |
| `/requests` | 分组、筛选和需求列表 | 组织成员 |
| `/requests/:requestId` | 需求、任务图、执行态和只读评论 | 组织成员 |
| `/requests/:requestId/graph` | Current Graph 共享结构编辑工作区 | 组织成员 |
| `/requests/:requestId/reviews/:changeId` | Version Diff 与审批 | 组织成员 |
| `/settings/profile` | 个人资料 | 已登录 |
| `/settings/organization` | 组织基础设置 | 组织成员 |

组织上下文由全局组织选择器维护。URL 第一版不携带 `organizationId`；刷新后从本地偏好恢复，失效时回退到用户可访问的第一个组织。若未来需要同一浏览器同时打开多个组织，再迁移到显式组织路由。

## 7. 设计约束

模板负责响应式侧栏、页头、表单、对话框、抽屉、表格和基础无障碍能力；`DESIGN.md` 覆盖模板默认视觉：

- 仅提供暗色主题；
- `#000000 / #111111 / #191919 / #202020` 构成表面层级；
- 容器、输入和按钮圆角不超过 `2px`；
- UI 主字体采用 Berkeley Mono 的可用替代 `JetBrains Mono`；
- `#da5c2c` 只用于主操作、图形进度强调和规定的左边框，不用彩色状态徽章；
- 状态主要通过文字、符号、边框和明度表达；
- 不使用渐变、明显投影、摄影图或装饰性彩色插画；
- 桌面采用侧栏布局，窄屏切换为抽屉导航；图编辑器沿用 Admin 的同一套画布交互，窄屏时将检查器堆叠到画布下方。

## 8. 四阶段执行计划

### 阶段 1：范围确认（当前）

- 审核 PRD、现行 SDD、前后端接口与模板；
- 确认本文件中的功能、非目标、路由和设计边界；
- 阶段出口：用户批准本 SDD，或提出修改后再次审批。

### 阶段 2：设计与前端原型

- 将模板固定到经确认的上游 commit 后引入空的 `front-wayline-user`；
- 删除 Blog、Notes、Tickets、组件展示等无关示例，但保留通用 UI primitives；
- 建立 Wayline design tokens、响应式 Shell、路由和功能页面；
- 复用 Admin 的 `@xyflow/react` + ELK 编辑交互、工具栏、检查器、Lease 和响应式行为，并将 Execution 保持为只读叠加层；
- 用 MSW/Mock service 提供与后端契约同形的数据和错误场景；
- 完成交互、响应式、键盘操作、空/错/加载状态；
- 执行 lint、typecheck、test、build，并进行关键页面视觉检查；
- 更新 `phase-2-ui-prototype.md`，列出页面、组件、交互、Mock 场景和验证结果；
- 阶段出口：用户验收 UI 与交互，明确允许进入 API 开发。

### 阶段 3：API Client 与认证

- 对照后端当前 OpenAPI/Zod 契约，不直接复制可能过期的 admin 类型；
- 参考 admin 的环境隔离、Axios 拦截器、错误标准化、单飞刷新、路由守卫和 Session Store；
- 为 Hub User 使用独立 storage key 和 `/user/api/v1/user/*` 路径；
- 实现邮箱登录/注册、Google、GitHub PKCE、access token 到期恢复和 401 单次重放；
- 实现 Organization、Delivery Request、Task Graph、Execution、只读 Comment、Version、Change、Profile 的 typed client；
- User Client 只为 Execution 与 Comment 提供查询，不定义更新方法；图编辑使用 User 侧 Lease、Version 与 Change API；
- 通过依赖边界保留 Mock 与真实 Client 可切换能力；
- 更新 `phase-3-api-client-auth.md`，记录 Token 生命周期、接口矩阵、错误映射和安全边界；
- 阶段出口：API Client 单元/契约测试通过，用户审批后才连接真实环境。

### 阶段 4：后端接入

- 按功能垂直切片逐一从 Mock 切换到真实 Gateway；
- 先将共享 Edit Lease、Version 保存/恢复和 `replace_candidate` 安全开放给有效 Organization Member，
  保持 User Task Execution 写路由不存在；
- 先接认证与 Profile，再接 Organization/Request，最后接 Graph/Execution/Comment/Approval；
- 验证跨组织 404、401 刷新、403、409 乐观锁、分页、空图和 OAuth 失败；
- 移除生产构建中的 Mock worker 和示例数据；
- 补齐端到端冒烟测试和部署环境配置说明；
- 更新 `phase-4-backend-integration.md`，记录联调矩阵、偏差和最终验收结果；
- 阶段出口：关键用户链路在目标后端环境通过。

## 9. 阶段 2 验收标准

- 上述路由均可访问，关键流程可用 Mock 数据完整操作；
- Desktop、Tablet、Mobile 主流程无阻断；
- UI 符合 `DESIGN.md`，不残留模板品牌、示例业务或浅色主题；
- 任务图和审批 Diff 能清晰表达“正式版本、候选版本、当前工作区”的区别；
- User 可完成图结构编辑、草稿 Version 保存、历史恢复和 Candidate 提交/替换，但不能修改任何 Execution 字段；
- 所有 mutation 都有确认、进行中、成功和失败反馈；
- 页面覆盖加载、空数据、网络错误、无权限和 409 冲突的设计状态；
- typecheck、lint、test、production build 全部通过；
- 保留第三方许可证和来源声明。

## 10. 已知后端缺口与风险

| 缺口或风险 | 前端处理 | 后续建议 |
| --- | --- | --- |
| 无订阅、额度、实际工时、Demo Link API | 不展示伪数据 | 产品规则确定后补领域模型与 API |
| 无组织成员治理 API | 不展示成员管理 | 独立设计邀请、角色和 Owner 生命周期 |
| 无用户侧 logout/revoke 接口 | 阶段 2 只模拟；真实接入时至少清理本地会话 | 后端增加 `/user/api/v1/user/logout` 以撤销 Refresh Token |
| 无用户自助修改用户名、邮箱、密码接口 | 只读展示 | 另行设计验证和安全流程 |
| 无 Dashboard 聚合接口 | 概览只显示最近一页和快捷入口 | 若要精确统计，增加组织级 summary API |
| AI 仅有数据设计，无用户对话 API | 不做 AI 对话页 | AI 编排与公开接口完成后再立项 |
| User 侧当前没有 Edit Lease、Version 保存/恢复与 `replace_candidate` API | 阶段 2 使用契约同形 Mock；阶段 3 仅定义目标 Client | 阶段 4 扩展共享租约 `editor_type`、User Router 与 Service 权限，并补并发/越权测试 |
| User Execution 只有读取 API | 只读展示，Client 不暴露 mutation | 保持现状；后端继续拒绝 User Execution 写入 |
| User 侧当前仍有创建节点评论 API | 阶段 2 移除评论输入与 Mock mutation；阶段 3 Client 只定义 GET | 阶段 4 下线 User POST，节点评论写入归执行侧 |
| 当前 admin 前端部分类型可能滞后于最新 Graph/Execution 拆分 | 只复用认证/API 设计思路 | 类型以当前后端 Schema/OpenAPI 为准 |

## 11. 待审批结论

请确认以下范围作为阶段 2 的输入：

1. 接受“客户 Hub 核心链路”包含认证、组织、交付需求、Task Graph 结构编辑、只读 Execution 与节点评论、版本审批和个人资料；
2. 接受本轮不做额度/工时、Demo、成员治理、AI 对话、官网和定价页；
3. 接受概览页只展示可由现有接口可靠得到的数据，不伪造精确统计；
4. 接受 `DESIGN.md` 覆盖模板默认主题，并采用暗色单主题；
5. 接受阶段 2 使用契约同形 Mock，审批后才进入 API Client 开发；
6. 接受 Owner 与 Collaborator 都可编辑图结构；User 与 Admin 共用排他租约，但 User 永远不能写 Execution State 或节点评论。

