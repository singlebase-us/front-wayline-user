# front-wayline-user 阶段 2：图编辑器设计 SDD

> 状态：已审批（2026-10-22）
>
> 版本：0.8
>
> 日期：2026-10-22
>
> 所属阶段：[`phase-2-ui-prototype.md`](./phase-2-ui-prototype.md)
>
> 产品范围：[`phase-1-product-scope.md`](./phase-1-product-scope.md)
>
> 设计基线：[`DESIGN.md`](../../../DESIGN.md)

## 1. 决策摘要

Hub User 获得与 Admin 基本一致的 Task Graph **结构编辑**能力，唯一的业务能力差异是 User
不能修改 Task Execution State。

这不是简单地把 Admin 编辑器复制到 User 端，而是明确拆成两个数据面：

| 数据面 | 内容 | User 权限 | 保存方式 |
| --- | --- | --- | --- |
| Version Structure | Task/Summary Node、标题、说明、预计工时、估算来源、Dependency Edge | 可编辑 | 保存为新的不可变 Version |
| Execution State | 状态、优先级、负责人、计划开始时间、节点评论 | 只读 | User 无写入口，也不进入 Version Payload |

Owner 与 Collaborator 都可以编辑自己有 Membership 的 Delivery Request。User 与 Admin 使用同一个
排他 Edit Lease，因此同一 Delivery Request 同时只有一个交互式编辑者。

User 编辑器沿用 Admin 编辑器的交互模型、操作顺序和响应式布局；不另造一套 User 专属编辑方式。
差异只存在于权限和视觉层：User 的 Execution/Comment 没有写控件，样式使用 `DESIGN.md` tokens。

## 2. 目标与非目标

### 2.1 目标

- User 能从需求详情进入 Current Graph 共享工作区；
- 新增、删除、选择和修改 Task Node；
- 修改唯一 Summary Node 的标题；
- 新增和删除有向 Dependency Edge；
- 进行自动布局、缩放、平移、全图定位和临时节点拖动；
- 将当前结构保存成不可变 Version；
- 将历史 Version 恢复为一个新的 Current Version；
- 将 Current Version 提交为 Candidate，或替换开放 Change 的 Candidate；
- 明确展示 Current、Published、Candidate、未保存状态和 Lease 状态；
- 查看节点 Execution State 与评论，但不能修改；
- 覆盖中英文、键盘操作和响应式交互。

### 2.2 非目标

- User 修改状态、优先级、负责人或计划开始时间；
- User 新增、编辑或删除节点评论；
- 在 Version 中保存画布坐标、缩放级别或面板开合状态；
- 多人实时协同、光标广播、字段级合并或 CRDT；
- 自动保存每次输入；第一版采用显式“保存版本”，避免产生大量不可变 Version；
- User 新建、修改或删除 Developer Profile；
- 改变现有双确认发布规则；
- 将图结构编辑与节点执行更新合并成一个请求。

## 3. 页面入口与布局

### 3.1 路由

新增 `/requests/:requestId/graph`。需求详情的 Published Graph 区域增加“打开编辑器”主操作。
编辑器读取 `workspace.current.version_payload`，不是 Published Graph。

需求详情的 Published Graph 与编辑器复用同一个 React Flow Node renderer、Edge renderer 和 ELK
横向布局。详情页为只读模式：禁止节点拖动、创建或删除连线，但保留节点选择、画布缩放、平移、
定位，并继续在右侧检查器展示 Execution 与只读评论。User 端的详情和独立编辑器都不显示
MiniMap，避免占用画布；缩放、平移、定位全图和自动布局仍然可用。

布局算法来自独立包 `@wayline/task-graph`（仓库 `wayline-task-graph`，MIT 公开），与
`front-wayline-admin` 共用。包内只有布局计算和沿走线绘制的连线组件。规则如下：

