# Wayline Hub

Wayline 客户侧交付协作中心。当前处于阶段 4：页面已接入真实 User/Hub API。

客户界面支持 English 与简体中文，首次访问默认使用 English，手动切换后会在浏览器中保存偏好。

## 本地开发

```bash
pnpm install --frozen-lockfile
pnpm --filter front-wayline-user dev
```

登录页需要使用已注册的 Wayline Hub 账号。开发与正式构建分别读取 `.env.development` 和
`.env.production` 中的 `VITE_API_BASE_URL`。

GitHub 与 Google 登录为可选能力，分别配置 `VITE_GITHUB_CLIENT_ID` 和
`VITE_GOOGLE_CLIENT_ID` 后启用；后端必须配置相同提供商，GitHub callback URL 为
`<frontend-origin>/oauth/github/callback`。

## 质量检查

```bash
pnpm --filter front-wayline-user check
```

新增或移除依赖时同样使用过滤器，例如 `pnpm --filter front-wayline-user add <package>`。

## 设计与范围

- 视觉基线：仓库根目录 `DESIGN.md`
- 分阶段设计文档：[`docs/sdd/`](./docs/sdd/README.md)
- UI 基础：[Shadcn Dashboard](https://shadcndashboard.dev/)

第三方许可证见 [`LICENSE`](./LICENSE)。

