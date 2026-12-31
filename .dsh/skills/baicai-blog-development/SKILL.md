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
| Article author/admin directory and detail | C-end `/articles/manage` and `/articles/manage/[slug]`; any logged-in author, not admin-only |
| Console pages, settings, editor, operations | Admin SPA `apps/admin` |
| API, persistence, authorization | `my-blog-backend` |
| Server, credentials, deployment, incident | Load `baicai-cloud-operations` first |

If the user mentions only “文章模块 / 样式 / 布局” and does not say admin / 管理端 / 后台, inspect the C-end route first. Do not silently redirect the task to the Admin SPA.

`/articles/manage` requires login. `USER` loads own articles through `/api/me/articles`; `ADMIN` / `SUPER_ADMIN` loads the full site through `/api/admin/articles`. The Admin SPA `/articles` also serves all roles and calls `/api/me/articles`. Do not add an admin-only guard to the C-end manage route.

## Non-negotiable project rules

- Article and note modules are independent in page layout and reading layout. They share `ArchiveItemCard` and other primitives, not whole page skeletons.
- Do not make a mode/data/filter option change card geometry, text height, typography, meta, tag position, or reading grid.
- Card geometry, title line-height, meta and foot positioning belong to the canonical renderer or shared token layer. Do not patch one page with a more specific CSS rule.
- Glass effects must go through `GlassSurface`; pages must not maintain page-specific backdrop-filter selector lists.
- `MomentCard` and `MomentOverlay` reuse the same resource composition. The overlay must use a Portal, preserve the original anchor, and keep the comments flat (no nested threads). Do not re-add nested replies or animation that moves the expanded resource away from its anchor.
- Public API responses are `PUBLISHED + PUBLIC`. Private resources require server-side authorization.
- Saving an article from the admin editor must preserve the user-selected visibility; never overwrite it with a hardcoded `PUBLIC` or `PRIVATE`.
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

Run from the repository root after dependencies are installed:

```bash
pnpm --dir apps/web check:card-contract
pnpm --dir apps/web build
pnpm --dir apps/admin build
pnpm --dir apps/admin typecheck
```

Conditional:

```bash
pnpm --dir apps/web test:visual
mvn -f my-blog-backend/pom.xml test
```

The commands are not interchangeable as evidence:

- `check:card-contract` is a static regex/source check of the card CSS and TSX contract. It does not prove rendered line counts, geometry, or every card state.
- builds check compilation and packaging, not runtime behavior, permissions, or live release health.
- `apps/admin typecheck` runs TypeScript over the admin source and catches issues such as duplicate object keys and missing API response fields; it still does not exercise runtime permissions or browser behavior.
- `test:visual` uses Playwright against a live site, desktop Chrome, at 1440x1000, and covers only the first `.archive-card--cover`. The public test still runs against the live site; the manage screenshot requires a valid `ADMIN_COOKIE` and is skipped when absent. It does not cover ordinary-user `BC_TOKEN`, mobile, full pages, or all cards. The default base URL is production unless `VISUAL_BASE_URL` is set. Never use an invalid cookie against production: 404/403 requests can trigger fail2ban scan rules. If the site or Cookie is unavailable, skip the suite and say so.
- `deploy.mjs` uses `npm ci` with the committed `package-lock.json` files, while the commands above use pnpm. Use one toolchain consistently and report which one ran.
- Maven and JDK are not always available. If Maven/JDK is missing, state that the backend tests were not run; never report them as passed.

For operational checks, load `baicai-cloud-operations`.

See `references/verification.md` for file-level coverage and prerequisites.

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
- `references/verification.md` — what each real command covers and does not cover.
- `docs/architecture/design-philosophy.md` — design methodology.
- `docs/architecture/invariants.md` — hard rules.
- `docs/architecture/skills.md` — project/generic skill boundaries.