- 任务放在其依赖允许的最早一列，最终目标固定在最后一列；
- 交给 ELK 的节点顺序按依赖拓扑序排列，同级按 ref 排序，因此同一张图每次得到相同布局；
- 连线沿 ELK 计算的正交走线绘制，拐角为圆角；
- 节点被拖动后，相关连线按与自动布局一致的规则改道，以保持画面稳定：
  - 先沿用原走线，只挪动被拖一端的首段或末段，中间通道与 ELK 合并的连线保持不动；节点贴近通道时推着竖线走，不整段跳开；
  - 挪动后会穿过节点或压在其他连线上时，绕开所有节点重新寻路：与节点保持布局的 edgeNode 间距、并入同源或同目标的连线、
    避开其他连线、少拐弯少交叉，并贴近上一帧的走线，拖动中不在两条路之间来回跳；
  - 节点互相重叠、无路可走时才退回 smoothstep；
- 只有端点在移动的连线会重新走线，其余连线保持原样，直到下一次自动布局；
- 布局后新增的连线没有 ELK 走线，同样按上述规则绕开节点绘制。

节点卡片、配色和画布外壳由各端自行实现。

进入编辑器后保持以下语义：

- `CURRENT`：编辑器加载和保存的工作区版本；
- `PUBLISHED`：当前正式执行结构；
- `CANDIDATE`：开放审批固定的版本；
- `UNSAVED`：本地结构或版本说明相对 Current 有变化；
- `READ ONLY`：未取得 Lease，仍可浏览但不能产生结构修改。

### 3.2 具体编辑方式

编辑与 Admin 一致，采用“画布选择 + 检查器表单”，不在 Node 卡片内部直接放输入框：

1. User 在需求详情点击“编辑任务图”；系统加载 Current Version 并获取 Edit Lease；
2. 单击 Node 将其选中，右侧检查器展示结构字段；User 修改输入框时只更新本地 Working Graph，
   页面立刻标记 `UNSAVED`，此时不会请求后端；
3. 点击“添加任务”创建一个独立 Task，不自动创建任何 Edge。首个 Task 放在 Summary 左侧，后续
   Task 放入待编排区域并自动选中；User 可以先连续创建计划步骤、编辑内容和拖动位置，再按
   `前一步 → 后一步` 的方向逐条连线；
4. 添加依赖时，先选中一个 Task，点击“添加连线”，再点击合法的后续 Task 或 Summary。
   不合法 target 会显示原因且不可选择，`Escape` 或再次点击按钮取消连线模式；
5. 单击 Edge 可选中它并在检查器确认起点和终点；点击删除移除 Edge。删除 Task 时同步删除它的
   所有关联 Edge；
6. 拖动 Node 只调整当前画布位置，方便查看，不会使 Version 变脏，也不会被保存；点击“自动布局”
   可恢复确定性的横向 DAG 布局；
7. 未选中 Node/Edge 时，右侧 `VERSION INSPECTOR` 显示可选的 Version 名称和说明；填写后点击
   “保存版本”，系统直接把当前结构保存成新的 Current Version；
8. 编辑过程中不持续检查或展示整图连通性，允许存在未连通节点；点击“提交审批”时才执行完整
   DAG 校验，通过后保存未保存结构，并创建 Change 或替换现有
   Candidate。提交完成后进入审批页，但不会自动替 User 确认；
9. Node 检查器保留 Admin 的 `STRUCTURE / EXECUTION` 信息顺序，但 Execution 改为普通只读值，
   不出现状态、优先级、负责人或排期控件；节点评论继续在需求详情的只读 Execution 区查看。

键盘交互沿用 Admin：`Tab` 遍历工具栏与表单，`Escape` 取消连线。画布禁用 React Flow 默认的
Delete 快捷键，删除必须通过 Inspector 中的明确按钮触发。

### 3.3 Desktop，宽度不小于 1024px

