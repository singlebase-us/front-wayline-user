# front-wayline-user 阶段 5：组织成员与邮箱邀请 SDD

> 状态：执行中（前端实现完成，等待开发环境部署阶段 5 后端契约）
>
> 版本：0.1
>
> 日期：2026-10-24
>
> 上游设计：[`phase-4-backend-integration.md`](./phase-4-backend-integration.md)、后端
> [`sdd-organization-invitation.md`](../../../back-wayline-ts/docs/sdd/sdd-organization-invitation.md)

## 1. 阶段目标

让客户在网页端看见组织的成员构成，由 Owner 或邀请人发起定向邮箱邀请、重发与撤销，并让受邀者
（包括尚未注册的人）能从链接一路走到进入工作台。

本阶段不实现角色管理、Owner 转让或广域加入链接；这些继续留在阶段 1 的既有边界内。

## 2. 契约依赖

- `GET /hub/api/v1/organizations/:id/members`：返回带 `username`（可空）的成员视图；
- `GET|POST /hub/api/v1/organizations/:id/invitations[/:invitationId/{resend,revoke}]`：邀请列表、创建、重发、撤销；
- `GET /hub/api/v1/invitations?token=` 与 `POST /hub/api/v1/invitations/accept`：匿名可读的预览与登录后的接受；
- 成员展示名由后端补齐：用户服务提供内部批量查询路由，hub 侧以 UserDirectory + KV 缓存消费；前端不自行
  跨服务查资料，也不得为补名发起 N 次请求。

## 3. 一次性邀请链接

- 后端只在 create/resend 的 201 响应体里返回 `invite_token`（32–64 字符），列表、预览、接受、审计与日志
  均不返回；
- 前端拼链接：`buildInviteUrl(window.location.origin, token)` 生成 `${origin}/invite?token=…`。hub 不知道
  部署地址，因此后端不返回完整 URL，前端也不引入新的 origin 环境变量；
- token 仅存在于这一次调用的内存里：不写入 Workbench Context state、不进 Zustand、不落
  `localStorage`/`sessionStorage`；`mapOrganizationInvitation` 只映射视图字段，结构上就把 `invite_token`
  丢弃，弹窗与列表后续渲染拿到的是没有 token 的邀请记录；
- 弹窗第二步展示链接与复制按钮，并明确「这条链接只显示一次」；关闭弹窗即清空 grant。

## 4. 落地页与路由

- `/invite` 是顶层公开路由，与 `/oauth/github/callback` 同级，不进入 `AuthenticatedRoute`，也不进入
  `WorkspaceRoute`——受邀者此刻可能既没有账号也没有组织；
- token 从 `useSearchParams()` 读取，长度不在 32–64 区间直接判定为无效，不发请求；
- 页面状态由纯函数 `decideInvitationRoute({ ready, hasUser, previewStatus, invalid })` 决定，渲染
  `checking / invalid / unusable(expired|revoked|accepted) / signIn / join` 五种形态；
- 未登录时 CTA 跳 `signInPath(returnTo)` 与 `signUpPath(returnTo)`，`returnTo` 保留 `pathname + search`，
  因此 token 能穿过登录与注册链路；沿用既有的开放重定向防护，不接受绝对 URL 或 `//` 开头路径；
- 接受成功后先重排组织列表再跳工作台。若缺少这一步，`WorkspaceRoute` 会因为组织数为 0 把新成员
  踢回 `/onboarding`；
- 已是成员（`422004`）不报错，直接进入组织；过期、撤销、已被接受与无效链接各自有独立文案。

## 5. 可见性与降级

- 成员行显示 `username ?? t('organization.memberAnonymous')`，绝不渲染 `hub_user_id` 或任何内部 ID；
  匿名行按加入时间指代；
- 后端补不到用户名时返回 `username: null` 且页面仍是 200，前端不做二次兜底查询；
- 邀请行显示脱敏邮箱、状态、有效期与邀请人展示名；
- 重发与撤销按钮只对「当前用户是 Owner」或「该行邀请由当前用户本人发出」出现，与后端权限矩阵一致，
  避免摆出必然 403 的操作；撤销需要二次确认；
