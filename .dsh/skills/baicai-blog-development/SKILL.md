---
name: baicai-blog-development
description: "Use when modifying or reviewing BaicaiBlogs UI, content modules, shared visual components, permissions, API contracts, or deployment-facing behavior."
whenToUse: "Use inside the BaicaiBlogs workspace for changes to the C-end site, Admin SPA, articles, notes, moments, comments, uploads, roles, or shared UI primitives. Do not use for unrelated projects."
---

# BaicaiBlogs Development

## Authority and reading order

Read these files before editing:

1. `AGENTS.md`
2. `docs/architecture/design-philosophy.md`
3. `docs/architecture/invariants.md`
4. `docs/architecture/roles.md`
5. `docs/architecture/resources.md`
6. The relevant `docs/architecture/frontend.md`, `backend.md`, or `operations.md`

If this skill and the repository documents disagree, stop and resolve the conflict before editing. The repository documents and tests are the source of truth.

## Surface routing

| Request | Surface |
|---|---|
| Articles, notes, moments, comments, public UI | C-end `apps/web` |
| Article author/admin directory and detail | C-end routes `/articles/manage` and `/articles/manage/[slug]` |
| Console pages, settings, editor, operations | Admin SPA `apps/admin` |
| API, persistence, authorization | `my-blog-backend` |
| Server, credentials, deployment, incident | Load `baicai-cloud-operations` first |

If the user mentions only “文章模块 / 样式 / 布局” and does not say admin / 管理端 / 后台, inspect the C-end route first. Do not silently redirect the task to the Admin SPA.

## Non-negotiable project rules

- Article and note modules are independent in page layout and reading layout. They share `ArchiveItemCard` and other primitives, not whole page skeletons.
- Do not make a mode/data/filter option change card geometry, text height, typography, meta, tag position, or reading grid.
- Card geometry, title line-height, meta and foot positioning belong to the canonical renderer or shared token layer. Do not patch one page with a more specific CSS rule.
- Glass effects must go through `GlassSurface`; pages must not maintain page-specific backdrop-filter selector lists.
- `MomentCard` and `MomentOverlay` reuse the same resource composition. The overlay must use a Portal, preserve the original anchor, and keep the comments flat (no nested threads). Do not re-add nested replies or animation that moves the expanded resource away from its anchor.
- Public API responses are `PUBLISHED + PUBLIC`. Private resources require server-side authorization.
- 401 means unauthenticated/invalid token; 403 means authenticated but unauthorized. Do not clear login state on 403.
- Secrets, tokens and AccessKeys never go into Git, chat, logs, or frontend code.

## Workflow

1. Identify the surface and the resource model.
2. Read the relevant invariants and inspect the existing primitive/composition before inventing a new one.
3. Decide reuse, variant, or a new composition. Prefer an existing primitive when semantic role and layout contract match.
4. If the request conflicts with an existing design contract, stop and report the conflict, affected surfaces, and options.
5. Implement the smallest change that preserves the contract.
6. If a shared contract really changes, update `docs/architecture/invariants.md` and the relevant architecture document/ADR in the same change.
7. Run only repository commands that actually exist; report unavailable prerequisites instead of claiming a check ran.

## Validation

Run from the repository root:

```bash
pnpm --dir apps/web check:card-contract
pnpm --dir apps/web build
pnpm --dir apps/admin build
```

Conditional:

```bash
pnpm --dir apps/web test:visual
```

`test:visual` is a live-site Playwright check. It requires the configured site and a valid admin cookie/session. If those are unavailable, skip it and say so. Never use an invalid cookie against production: 404/403 requests can trigger the site's fail2ban scan rules.

Backend, when Maven and JDK are available:

```bash
mvn -f my-blog-backend/pom.xml test
```

For operational checks, load `baicai-cloud-operations`.

## Stop conditions

Stop and ask/confirm when:

- the request conflicts with `invariants.md` or an existing ADR;
- the target surface is ambiguous;
- a shared visual contract must change;
- a change needs cloud permissions, root access, credentials, or a deployment-side secret;
- the required validation command is missing or its prerequisite is unavailable.

## References

- `references/rendering-quirks.md` — verified rendering facts and pending hypotheses.
- `references/auth-and-roles.md` — compact auth/authorization map with source links.
- `docs/architecture/design-philosophy.md` — design methodology.
- `docs/architecture/invariants.md` — hard rules.