```text
┌ Back / Request ─ Current ─ Published ─ Candidate ─ Lease ───────────┐
├ Add task | Connect | Auto layout | Fit | Immersive | Save | Submit ┤
├ Validation / lease / conflict message                               ┤
├──────────────────────────────────────────┬───────────────────────────┤
│                                          │ NODE / EDGE / VERSION     │
│              GRAPH CANVAS                │ INSPECTOR                 │
│                                          │                           │
│                                          │ Structure: editable       │
│                                          │ Execution: read only      │
├──────────────────────────────────────────┴───────────────────────────┤
│ Keyboard help / node and edge count / zoom                           │
└──────────────────────────────────────────────────────────────────────┘
```

画布优先占用空间，右侧检查器固定约 360px。沉浸模式只隐藏 App Shell，不隐藏返回、保存、Lease
和版本状态。所有关键操作都必须有文字标签，不能只依赖图标。

### 3.4 窄屏，不大于 1000px

与 Admin 一样保持 React Flow 画布，不切换为另一种编辑器。编辑区由双栏改为单栏：画布在上，
Node/Edge/Version Inspector 堆叠在画布下方。所有选择、连线、删除、保存和提交操作保持不变。

### 3.5 Mobile，不大于 700px

继续使用与 Admin 相同的画布和点击式连线：工具栏纵向排列，画布保持 560px 高，检查器位于画布
下方。用户通过缩放、平移和“定位全图”浏览，不增加列表编辑模式或独立的连线表单。

## 4. 编辑对象与检查器

### 4.1 Task Node

结构区可编辑：

- 标题，最大 255 字符；
- 说明，最大 20,000 字符；
- 预计时间（分钟），非负整数或空；
- 估算来源：保留既有 `ai`，User 修改预计时间后写为 `manual`；清空时间时同时清空来源。

Execution 区只读展示：

- 状态；
- 优先级；
- 负责人；
- 计划开始时间；
- 最后更新时间；

Task Node 顶部使用与 Admin 一致的 24px 重叠负责人头像组，最多直接显示三人并以 `+N` 收起其余
负责人。头像 hover 显示查看提示和高亮反馈，点击打开 Developer Profile Popover，展示姓名、角色、
个人简介、技术栈与专业优势；该交互只读取 Developer Profile，不提供任何编辑入口。

只读区使用普通文本和值展示，并带 Lock 标识与“由 Wayline 交付团队维护”的说明；不渲染一组
disabled 表单控件，以免误导用户以为暂时不可用。新建但尚未保存的节点显示“保存 Version 后生成
执行记录”。节点评论不放入图编辑器，在需求详情的 Execution 区只读展示，且不提供输入框、发送
按钮、编辑或删除菜单。

### 4.2 Summary Node

- 图中必须且只能存在一个 Summary；
- Current 为空或缺少 Summary 时，编辑器在本地自动补一个未保存的 Summary，引导 User 命名并保存；
- User 可以编辑标题；
- 不允许删除；
- 可以作为 Edge target，不能作为 source；
- 不存在 Execution State。

### 4.3 Dependency Edge

- 从 Task 指向 Task 或 Summary；
- 不允许自连接、重复的同向连接或环；
- 选中后检查器展示 `source → target` 和删除操作；
- Edge 没有 User 可编辑属性。

### 4.4 Version Inspector

未选中 Node/Edge 时展示：

- 可选 Version 名称；
- 可选 Version 说明；
- Current、Published、Candidate 标识；
- 结构统计与“提交时校验”的明确提示。

历史 Version 浏览与“恢复为新的 Current Version”保持在需求详情页，和 Admin 一致，不放进编辑器工具栏。

## 5. 工具栏与操作规则

| 操作 | 行为 | 前置条件 |
| --- | --- | --- |
| 添加任务 | 新建独立 Task，不自动连接；创建后可自由拖动和编辑 | 有 Lease |
| 添加连线 | 先选 source，再选合法 target；`Escape` 取消 | 有 Lease，source 为 Task |
| 删除 | 删除所选 Task 及关联 Edge，或删除所选 Edge；删除带连接的 Task 前显示影响数量 | 有 Lease；Summary 不可删除 |
| 自动布局 | 使用 ELK 重新计算横向 DAG 布局 | 始终可用 |
| 定位全图 | `fitView`，不改变数据 | 始终可用 |
| 保存版本 | 允许保存结构尚不完整的草稿 | 有 Lease 且存在本地变化 |
| 提交审批 | 先保存，再创建 Change 或替换 Candidate | 有 Lease且图通过完整校验 |
| 结束编辑 | 释放 Lease 并返回详情；未保存的本地结构不会生成 Version | 始终可用 |

