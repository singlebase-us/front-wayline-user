# front-wayline-user SDD 路线图

本目录按交付阶段维护 `front-wayline-user` 的软件设计说明。每个阶段必须先更新对应 SDD，完成评审后才进入下一阶段。

| 阶段 | 文档 | 状态 | 阶段出口 |
| --- | --- | --- | --- |
| 1. 产品范围 | [`phase-1-product-scope.md`](./phase-1-product-scope.md) | 已审批 | 用户端功能、边界和验收口径获批 |
| 2. UI 原型 | [`phase-2-ui-prototype.md`](./phase-2-ui-prototype.md) | 已审批 | 不接后端的完整可操作原型获批 |
| 3. API Client 与认证 | [`phase-3-api-client.md`](./phase-3-api-client.md) | 已审批 | API Client、登录和 Token 机制获批 |
| 4. 后端联调 | [`phase-4-backend-integration.md`](./phase-4-backend-integration.md) | 执行中 | 前端接入完成；等待开发环境部署最新昵称、登出与 User 图编辑能力后完成联调 |
| 5. 组织成员与邮箱邀请 | [`phase-5-organization-invitations.md`](./phase-5-organization-invitations.md) | 执行中 | 成员列表、邀请管理、`/invite` 落地页获批；邮件投递随后端 Resend 配置另行验收 |

## 共同约束

- UI 基线采用 [shadcndashboard/shadcndashboard](https://github.com/shadcndashboard/shadcndashboard)，引入时固定上游 commit，保留 MIT License 和项目要求的来源声明。
- 视觉规则以仓库根目录 [`DESIGN.md`](../../../DESIGN.md) 为最高优先级；模板只提供布局、组件和交互骨架。
- 客户端必须遵循后端当前的 OpenAPI/Zod 契约，不能以历史 PRD 中已经失效的字段覆盖现行契约。
- 每阶段只在上一阶段获批后开始，并在阶段结束时补充实现偏差、验证结果与遗留问题。

