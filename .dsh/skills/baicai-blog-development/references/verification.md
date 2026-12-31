# Verification commands — coverage and prerequisites

Checked against repository files at commit `5b1770f` on 2026-12-31. Re-check these facts when package scripts or tests change.

## Repository layout and toolchain

- There is no root `package.json`; each app has its own `package.json` and `package-lock.json`.
- The docs and skills use `pnpm --dir apps/web ...` / `pnpm --dir apps/admin ...`.
- `deploy.mjs` runs `npm ci` inside each app before building, so it uses the committed npm lockfiles.
- Both commands require the toolchain and installed dependencies. Do not assume pnpm and npm produce identical installed trees. Report which one you actually used.
- Maven/JDK is required for backend tests. It may not be on PATH; do not claim backend tests passed without running them.

## Commands

| Command | What it checks | Limits |
|---|---|---|
| `pnpm --dir apps/web check:card-contract` | Static regex/source assertions over `apps/web/app/styles/06-directory.css`, `components/ArchiveItemCard.tsx`, and `components/articles/ArticleDirectory.tsx`: fixed cover copy height, 22px meta row, empty meta row, and that `mode` does not switch layout/class | Static check only. It does not render the page, count lines, measure geometry, test every card state, or validate ordinary-user permissions. |
| `pnpm --dir apps/web build` | Next.js compilation and production build | Compilation only; no browser behavior, permission, or deployment health coverage. |
| `pnpm --dir apps/admin build` | Vite production build | Compilation only; no route/authorization or browser coverage. |
| `pnpm --dir apps/admin typecheck` | TypeScript check over admin source | Catches type errors and duplicate object keys; no runtime or browser coverage. |
| `pnpm --dir apps/web test:visual` | Playwright screenshot snapshots for the first `.archive-card--cover` on `/articles?view=public` and, with `ADMIN_COOKIE`, `/articles/manage` | Live-site test, not a local isolated suite by default. Desktop Chrome at 1440x1000; only first card; no mobile/full-page/all-card/ordinary-user coverage. |
| `mvn -f my-blog-backend/pom.xml test` | Maven backend tests | Requires Maven/JDK. Only test sources currently present will run; this is not automatically a permission/UI regression suite. |

## test:visual details

- Config: `apps/web/playwright.config.ts`.
- Base URL: `VISUAL_BASE_URL` when set, otherwise `https://www.zibaicai.cn`.
- Browser: desktop Chrome channel; viewport 1440x1000; light color scheme; `zh-CN`.
- Tests: `apps/web/tests/visual/article-cards.spec.ts`.
- The public test always targets the configured live site.
- The manage screenshot reads `ADMIN_COOKIE` and injects it as `BC_ADMIN_TOKEN` for `.zibaicai.cn`. If `ADMIN_COOKIE` is absent, only that test is skipped by the test file.
- There is no ordinary-user `BC_TOKEN` manage test. A valid admin cookie is not a substitute for testing ordinary-user permissions.
- Never run with an invalid cookie against production. 404/403 requests can trigger fail2ban's 4xx rule. Prefer a local or preview origin and state if the suite was skipped.

## Reporting

Record:

```text
commands actually run
result for each
prerequisites unavailable
what was not covered
```

Never turn a static check, a build, or a skipped visual test into "all tests passed" or "UI verified".