节点位置不属于 Version Payload。仅移动节点不会产生 `UNSAVED`，刷新或自动布局后位置可以变化。

## 6. 校验与保存语义

### 6.1 草稿保存

保存 Version 时只要求 Payload 可序列化并满足字段类型、ref 格式和上限。允许保存中间状态，例如：

- Task 尚未连接；
- 连接关系尚未形成完整交付路径。

前端不实时展示整图连通性错误，也不阻断“保存版本”。自连接、重复边、成环以及从 Summary
创建出边等单次连线错误仍在用户发起该操作时立即阻止。

### 6.2 提交审批

提交 Candidate 前必须满足：

- 恰好一个 Summary；
- 所有节点标题非空；
- 所有 Task 说明非空；
- 预计时间与估算来源同时为空或同时存在；
- Edge 引用存在的节点；
- 无自连接和重复边；
- Summary 没有出边；
- 每个 Task 至少有一条出边并最终到达 Summary；
- 整个图无环。

客户端只在提交审批时执行完整校验并反馈第一个问题；后端在创建或替换 Candidate 时仍必须重新校验。

### 6.3 序列化隔离

保存 Payload 只能生成 `task-graph-version/v1`：

```text
Task Node  -> ref, type, title, description, estimated_minutes, estimate_source
Summary    -> ref, type, title
Edge       -> ref, source, target
```

以下字段必须在序列化边界被剥离：

```text
status, priority, planned_start_at, assignee_developer_profile_ids,
execution lock_version, comment_count, comments, x/y, zoom, selection
```

Execution 或评论查询刷新只更新只读叠加层，不改变 `dirty`。这是防止 User 间接覆盖执行态的核心前端约束；
后端权限校验是最终安全边界。

## 7. Lease 与并发

### 7.1 共享 Lease

- 进入编辑器时尝试获取 60 秒 Lease；
- 成功后每 30 秒续租；
- 正常退出时主动释放；异常关闭由过期回收；
- `editor_type` 支持 `user | admin`；
- 同一用户的另一个标签页也不能无 token 接管；
- User 界面只显示“客户成员正在编辑”或“Wayline 团队正在编辑”，不展示其他编辑者原始 UUID。

### 7.2 Lease 状态机

```text
loading -> editable -> renewing -> editable
   |          |            |
   v          v            v
read-only <- occupied   lease-lost
   |
   v
retry acquisition
```

Lease 丢失时：

- 立即停用所有结构 mutation；
- 保留内存中的未保存 Working Graph，不自动覆盖；
- 与 Admin 一样允许重试获取 Lease，成功后再次保存；
- 不允许在无 Lease 状态提交或恢复。

### 7.3 Current Version 冲突

保存携带 `expected_current_version_id`。409 表示其他编辑者已经保存了新 Current：

- 不自动重试，不静默覆盖；
- 与 Admin 一样保留本地 Working Graph 并显示冲突错误；
- User 重新加载最新 Current 后再继续编辑；第一版不自动合并图。

## 8. Change 与审批行为

提交动作先确保存在对应的不可变 Version：

1. 没有开放 Change：以 Current 创建 Change；
2. `waiting_review` 或 `changes_requested` 的开放 Change 指向其他 Version：执行 `replace_candidate`；
3. Candidate 已经等于 Current：不重复提交；
4. 替换 Candidate 清空双方对旧 Candidate 的确认与反馈，并回到 `waiting_review`；
5. 提交者不会被自动视为已确认，User 与 Admin 仍需分别确认准确 Candidate；
6. 审批期间可以继续保存新 Version，直到显式替换前都不影响正在审批的 Candidate。

