# front-wayline-user 阶段 3：API Client 与认证 SDD

> 状态：已审批
>
> 版本：0.2
>
> 日期：2026-10-22
>
> 上游设计：[`phase-2-ui-prototype.md`](./phase-2-ui-prototype.md)、[`phase-2-graph-editor-design.md`](./phase-2-graph-editor-design.md)

## 1. 阶段目标

建立真实后端接入所需的传输层和认证会话，但暂不替换页面中的 Mock Store。阶段 3 交付：

- 开发、正式构建使用不同 Gateway URL；
- 与 Admin 一致的 Bearer Token 注入、Access Token 过期处理、401 刷新和单飞刷新；
- Hub User 登录、注册、Google/GitHub OAuth 的 typed API；
- 当前页面范围所需的 User、Organization、Task Group、Delivery Request、Task Graph、Execution、Developer Profile、Comment 和 Workflow API；
- 明确记录前端产品能力与现有后端契约的差异，避免阶段 4 用 Mock 掩盖服务端缺口。

阶段 3 不把页面切换到真实 API；页面数据接入、加载态和错误态属于阶段 4。

## 2. 环境模型

User 端采用 **Vite 构建环境**，不提供 Admin 的运行时 DEV/PROD 切换按钮：

| 构建模式 | 配置文件 | `VITE_API_BASE_URL` 默认值 |
| --- | --- | --- |
| development | `.env.development` | `https://test.back.wayline.studio` |
| production | `.env.production` | `https://back.wayline.studio` |

2026-11-08 核对 Cloudflare 配置：Gateway 已关闭 `workers.dev` 入口，默认地址使用上述自定义域名。

业务 Service 只使用 `apiBaseUrl`，不读取 `MODE`、不拼接环境域名。部署系统可以覆盖
`VITE_API_BASE_URL`；允许绝对 HTTP(S) URL，也允许以 `/` 开头的同源反向代理路径。Base URL 在启动时
去掉末尾 `/` 并校验，错误配置直接阻止应用启动。

开发和正式 Session 使用 `wayline-user-session:{environment}` 分离，避免在同源调试场景中把 Dev
Token 发送到 Prod Gateway。

## 3. 认证与 Token 生命周期

登录/注册/OAuth 成功后，Store 保存：

- Access Token 及其绝对过期时间；
- Refresh Token 及其绝对过期时间；
- 后端返回的 Hub User Identity。

Access Token 恢复时预留 30 秒安全窗口。Access Token 已过期但 Refresh Token 有效时，页面启动可调用
`ensureAuthenticated()` 刷新；Refresh Token 过期则整段 Session 作废。

Authenticated Client 为每个请求添加 `Authorization: Bearer <access-token>` 和
`Accept: application/json`。普通请求收到 401 后：

1. 同一时刻只发起一个 `POST /user/api/v1/user/token/refresh`；
2. 并发失败请求等待同一个 Promise；
3. 刷新成功后，各请求仅重试一次；
4. 刷新失败时清空 Session，并跳转 `/sign-in`；
5. 登录、注册、OAuth 和 Refresh 请求本身不触发刷新，防止循环。

## 4. Client 分层

| 文件 | 职责 |
| --- | --- |
| `src/lib/api/config.ts` | 环境 URL 读取、验证与 URL 拼接 |
| `src/lib/api/errors.ts` | Axios/Gateway 错误统一为 `ApiError` |
| `src/lib/api/types.ts` | 后端 wire contract，保留 snake_case |
| `src/lib/api/client.ts` | Axios 实例、Bearer 拦截器、401 刷新和认证恢复 |
| `src/lib/api/services.ts` | 按领域组织的 typed endpoint functions |
| `src/stores/auth-store.ts` | Token、过期时间和 Identity 持久化 |

Wire types 不直接复用页面 camelCase model。阶段 4 在 Repository/Mapper 边界进行转换，避免 API 字段
泄漏到组件，也避免为了页面方便而误写后端契约。

## 5. API 范围

阶段 3 Client 已覆盖现有且符合产品权限的端点：

- Auth：login、register、Google OAuth、GitHub OAuth、refresh；
- Profile：me、nickname、contact、avatar upload/set；
- Organization：list/get/create/update；Member：list（带展示名，见 `phase-5-organization-invitations.md`）；
- Organization Invitation：create/list/resend/revoke，以及匿名的 preview 与 accept；
- Task Group：list/create/rename/delete；
- Delivery Request：list/get/create/move group；
- Developer Profile：list/get/batch get；
- Task Graph 与 Task Execution：只读；
- Node Comment：只暴露 list，不暴露后端现有的 create；
- Workflow：workspace、lease acquire/renew/release、version save/list/get/restore/diff、change create/list/get，以及 User 允许的
  confirm/request_changes/withdraw 命令。

## 6. 后端契约复核

2026-10-22 复核最新 `back-wayline-ts` 后，阶段 3 发现的能力缺口已补齐：

| 产品能力 | 最新后端状态 | Client 状态 |
| --- | --- | --- |
| User 编辑并保存任务图 | User workflow 已开放 lease、save、restore；Lease editor 支持 `user \| admin` | 已封装 |
| User 编辑昵称 | `PATCH /user/api/v1/user/me`，请求体为 `{ username }` | 已封装 |
| User Logout 撤销 Refresh Token | `POST /user/api/v1/user/logout` | 已封装 |
| User 不可新增节点评论 | 后端仍存在 User comment create | Client 继续只暴露 list，不提供写方法 |

阶段 4 可以接入图编辑、昵称保存和服务端登出。评论权限继续由前端能力面收紧；建议后端同步移除
Hub User comment create，避免绕过 UI 直接调用。

## 7. 安全与错误约束

- Token 不写入日志、URL 或错误消息；
- Client 不信任浏览器注入的 User ID，由 Gateway 从 Bearer Token 建立可信身份；
- 401 只重试一次；403 不刷新 Token；409 保留给页面处理版本、Lease 或审批冲突；
- `ApiError` 保留 HTTP status、业务 code、request ID 和 details，阶段 4 用 i18n 映射用户提示；
- User Client 不提供 Execution 写方法和 Comment 写方法。

## 8. 验收标准

- `pnpm --filter front-wayline-user check` 全部通过；
- 测试证明 Dev/Prod 默认 Gateway 不同，Base URL 校验正确；
- 测试证明 Access/Refresh Token 的恢复、过期和身份更新持久化正确；
- API Service 路径与当前后端 Controller 契约逐项核对；
- 阶段 2 页面仍使用 Mock Store，视觉和交互不发生变化；
- 等待阶段 3 审批后再进入阶段 4。
