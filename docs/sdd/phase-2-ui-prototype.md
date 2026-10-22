# front-wayline-user 阶段 2：UI 原型 SDD

> 状态：已审批（2026-10-22）
>
> 版本：1.2
>
> 日期：2026-10-22
>
> 上游范围：[`phase-1-product-scope.md`](./phase-1-product-scope.md)

## 1. 阶段目标

在不访问 Wayline 后端的前提下，交付一套能够演示客户核心链路的响应式 SPA。页面通过浏览器内 Mock Store 读写与现行后端契约同形的领域数据；阶段 3 只替换认证和数据传输层，不重写产品页面。

## 2. 技术基线

- 模板：[shadcndashboard/shadcndashboard](https://github.com/shadcndashboard/shadcndashboard) commit `386235c3199168fa743db593d7acf014a40f1ca1`；
- React 19、Vite 8、TypeScript 6、React Router 7；
- `@xyflow/react` 负责图交互，ELK 负责确定性横向 DAG 布局；
- i18next 与 react-i18next 提供简体中文/英文资源、语言切换和偏好持久化；
- Tailwind CSS v4 与模板内的 shadcn/Base UI primitives；
- JetBrains Mono Variable；
- Vitest 用于纯领域与筛选逻辑测试；
- pnpm 10.30.3 与 `pnpm-lock.yaml` 为依赖事实来源；所有项目命令统一使用 `--filter front-wayline-user` 定位包。

模板的 Blog、Notes、Tickets 和组件展示代码不会注册到产品路由。保留其源码不代表 Wayline 提供这些能力；生产 bundle 通过 lazy routes 排除未引用页面。

## 3. 页面与路由

| 路由 | 页面 | Mock 交互 |
| --- | --- | --- |
| `/sign-in` | 登录 | 邮箱密码、Google/GitHub 演示登录 |
| `/sign-up` | 注册 | 创建 Mock HubUser 后进入组织引导 |
| `/oauth/github/callback` | OAuth 回调 | 展示 PKCE 校验状态后进入 Hub |
| `/onboarding` | 创建组织 | 创建 Organization 与默认任务分组 |
| `/` | 工作概览 | 最近需求、页面范围摘要、待审批入口 |
| `/requests` | 需求树 | 默认展开的分组树、搜索与状态筛选、分组排序、需求跨分组拖动、创建需求与分组 CRUD |
| `/requests/:requestId` | 需求详情 | 移动分组、Published DAG、只读执行态与评论、历史版本、编辑入口 |
| `/requests/:requestId/graph` | 共享图编辑器 | Current Graph 结构编辑、Version 保存、提交或替换 Candidate |
| `/requests/:requestId/reviews/:changeId` | 审批详情 | Diff、确认、要求修改、撤回 |
| `/settings/profile` | 个人资料 | 编辑昵称与联系方式、头像预览；登录用户名和邮箱只读 |
| `/settings/organization` | 组织设置 | 新建、切换和重命名组织 |

## 4. 状态架构

`WorkbenchProvider` 暂时拥有：

- Mock Session 与当前 HubUser；
- Organization 和当前组织选择；
- Task Group 与 Delivery Request；
- Published/Current Task Graph、不可变 Version、共享 Edit Lease 和独立 Task Execution；
- Developer Profile、只读 Node Comment；
- Delivery Version、Change 和 Diff。

页面只调用 Context 暴露的查询结果和命令，不直接修改 Mock 数组。阶段 3 将这些命令收敛为 query/mutation hooks，并接入 typed API client。

## 5. 关键交互规则

- 注册用户从零组织状态进入 onboarding；登录演示账号进入包含两个组织的数据集；
- 已有组织的用户可从全局组织选择器或组织设置页新建组织；创建成功后自动成为 Owner、生成默认任务分组并切换到新组织；
- 默认分组只能读取，普通分组可创建、重命名和删除；删除时需求迁移到默认分组；
- 分组树默认全部展开；hover/focus 分组或需求行时在左侧显示拖动把手；分组拖动只改变当前组织内的顺序；
- 分组右侧“＋”直接创建归属该分组的需求；分组管理按钮打开就地 Popover，普通分组可重命名或发起删除；
- 删除普通分组必须经过确认对话框，确认文案说明其需求会迁移到默认分组；默认分组不可重命名或删除；
- Delivery Request 只能由用户创建和拖动到其他分组，状态由 Mock 后台事实提供；
- 需求详情中的 Published Graph 使用与编辑器相同的 React Flow Node、Edge 和 ELK 横向布局，关闭结构修改但保留选择、缩放、平移与定位；User 端所有任务图均不显示 MiniMap；独立编辑器允许修改 Current Graph 的 Version Structure；
- 浏览器 Mock 通过 localStorage 模拟跨标签页排他 Lease；获取失败时编辑器降级为只读，仍可浏览 Current Graph；后端接入后与 Admin 共享服务端 Lease；
- User 可新增、删除、编辑 Task/Summary Node 及 Dependency Edge，可保存或恢复 Version，并提交或替换 Candidate；
- Execution State 按 `node_ref` 叠加展示；状态、优先级、负责人、计划开始时间和节点评论始终只读，且不进入 Version Payload；
- 详情与编辑画布的 Task Node 共用 Admin 风格负责人头像组；User hover 可识别负责人，点击头像可查看包含简介、技术栈与专业优势的只读 Developer Profile；
- 保存允许不完整草稿；提交审批前必须通过唯一 Summary、无环、无重复边、所有 Task 通向 Summary 等完整校验；
- 提交 Candidate 不自动确认；替换 Candidate 会清除 User/Admin 对旧 Candidate 的确认；
- 画布节点坐标只用于本次浏览，不持久化到 Version；
- 节点评论属于 Execution 只读面；User 只能分页查看，界面和 Mock Context 均不提供新增、编辑或删除命令；
- 审批确认只针对固定 Candidate；当 Admin 已确认时，User 确认将 Mock Change 推进到 `applied`；
- 用户资料中的昵称、联系方式和头像可编辑；登录用户名与邮箱保持只读；保存昵称后立即同步侧栏和审批记录；
- 首次访问固定使用英文，语言切换写入 `wayline-user-language`；界面、日期和内置 Mock 内容随语言变化，用户输入保持原文，缺失翻译回退到英文。

## 6. 视觉实现

- `DESIGN.md` 的暗色单主题覆盖模板默认主题；
- 页面背景、主表面、抬升表面与边框依次使用 `#000 / #111 / #191919 / #202020`；
- 容器和控件统一 2px 圆角，无渐变和明显阴影；
- Ember `#da5c2c` 只用于主操作、当前节点左边框、进度条与审批强调；
- 状态使用中性文字、符号和边框表达；
- 桌面使用固定侧栏，移动端使用抽屉导航；详情页 Published Graph 与编辑器共享 React Flow 视觉语言，并保留节点检查器。
- 图编辑器与 Admin 保持同一结构编辑交互：桌面使用“画布 + 右侧检查器”，1000px 以下把检查器堆叠到画布下方，700px 以下将同一工具栏纵向排列；User 端任务图不显示 MiniMap；
- 图编辑交互与 Admin 一致，但视觉完全遵循 `DESIGN.md`：无渐变、无彩色状态卡，依靠中性色、符号和边框表达状态。

图编辑器完整设计见 [`phase-2-graph-editor-design.md`](./phase-2-graph-editor-design.md)。

## 7. Mock 场景

- 两个可切换组织；
- `planning / developing / completed` 三种需求状态；
- Current 与 Published 不同的交付需求；
- Admin 已确认、等待 User 确认的 Change；
- 同时包含新增和更新节点的 Version Diff；
- 四个节点、五条边、不同执行状态和多负责人；
- 有评论和无评论节点；
- 空 Task Graph 的新需求；
- User 获取 Lease 后新增任务、编辑结构、保存 Version、提交 Candidate；
- Admin/User 占用 Lease、Lease 过期和 Current Version 409 冲突；
- 不完整草稿允许保存但不能提交，以及历史 Version 恢复为新 Version；
- Execution 数据变化只刷新只读叠加层，不使结构 Version 变脏；
- 注册后无组织的 onboarding。
- 中英文切换、刷新后语言偏好恢复，以及英文 Mock 需求、任务、评论、版本与 Diff。

## 8. 验证计划

- `pnpm --filter front-wayline-user typecheck`；
- `pnpm --filter front-wayline-user lint`；
- `pnpm --filter front-wayline-user test`；
- `pnpm --filter front-wayline-user build`；
- 本地预览检查登录、概览、列表、详情、审批、设置和移动端断点；
- 检查页面不请求 Wayline 后端；
- 检查生产路由不残留模板示例入口或浅色主题切换；
- 检查中英文资源、英文默认语言与回退、偏好持久化、`html[lang]` 和本地化日期。
- 检查图校验、Version 序列化、Lease 状态机和与 Admin 一致的响应式编辑布局；
- 检查 User 界面、Context 与后续 API Client 均不存在 Execution 或 Comment mutation。

阶段 2 当前验证结果：

| 检查 | 结果 |
| --- | --- |
| `pnpm install --frozen-lockfile` | 通过，锁文件可重复安装 |
| `pnpm --filter front-wayline-user typecheck` | 通过 |
| `pnpm --filter front-wayline-user lint` | 通过，0 warning |
| `pnpm --filter front-wayline-user test` | 通过，5 个测试文件 / 17 个测试（含图模型、连线成环、独立节点定位、估算字段配对、规范化与组织内分组排序） |
| `pnpm --filter front-wayline-user build` | 通过，Vite 8.3.5 生产构建成功 |
| i18n 资源对齐 | 通过，`zh-CN` 与 `en` key 集合一致，界面与 Mock 内容英文翻译测试通过 |
| `pnpm audit` | 通过，生产与开发依赖均为 0 个已知漏洞 |
| pnpm Docker 多阶段构建 | 通过，依赖安装、过滤器构建与 nginx 镜像阶段均成功 |
| 图画布生产构建 | 通过，详情页 Published Graph 与 `/requests/:requestId/graph` 共用 React Flow 节点、边和 ELK 布局实现 |
| 后端隔离 | 产品入口、页面、Context 与 Mock 中不存在 `fetch`、Axios 或 `/api/v1` 调用 |
| 模板清理 | 示例路由不再注册，生产 bundle 不包含 Blog、Notes、Tickets 或旧 Dashboard |

已完成的增补包括：版本 Payload Mock、结构保存、历史恢复、Candidate 创建/替换、点击式连线、ELK
自动布局、跨标签页 Mock Lease、只读 Execution、只读评论、双语文案和响应式编辑布局。Lease 与
Context 命令将在阶段 3 映射为 typed API client；服务端权限与竞争测试属于阶段 4。

当前执行环境没有可用的浏览器预览工具，因此没有完成截图级视觉回归；已完成响应式 CSS、生产构建与路由可达性检查。阶段 2 审批时建议在本地浏览器重点检查 390px、768px 和 1440px 三个宽度。

## 9. 阶段出口

用户审批当前阶段 2 页面结构、视觉方向和交互后，才进入
`phase-3-api-client-auth.md`，开始认证与 API Client 设计开发。

