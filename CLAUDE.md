# CLAUDE.md

本项目是 Wayline 客户侧交付协作中心。技术栈为 Vite 8、React 19、TypeScript、Tailwind CSS v4、
Base UI、React Router、Axios、Zustand、i18next 和 React Flow。

## 核心约束

- 使用 pnpm，并从 monorepo 根目录执行 `pnpm --filter front-wayline-user <script>`；
- Wayline 页面位于 `src/views/wayline/`，路由位于 `src/routes/Router.tsx`；
- 真实 Gateway API 封装在 `src/lib/api/`，不要为产品功能接回模板 Mock；
- 页面使用 camelCase domain model，snake_case wire contract 只停留在 API 层；
- 所有产品文案同时维护 English 与简体中文，默认 English；
- 遵循 `../DESIGN.md` 的 Axiom 深色终端视觉；
- 用户可以编辑任务图结构，但不可修改执行态；节点评论只能在需求详情的「沟通记录」中回复（2026-11-08 起）；
- `.env.development` 和 `.env.production` 分别提供开发、正式 API URL，均不得提交；
- 设计与阶段状态以 `docs/sdd/` 为准。

提交前运行：

```bash
pnpm --filter front-wayline-user check
```
