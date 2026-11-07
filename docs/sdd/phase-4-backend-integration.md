# front-wayline-user 阶段 4：后端接入 SDD

> 状态：执行中（前端接入完成，等待开发环境部署最新后端能力）
>
> 版本：0.8
>
> 日期：2026-10-23
>
> 上游设计：[`phase-3-api-client.md`](./phase-3-api-client.md)

## 1. 阶段目标

把阶段 2 的页面从浏览器 Mock Store 切换到阶段 3 的 typed API Client，使认证、组织、任务分组、
交付需求、任务图、执行态、开发者资料、评论、版本与审批均以后端为事实来源。

## 2. 接入边界

- 页面继续消费 camelCase View Model；Repository/Mapper 负责 snake_case wire contract 转换；
- 登录、注册和 OAuth 成功后写入 Auth Store，受保护路由以可恢复 Session 为准；
- Organization 切换后重新加载该组织的 Task Group 与 Delivery Request；
- 需求详情按需加载 Graph、Execution、Developer、Comment、Version 与 Change；
- 图编辑器进入时获取 Lease，周期续租，退出时释放；保存、恢复与审批命令携带后端要求的并发控制字段；
- 401 由 Client 统一刷新；页面处理 403、404、409 和网络错误，并提供中英文反馈；
- 运行时不再读取 `src/mock/workbench-data.ts`。

## 3. 已知契约限制

Task Group 当前 DTO 没有顺序字段，Controller 也没有 reorder endpoint。因此阶段 2 的分组拖动排序无法
持久化到后端。阶段 4 接入时不得伪装为已保存：在后端增加顺序字段与批量排序接口前，只能保留本地
临时排序，或禁用该交互并给出说明。

当前实现保留分组拖动，并按组织把顺序保存在当前浏览器的 localStorage（`wayline-task-group-order:{organizationId}`），
刷新后仍然生效，完成后提示“分组顺序已保存在此浏览器”。换设备或清除浏览器数据会回到服务端顺序；跨设备同步仍需后端
增加顺序字段与批量排序接口。创建、重命名、删除分组
以及跨分组移动任务均使用真实 API。

2026-11-08 产品决定开放客户回复：需求详情新增「沟通记录」标签，按任务展示完整评论并可回复，调用
`POST /hub/api/v1/delivery-requests/{id}/task-graph/nodes/{nodeRef}/comments`（body `{ content }`）。发送后重新拉取该任务的
评论，不依赖创建接口的响应结构；客户回复可能没有 `developer_profile`，映射时作者回退为“你方团队”。执行态仍只读。
若后端已按阶段 2 设计下线该 User POST，界面会显示后端错误，需要后端恢复或提供新的回复接口。

User Change command 不支持 Admin 端的 `replace_candidate`。用户重复提交候选版本时，前端先按当前
`lock_version` 撤回活动 Change，再创建新 Change；这两个请求不是原子操作。后端若增加 User 可用的
原子替换命令，应改为单请求。

## 4. 实现设计

### 4.1 数据与认证

- `WorkbenchProvider` 启动时恢复 Access/Refresh Token，读取 `/me`，随后加载组织；
- 组织列表的“加载中”与“已加载但为空”必须是两个独立状态；登录完成组织加载后才能进行工作台/
  onboarding 路由判断，已有组织的用户访问 `/onboarding` 时直接返回工作台；
- 创建组织、交付需求和任务分组命令采用 single-flight 防重复提交，对应表单在请求完成前禁用再次提交；
- 组织切换后加载 Task Group 与 Delivery Request；列表接口的 `open_change` 摘要直接驱动待审批入口和列表高亮，不逐条读取 workspace；
- Request 详情按需并行加载发布图、执行态、workspace、版本、Change、开发者资料和只读评论；
- Graph 与 Execution 分别在各自请求返回时立即写入页面状态；负责人资料和各节点评论并发后台加载，不得阻塞执行态或编辑器画布；
- 刷新详情页时，组织级资源与详情资源允许并行加载；组织级响应不得在异步完成后清空已经加载的图、
  完整版本历史或 Change。只有实际切换组织时才同步清理旧组织详情，过期组织响应不得落入当前状态；