- 错误码 `422001`–`422005` 映射为邮箱非法、邀请配额已满、链接已失效、你已是成员、发送太频繁。

## 6. 投递文案的诚实性

后端已接入 Resend：三项配置齐备时创建/重发的响应里 `delivery_status` 会是 `sent` 或 `failed`，缺任一项时工厂
不装配发信端口，响应保持 `queued`。界面因此不能再用一句固定文案概括投递情况，必须按这一次调用的
`deliveryStatus` 说话：

- 生成链接后的对话框：`sent` → 「已把邀请邮件发给 {脱敏邮箱}」；`failed` → 「邮件发送失败，请把下面的链接直接
  发给对方」；`queued` → 「这个工作区还没开通邮件通知，请把下面的链接直接发给对方」；
- 邀请列表只在 `pending` 行追加投递标记（`organization.deliveryState.*`）：已发送 / 发送失败 / 未通过邮件投递。
  已接受的行不再标记——接受后邮箱被清空，此时的 `delivery_status` 不再描述当前状态；
- `linkOnceWarning` 与投递无关，始终保留：链接只显示一次，`queued` 的邀请若没复制过就只能重发。

分区底部那句静态提示已删除，避免在邮件已经开通的工作区里继续声称「暂未开通」。

占位符回归：i18next 只替换 `{{name}}`，早期文案里混进了单花括号的 `{date}`/`{name}`/`{email}`，界面上会原样
露出占位符。已在 `src/i18n/index.test.ts` 增加守卫，两种语言的资源串里不允许出现单花括号占位符。

## 7. 实现清单

- API：`src/lib/api/types.ts`、`services.ts`（`organizationMembersApi`、`organizationInvitationsApi`、
  `invitationsApi`）、`mappers.ts`、`user-facing-error.ts`；
- 领域与状态：`src/domain/workbench.ts`、`src/context/workbench-helpers.ts`（`buildInviteUrl`）、
  `src/context/workbench-context.tsx`（`loadOrganizationAccess`、`inviteMember`、`resendInvitation`、
  `revokeInvitation`、`previewInvitation`、`acceptInvitation`）；
- 视图：`src/views/wayline/organization-settings-page.tsx` 成员与协作者邀请分区、
  `src/components/wayline/invite-member-dialog.tsx`、`src/views/wayline/invitation-accept-page.tsx`；
- 路由与守卫：`src/routes/Router.tsx`、`route-guards.ts`、`src/lib/auth-return.ts`（新增 `signUpPath`）；
- 成员与邀请只在组织设置页按需加载，不并入切组织时的批量资源加载；切换组织、注册、登出会重置该状态，
  过期的组织响应不写入当前 state；写操作走 keyed single-flight 防重复提交。

## 8. 部署依赖

开发环境与生产环境要看到成员展示名，需要后端侧先就位：

- `back-wayline-ts/.env.dev` 与 `.env.prod`（均不入库）需含
  `HUB_SERVICE_BINDINGS="oss,user"` 和 `HUB_USER_DIRECTORY_CACHE_TTL_SECONDS`，随后执行 `make cf-config`；
- 本地 compose 需带 `HUB_USER_SERVICE_URL` 与 hub 对 user 的 `depends_on`；
- 两项都未配置时 hub 退化为 `username: null`，邀请功能本身仍可用。

## 9. 验证计划

- 每轮执行 `pnpm check`（typecheck + ESLint `--max-warnings 0` + Vitest + Vite production build）；
- 单元测试覆盖：API 路径与请求体、一次性 token 只出现在 create/resend、mapper 丢弃 token、
  `buildInviteUrl` 的本地带端口与生产 origin、`decideInvitationRoute` 分流、带 token 的 return_to
  不被截断、邀请错误码中英文映射、以及中英文键集一致；
- 浏览器端到端：组织设置页出现本人 Owner → 邀请并复制链接 → 无痕窗口打开 `/invite?token=…` 显示组织名 →
  注册后回到落地页加入 → 落在工作台且成员列表出现新用户 → 重复接受提示失效 → 非 Owner 看不到他人邀请的
  操作按钮；
- 不可验证项必须显式说明：Resend 未配置，真实邮件送达与 `delivery_status` 从 `queued` 变为 `sent` 不在
  本阶段验证范围。
