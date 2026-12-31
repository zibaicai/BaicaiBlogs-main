# Rendering quirks — verified facts and pending hypotheses

Status labels:

```text
VERIFIED   observed in current code or reproduced
PENDING    discussed but not reproduced/implemented
HYPOTHESIS proposed explanation, not proven
```

Do not turn PENDING or HYPOTHESIS into a global rule. Reproduce first, then update this file with the source and a regression check.

## Evidence baseline

The code and contract rows below were last checked at commit `5b1770f` on 2026-12-31. Reproduce the references from that revision:

```bash
git rev-parse HEAD
git show 5b1770f:apps/web/app/layout.tsx
git show 5b1770f:apps/web/app/styles/01-foundation.css
git show 5b1770f:apps/web/components/PageTransition.tsx
git show 5b1770f:apps/web/components/ArchiveItemCard.tsx
git show 5b1770f:docs/architecture/invariants.md
git show 5b1770f:docs/architecture/frontend.md
```

Design-contract rows are checked against architecture documents at that revision, not independently reproduced in a browser.

## Verified code facts

| Item | Evidence | Status |
|---|---|---|
| `body` currently uses `w-screen` | `apps/web/app/layout.tsx` body class | VERIFIED @ 5b1770f |
| `html` currently has `overflow-x: clip` | `apps/web/app/styles/01-foundation.css` | VERIFIED @ 5b1770f |
| `PageTransition` currently animates a `y` transform only | `apps/web/components/PageTransition.tsx` | VERIFIED @ 5b1770f |
| `ArchiveItemCard` is the shared card renderer | `docs/architecture/invariants.md` + component | VERIFIED @ 5b1770f |
| Article and note modules use independent page/reading layouts | `docs/architecture/frontend.md`, `docs/architecture/design-philosophy.md` | VERIFIED contract @ 5b1770f |
| `MomentCard`/`MomentOverlay` share a resource composition; comments are flat | `docs/architecture/frontend.md` | VERIFIED contract @ 5b1770f |

## Verified architecture contracts to check before styling

```text
Article directory:
  /articles and /articles/manage share ArticleDirectory,
  ArticleCard, DirectoryExplorer and the article directory shell.
  mode may change data/filter/status, never card layout.

Article reader:
  ReadingSurface / ReadingProse;
  /articles/[slug] and /articles/manage/[slug] share the reading structure.

Notes:
  /posts uses PostCard + DirectoryExplorer + article-reading-grid;
  do not force article and note page skeletons to be identical.

Moments:
  MomentCard / MomentOverlay / MomentComments are separate;
  comments are flat, max 10 shown, @mention does not create parentId.
  Overlay is Portal-based, the original resource keeps its space, and the
  expanded surface stays anchored to the original resource.
```

If a visual fix would change a shared contract, stop and read `invariants.md` first. Do not solve a single-page visual bug by overriding the shared renderer from page CSS.

## Known or suspected rendering issues

### 1. Mobile horizontal overflow

```text
Observed shape: page can overflow horizontally on small viewports.
Candidate factor: body uses 100vw via w-screen.
Current mitigation: html { overflow-x: clip; }.
```

Status:

```text
PENDING root-cause confirmation
```

Do not assume `w-screen` is the only cause. Reproduce at a small viewport and check:

```text
document.documentElement.scrollWidth
document.documentElement.clientWidth
elements whose right edge exceeds the viewport
fixed/sticky/absolute overlays
scrollbar-containing children
```

If a fix is made, prefer a CSS unit that accounts for scrollbars and add a regression check. Do not add another blanket `overflow: hidden` without understanding which element overflows.

### 2. Splash flash / timing

```text
Reported behavior: splash hard-cut or brief flash when transitioning from splash to app.
Known code: static splash markup and bootstrap scripts exist in app/layout.tsx.
```

Status:

```text
PENDING — not reproduced in this skill-writing pass
```

Before changing it:

```text
reproduce with a fresh browser profile and cold cache
record network/waterfall timing and first paint
distinguish CSS visibility from React hydration timing
```

### 3. Card transitions and `whileInView`

A previous discussion mentioned `PageTransition` plus `whileInView` creating double opacity. The current revision of `PageTransition.tsx` only applies a `y` transform; do not state the `whileInView` claim as verified for this revision.

Status:

```text
HYPOTHESIS from prior discussion
```

Check every animation owner before editing. Do not add a second entrance animation to hide or compensate for the first.

### 4. Glass blur appears late

```text
Reported behavior: first paint shows glass without backdrop blur.
Possible factors: compositing layer readiness and data-fetch timing.
```

Status:

```text
HYPOTHESIS — timing has not been isolated
```

Use browser paint/compositing tools and compare a static page before changing global glass CSS.

## Verification discipline

For every visual quirk, record:

```text
symptom
viewport and browser
screenshot or measurement
minimal reproduction
root cause (or "unknown")
changed files
regression check
```

Screenshots must show the full relevant viewport. A cropped screenshot can hide a tail, overflow, or clipped region and lead to a wrong conclusion.