历史恢复也创建新 Version；Published、Candidate 和历史 Version 都保持不可变。

## 9. 视觉与可访问性

编辑器复用 Admin 的交互模型、响应式断点和经过测试的图校验逻辑，但不复制 Admin 的视觉样式：

- Canvas 为 `#000`，面板为 `#111`，检查器为 `#191919`，边框为 `#202020`；
- 不使用渐变、霓虹色、发光阴影或大圆角；
- 普通 Edge 使用 Fog/Ash，选中态通过线宽和 Paper 表达；
- Ember 仅用于主操作和当前选中节点的 2px 左边框；
- Execution 状态使用文字、符号和明度，不使用彩色 Badge；
- Diff 使用 `+ / ~ / -`、实线/虚线和标签，不依赖红绿颜色；
- 所有文案同时提供 `en` 与 `zh-CN`，默认 `en`；
- Node、Edge 和工具栏提供可见的选中或聚焦状态；删除通过 Inspector 中的明确按钮触发；
- 负责人头像支持鼠标 hover、键盘 focus 和点击打开 Profile Popover；点击头像不触发节点选择或拖动；
- 连线模式有可见说明，不能仅用颜色区分合法 target；
- 图画布之外提供只读结构摘要供辅助技术使用，但不形成第二套编辑交互。

## 10. 前端组件与状态边界

实现组件：

```text
GraphEditorPage
├─ GraphEditorHeader
├─ GraphEditorToolbar
├─ GraphCanvas (@xyflow/react)
├─ GraphInspector
│  ├─ VersionInspector
│  ├─ TaskStructureForm
│  ├─ ExecutionReadOnlyPanel
│  ├─ SummaryForm
│  └─ EdgeInspector
└─ LeaseStatusBanner
```

领域逻辑与 React 组件分离：

- `src/domain/task-graph.ts`：创建、复制、规范化和校验；
- `task-graph-editor-canvas.tsx`：ELK 布局、Flow element 转换与画布节点；
- `task-graph-editor-page.tsx`：dirty、selection、connection mode 和浏览器 Mock Lease 状态；
- `WorkbenchProvider`：阶段 2 Mock 的 save/restore/submit/replace 命令；
- 阶段 3 将 Context 命令映射到 typed API Client，不改页面行为。

实施时通过 pnpm 过滤器添加依赖：

```bash
pnpm --filter front-wayline-user add @xyflow/react@^12.12.0 elkjs@^0.12.0
```

不因本功能引入表单库；使用现有 Input、Textarea、Button 与 Dialog primitives。

## 11. 阶段 2 Mock 模型

阶段 2 已将原本只保存 Published Graph 摘要的 Mock 升级为与工作流契约同形的状态：

- Version 保存完整 `version_payload`；
- Workspace 保存 `current / published / change / lease`；
- Execution 与节点评论继续按 `node_ref` 独立保存；
- localStorage Lease 模拟跨标签页占用、30 秒续租、60 秒过期和离页释放；
- Save 使用 `expected_current_version_id` 模拟 409；
- Restore 复制旧 Payload 创建新 ID；
- Submit/Replace 固定 Candidate，并清除旧确认；
- 新 Node 保存后才注册默认 Execution；User 仍不能更新它。

阶段 2 不发起任何真实网络请求。

## 12. 阶段 3/4 目标 API 与后端缺口

当前后端只在 Admin Router 注册 Lease、Version 保存/恢复，并拒绝 User `replace_candidate`。为实现本设计，
阶段 4 需要在 User 前缀补齐：