- Request 详情中的任务分组仅展示当前归属，不提供修改入口；分组调整统一在需求列表中完成；
- 需求列表中的分组排序与需求跨组拖动均立即更新界面；需求跨组 API 失败时恢复原分组，请求期间只禁止再次拖动同一需求，不阻塞其他列表操作；
- 需求列表对存在 `open_change` 的需求使用左侧强调线并显示审批状态；`waiting_review` 表述为“等待双方确认”，`changes_requested` 表述为“已要求修改”；
- Request 详情允许组织成员修改需求标题和需求描述，通过独立 Content API 携带 `expected_lock_version`
  乐观更新；提交期间禁用表单与按钮，修改不创建图版本，也不改变当前审批状态；
- 后端返回空任务图时，详情页保持 `nodes: []` 的事实，不合成 Summary 占位节点，并显示“任务图尚未建立”；
  进入编辑器后才为缺少 Summary 的工作副本自动创建唯一 Summary，与 Admin 编辑器初始化语义一致；
- 页面只消费 camelCase domain model，`src/lib/api/mappers.ts` 负责 wire contract 转换；
- 登出先调用服务端撤销 Refresh Token，再清除本地 Session；
- 昵称、联系方式和头像上传均调用真实 Profile API。

### 4.2 登录方式

- 邮箱密码登录、注册接入 User API；
- Google 通过 Google Identity Services 获取 credential，再交给 Wayline 后端换取 Session；
- GitHub 使用 S256 PKCE，callback 校验 `state` 后提交 `code` 与 `code_verifier`；
- OAuth Client ID 仅为公开前端配置，分别使用 `VITE_GOOGLE_CLIENT_ID`、
  `VITE_GITHUB_CLIENT_ID`；未配置时不伪造登录结果。

### 4.3 图编辑与审批

- 进入编辑器从后端获取 User Lease，30 秒续租，离开页面尽力释放；Lease 不可用时编辑器只读；
- 编辑器在 Lease 请求和详情数据都完成前不得挂载 React Flow，画布区域显示动态加载状态；Lease API
  错误显示加载失败，`409 Conflict` 表示 Lease 已被占用，此时挂载只读任务图，只有成功取得 Lease
  才启用图结构、节点字段和版本字段编辑；
- 任务图编辑器进入时默认使用应用内全屏布局，用户可从工具栏退出或再次进入全屏；
- 保存草稿与提交确认共享一个 single-flight 写入锁；请求期间显示 pending 文案并禁用写按钮、画布编辑和版本字段，
  成功或失败后解除锁定，防止重复 Version/Change 请求以及保存中继续修改快照；
- 节点可自由新增、连接和删除，保存草稿不要求全图连通，提交审批时才做完整结构校验；
- 浏览器新建任务与连线时生成便于 Agent 引用的紧凑稳定 ref：任务使用 `n_T`、依赖使用 `e_D` 加 9 位
  无歧义随机字符，最终目标优先使用 `n_SUMMARY`；不得使用完整 UUID 作为图内 ref；
- 保存、恢复携带 `expected_current_version_id` 和 `lease_token`；
- Execution、负责人和 Comment 在用户端始终只读；
- 预计工时在详情、图节点、编辑器预览和审批摘要中统一使用 Admin 的显示边界：不超过 60 分钟显示 `MIN`，
  不超过 24 小时显示一位小数的 `HOUR`，更长工时显示一位小数的 `DAY`；
- 审批详情加载服务端结构 diff，并以当前正式版本为底图预览候选任务图；新增、删除、修改的节点与连线使用差异态标记，
  选择变化节点可查看字段修改前后的值；确认、要求修改和撤回携带最新 `lock_version`。

### 4.4 环境

| 构建模式 | API URL 来源 |
| --- | --- |
| development | `.env.development` 的 `VITE_API_BASE_URL` |
| production | `.env.production` 的 `VITE_API_BASE_URL` |

Dev/Prod Session key 也按构建环境隔离，避免 Token 跨环境复用。

### 4.5 C 端文案规范

