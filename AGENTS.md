# AGENTS.md - front-wayline-user

## Project overview

Wayline 客户侧交付协作中心，基于 Vite 8、React 19 和 TypeScript。当前处于阶段 4，认证、组织、
交付需求、任务图、执行态、开发者资料、版本与审批均通过 Gateway 的真实 User/Hub API 获取；阶段 5
（组织成员列表与定向邮箱邀请，见 `docs/sdd/phase-5-organization-invitations.md`）已完成前端实现。

- Package manager: pnpm 10.30.3
- Routing: `react-router` + `createBrowserRouter`
- UI primitives: Base UI / shadcn-style components
- Styling: Tailwind CSS v4 + `src/css/globals.css`
- API: Axios typed client in `src/lib/api/`
- State: React context + Zustand authentication store
- i18n: English and 简体中文，默认 English
- Task graph: React Flow + ELK

## Commands

从 monorepo 根目录使用过滤器：

```bash
pnpm --filter front-wayline-user dev
pnpm --filter front-wayline-user typecheck
pnpm --filter front-wayline-user lint
pnpm --filter front-wayline-user test
pnpm --filter front-wayline-user build
pnpm --filter front-wayline-user check
```

新增或移除依赖也必须使用 `pnpm --filter front-wayline-user`。不要引入 npm、Yarn 或 Bun lockfile。

## Architecture

- `src/views/wayline/`：Wayline 页面；
- `src/components/wayline/`：Wayline 业务组件；
- `src/layouts/wayline/`：登录与工作台布局；
- `src/routes/Router.tsx`：全部产品路由与认证守卫；
- `src/context/workbench-context.tsx`：页面使用的业务用例入口；
- `src/domain/`：camelCase 页面领域模型和任务图规则；
- `src/lib/api/`：Gateway Client、wire types、service 和 mapper；
- `src/stores/auth-store.ts`：按环境隔离的浏览器 Session；
- `src/i18n/index.ts`：配对的中英文资源；
- `docs/sdd/`：各阶段 SDD；
- `src/api/`、`src/views/apps/` 等目录是上游模板参考，不是 Wayline 产品数据源。

## Development rules

1. 先读取仓库根目录 `../DESIGN.md` 和对应阶段 SDD；保持 Axiom 深色终端风格。
2. 产品页面不得直接使用 Mock 数据；API 调用集中在 `src/lib/api/services.ts`，wire/domain 转换集中在 mapper。
3. 用户可编辑任务图结构，但 Execution、负责人和节点评论均属于只读执行态。
4. 所有可见文案必须通过 i18n，并同时提供 `zh-CN` 与 `en`；默认语言保持 English。
5. 用户端使用 C 端表述，不暴露 Hub、Admin、Lease、PKCE、内部 ID 或后端枚举等实现术语。
6. 复用 `src/components/ui/` 原语；图编辑器使用 React Flow，不另建平行组件体系。
7. 保留 API 的 Dev/Prod URL 分离，不提交 `.env.development`、`.env.production` 或任何凭证。
8. 修改完成后至少运行 `pnpm --filter front-wayline-user check`。

## Git and workspace safety

- 工作区可能包含用户修改；不要覆盖或清理不相关内容。
- 使用 `apply_patch` 编辑文件。
- `dist/`、`node_modules/` 和 `.env*`（除 `.env.example`）不得提交。