| Method | User 路径 | 用途 |
| --- | --- | --- |
| `POST` | `/api/v1/delivery-requests/{id}/edit-lease` | 获取共享编辑租约 |
| `PUT` | `/api/v1/delivery-requests/{id}/edit-lease` | 续租 |
| `DELETE` | `/api/v1/delivery-requests/{id}/edit-lease` | 释放租约 |
| `POST` | `/api/v1/delivery-requests/{id}/versions` | 保存结构 Version |
| `POST` | `/api/v1/delivery-requests/{id}/versions/{versionId}/restore` | 恢复为新 Version |
| `POST` | `/api/v1/delivery-requests/{id}/changes/{changeId}/commands` | User 可执行 `replace_candidate` |

同时修改：

- Lease domain 与响应 Schema 的 `editor_type` 从仅 `admin` 扩展为 `user | admin`；
- Service 允许有效 Organization Member 获取 Lease、保存和恢复；
- 所有保存继续校验 Lease owner、token 与 `expected_current_version_id`；
- User `replace_candidate` 继续要求 Membership、开放 Change、lock version 和同 Request Candidate；
- 审计保留 `created_by_type=user` 与真实 Hub User ID；
- `PATCH /api/v1/admin/.../task-execution/nodes/{nodeRef}` 继续仅 Admin 注册；
- `/api/v1/delivery-requests/{id}/task-execution` 继续只有 GET，不能新增 User PATCH；
- User 侧节点评论只保留 `GET .../task-graph/nodes/{nodeRef}/comments`；下线当前 User `POST`；
- 评论写入属于执行侧能力，具体写入 Actor 与接口由后端 Execution 设计维护，不能复用 Hub User 身份；
- User API Client 不实现 `updateExecution` 或 Comment mutation，防止调用面误用。

这些后端变更属于阶段 4，不在阶段 2 实施。

## 13. 测试与验收

### 13.1 领域测试

- 新增 Task 只创建独立节点，不隐式创建 Edge；
- 新增/删除 Node 会同步清理关联 Edge；
- ref 唯一且符合后端格式；
- 自连接、重复边和成环连接被拒绝；
- 完整图校验与后端 `validatePublishable` 规则一致；
- 草稿可保存，非法图不可提交；
- 序列化结果稳定排序且不包含 Execution、评论和坐标；
- Execution/Comment 刷新不改变 dirty；
- Restore 创建新 Version，不修改历史 Version；
- Replace Candidate 清除双方确认。

### 13.2 交互测试

- 获取、续租、释放、占用和 Lease 丢失；
- Admin 占用时 User 只读，User 占用时另一编辑者只读；
- 保存、提交、恢复和 409 冲突；
- Desktop 双栏、1000px 以下单栏和 700px 以下纵向工具栏均保持同一画布交互；
- 键盘选择、连线取消和删除确认；
- 英文默认、中文切换及全部新增文案 key 对齐。

### 13.3 权限验收

- User 能修改 Version Structure；
- User 只能查看 Execution State 与节点评论；
- UI 中没有 Execution 编辑控件或评论输入；
- Mock Context 和阶段 3 User Client 都没有 Execution/Comment mutation；
- Version Payload 不含任何 Execution 字段；
- 阶段 4 后端对 User Execution PATCH 与 Comment POST 返回 404/403，并有越权测试。

### 13.4 工程检查

```bash
pnpm --filter front-wayline-user typecheck
pnpm --filter front-wayline-user lint
pnpm --filter front-wayline-user test
pnpm --filter front-wayline-user build
```

## 14. 实现结论与待审批项

当前实现已按以下阶段 2 图编辑器基线交付，请审批页面与交互后再进入阶段 3：

1. Owner 与 Collaborator 都能编辑 Version Structure；
2. User 与 Admin 共享一个排他 Lease；
3. User 可保存/恢复 Version、提交并替换 Candidate；
4. 提交 Candidate 不自动确认，继续采用 User/Admin 双确认；
5. Execution 与节点评论在 User 端只读，且从 UI、Payload、Client 和后端路由四层隔离写能力；
6. Desktop、Tablet 与 Mobile 都使用和 Admin 相同的 React Flow 画布、点击式连线及检查器交互；
7. 第一版手动保存，不做多人实时协作或图自动合并。