- 页面以用户任务为中心，使用“需求、交付计划、进度、确认、协作空间”等用户可理解的概念；
- 不向用户展示 Hub、Admin、User App、API、Lease、PKCE、运行态等系统架构或实现术语；
- 不直接展示后端错误、状态枚举和内部资源 ID。错误信息需说明发生了什么，以及用户可以如何继续；
- 版本和变更优先展示名称；确需区分记录时，仅展示短编号作为客户支持参考；
- 中英文遵循同一信息层级，默认语言为英文，中文切换后不得残留英文状态或操作文案。
- 待审批状态只能表述为“等待双方确认”，除非有明确的当前操作者待办事实，否则不得推断或暗示是用户一方尚未确认。
- 路由树提供同步加载的全局错误边界；懒加载页面、渲染或路由异常不得暴露 React Router 默认开发者错误页，
  应显示本地化恢复说明，并提供重新加载和返回首页操作。

### 4.6 FAQ 与版本确认说明

- 新增 `/faq` 帮助页面，并从侧栏与顶部帮助入口访问；
- 以 C 端语言说明“保存版本 → 提交确认 → 双方确认 → 正式计划生效”的完整关系；
- 明确保存版本不会替换正式计划，提交者不会被自动视为已确认，替换确认版本后双方需重新确认；
- 明确“正式发布任务计划”只代表该计划成为双方认可的执行依据，不代表任务已完成，也不等同于软件已部署上线；
- 说明历史恢复会创建新的编辑版本，仍需重新提交并经双方确认后才可正式生效；
- FAQ 提供完整中英文内容，默认语言继续为英文。

### 4.7 开发环境部署依赖

2026-10-22 对开发 Gateway 进行真实写入联调后确认：本地后端已经实现 User 昵称更新、User 登出和
User 任务图编辑能力，但当前开发环境部署仍是旧版本，以下路由返回 404：

- `PATCH /user/api/v1/user/me`；
- `POST /user/api/v1/user/logout`；
- `POST /hub/api/v1/delivery-requests/{id}/edit-lease`。

Edit Lease、保存版本和恢复版本属于同一批 User 图编辑能力；在新后端部署进入开发环境前，用户端图编辑器
会保持只读并显示可理解的提示。登出仍会可靠清除浏览器本地 Session，但旧部署暂时无法撤销服务端
Refresh Token。

该部署差异不通过前端降级或伪造成功规避。最新后端部署完成后，需重新执行昵称、登出，以及
Lease acquire/renew/release、Version save/restore、Change confirm/request changes/withdraw 的完整验收。

### 4.8 CLI 设备授权验证页

- 新增独立路由 `/cli/activate`，不进入工作台导航，也不要求用户先创建组织；页面只要求有效的普通
  Wayline 网页登录态；
- CLI 提供的 `verification_uri_complete` 只负责预填一次性授权码。页面必须先调用
  `POST /user/api/v1/user/cli/device-authorizations/inspect`，只有后端返回仍在等待且未过期的请求后，
  才展示允许与拒绝操作；
- 确认页展示 Wayline CLI、设备名、发起时间、当前登录账号、剩余有效时间和授权能力边界，并要求用户
  核对页面授权码与终端一致；不得显示或接触 `device_code`、CLI Token 或 Refresh Token；
- 用户通过 `POST /user/api/v1/user/cli/device-authorizations/decision` 明确提交 `approve` 或 `deny`；
  URL 参数、页面加载和倒计时结束均不得自动批准；
- `410104` 统一解释为授权码无效、过期或已使用，`410105`/409 解释为请求已经处理；错误文案不暴露
  后端内部实现；提交期间禁用重复操作，过期后只允许输入新授权码；
- 未登录访问时跳转至 `/sign-in?return_to=...`。邮箱密码、Google、GitHub PKCE 以及注册流程均保留经过
  本地路径校验的 return path，成功后返回原授权页；拒绝绝对 URL 和 `//` 开头的开放重定向；
- 授权完成后只提示返回终端，由 CLI 继续轮询并换取凭证；浏览器端不读取或展示 CLI 凭证；
- 页面提供完整中英文内容并遵循默认英文、Axiom 深色终端风格、键盘操作、移动端布局和可读错误反馈。

### 4.9 Wayline Skills 使用指南

- 新增受保护路由 `/skills`，并在工作台侧栏增加 `Skills` 导航入口；
- 页面按照“价值 → 安装 → 浏览器授权 → 首次任务 → 能力边界 → 安全提示”的顺序介绍
  `wayline-workspace`、`wayline-estimate`、`wayline-review`、`wayline-execution` 与 `wayline-cli`；
