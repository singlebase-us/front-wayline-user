---
name: shadcn-dashboard-free
description: Guide for developing the Wayline user frontend built from the shadcn dashboard foundation.
---

# Wayline User Frontend Guide

Use this guide for pages, routes, forms, navigation, API integration, i18n, and task-graph work in
`front-wayline-user`.

## Architecture

- Product pages: `src/views/wayline/`
- Product components: `src/components/wayline/`
- Routes and guards: `src/routes/Router.tsx`
- Business context: `src/context/workbench-context.tsx`
- Typed Gateway client: `src/lib/api/`
- Domain models: `src/domain/`
- Authentication state: `src/stores/auth-store.ts`
- English and Chinese resources: `src/i18n/index.ts`
- Stage design documents: `docs/sdd/`

Legacy dashboard examples under `src/views/apps/`, `src/api/`, and related directories are references only.
Wayline product features use the real User/Hub Gateway APIs and must not be wired to the template Mock layer.

## Rules

1. Read `../DESIGN.md` and the relevant SDD before changing product UI.
2. Use existing Base UI/shadcn primitives and Lucide icons.
3. Keep snake_case wire contracts in the API layer and camelCase models in product components.
4. Add every visible string to both English and Simplified Chinese resources; English remains the default.
5. Use customer-facing terminology and do not expose internal architecture terms.
6. Task graph editing may change graph structure, but execution state, assignees, and node comments are read-only.
7. Keep development and production API configuration separate and never commit real environment files.
8. Use pnpm filters from the monorepo root and run:

```bash
pnpm --filter front-wayline-user check
```