- 安装来源、命令、Node.js 版本、凭证位置和能力描述必须与 `skill-wayline` 仓库保持一致，不虚构
  API Key、私钥或 Skill 未提供的能力；
- 页面提供完整中英文内容、可复制的 Agent 提示词式代码块、移动端布局和 GitHub 源码链接；
- 明确浏览器设备授权流程、本地凭证保护，以及涉及写入、版本提交和审批时需要用户明确确认。

### 4.10 Cloudflare 部署

- 使用 `wrangler.jsonc` 将 `dist/` 作为 Cloudflare Worker Static Assets 发布，并配置
  `not_found_handling=single-page-application` 支持浏览器路由刷新；
- Worker 名称为 `front-wayline-user`，Cloudflare account 固定为 Wayline 的
  `cc4506e7d5c59bb8eb28efc7c0cac654`；
- Makefile 的 pnpm 操作全部使用 `--filter front-wayline-user`，提供 `build`、`check`、`preview`、
  `cloudflare-whoami`、`deploy-dry-run` 和 `deploy`；
- `cloudflare-whoami`、`deploy-dry-run` 和 `deploy` 默认从 `../back-wayline-ts/.env.dev` 读取凭证；
  凭证文件缺失、Token 为空或 account ID 不匹配时立即失败，禁止回退到本机 Wrangler 登录的个人账号；
- Cloudflare Token 和真实环境文件不得提交，`.wrangler/`、`dist/` 与 `.env*` 保持忽略。

## 5. 验证结果

2026-10-22 执行：

```bash
pnpm --filter front-wayline-user check
```

前端原接入结果：TypeScript、ESLint、33 项 Vitest 与 Vite production build 全部通过。

CLI 设备授权页新增后再次执行完整 `check`：TypeScript、ESLint、36 项 Vitest 与 Vite production build
全部通过。测试覆盖授权 API 路径与请求体、return path 开放重定向防护以及中英文资源键一致性。

Skills 指南、组织路由加载态、创建防重复提交与空任务图语义完成后再次执行完整 `check`：TypeScript、
ESLint、14 个 Vitest 测试文件中的 46 项测试，以及 Vite production build 全部通过；构建产物包含独立的
`skills-page` 懒加载 chunk。

开发 Gateway 的匿名契约探测返回 `401 / 410102`，确认
`POST /user/api/v1/user/cli/device-authorizations/inspect` 已部署且要求登录；未创建真实授权请求，也未改变
服务端数据。允许/拒绝的端到端验收需由 CLI 发起一个真实的一次性授权码后完成。

Cloudflare 部署验证已执行：`make cloudflare-whoami` 确认 Account API Token 归属 `wayline` 且 account ID
为 `cc4506e7d5c59bb8eb28efc7c0cac654`；空凭证文件会被部署保护拒绝；`make deploy-dry-run` 成功读取
`dist/` 的 68 个静态资源并生成可部署包。该验证未执行真实发布，不改变线上版本。

后端本地结果：相关 User/Workflow Router 与 Service 共 33 项 Vitest 通过；OpenAPI 生成校验和全仓
TypeScript typecheck 通过。

开发环境真实 API 已通过：注册、读取个人资料、更新联系方式、创建/读取/重命名组织、创建/读取/重命名/
删除任务分组、创建/读取/移动交付需求、读取 Workspace、Published Graph、Execution、Version 与 Change
列表，以及 Access Token 刷新。昵称更新、User Edit Lease 与 User 登出因 4.7 所述部署差异尚未通过。

## 6. 验收标准

- 刷新页面后 Session 和服务端数据可恢复；
- 所有产品写操作通过真实 API，并正确反映 loading/error/conflict；
- User 无 Execution 和 Comment 写入口；
- Dev/Prod 构建命中各自 Gateway URL；
- CLI 完整链接可预填授权码但不会自动批准，未登录后可登录并返回同一请求；
- 无效、过期、已处理、允许和拒绝五类结果均有明确页面状态，CLI 凭证不会进入浏览器；
- `/skills` 可从侧栏访问，安装、授权、首次任务、四类 Skill 边界及安全提示提供完整中英文内容；
- `pnpm --filter front-wayline-user check` 全部通过；
- 开发环境部署 4.7 所列后端能力，并完成剩余真实 API 验收；
- 全部通过后再进入阶段 4 审批。
