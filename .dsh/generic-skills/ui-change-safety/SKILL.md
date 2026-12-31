---
name: ui-change-safety
description: "Use when changing a shared UI primitive, layout contract, or cross-page styling in a project that already has a frontend component or style system."
whenToUse: "Use for UI layout or visual changes that affect shared components, design tokens, or multiple pages. Do not use for backend-only work, content-only edits, projects without a UI layer, or isolated one-off styling with no shared contract."
---

# UI Change Safety

Project instructions, repository documentation, and tests are authoritative. This skill supplies a default method; it does not expand the user's request or authorize architectural changes.

## Capability preflight

Inspect the project before applying rules. Determine only what the task needs:

```text
frontend surface and framework
existing component/style system and its canonical owners
design tokens and shared layout contracts
real build, test, and visual-check commands in project manifests/docs
whether authentication, roles/permissions, routing, backend APIs, or an admin console exist and are affected
```

Rules:

- Missing capabilities are not defects. If the project has no authentication, roles/permissions, routing, backend, or admin console, skip that branch and do not create it.
- Do not require or add any capability merely because this skill mentions it.
- If the project has no UI layer, stop: this skill does not apply.
- If a shared component or style system exists, use it. If none exists, keep the change local and do not introduce a new design system just to satisfy this skill.
- Apply access-control or routing rules only when those capabilities exist and the change affects them. Never bypass a project's existing guards to make a UI check pass.

## Before editing

1. Read the project instructions and the relevant UI or architecture documents.
2. Locate the canonical primitive, layout owner, and style source for the requested change.
3. List the affected pages, components, and states, including other surfaces that reuse the primitive.
4. Look for conflicts among the request, documentation, code, and tests. If the request would change a shared contract or contradicts authority, stop and report the conflict and options before editing.
5. Discover verification commands from project files. Do not invent commands, scripts, routes, or environments.

## Editing rules

- Prefer an existing primitive when its semantics and layout contract fit. Do not create a parallel component or duplicate its CSS.
- Do not patch a single page with a more specific selector when the cause is in a shared primitive or token.
- Do not let a data, filter, or display-mode option silently change shared geometry, typography, spacing, or layout.
- Keep one source of truth for design tokens and layout rules.
- If a shared contract really must change, update its authoritative documentation or decision record, then verify every affected surface.
- Do not weaken, skip, or delete tests, selectors, or safeguards merely to make a check pass.
- Do not add authentication, permissions, routing, a backend, or an admin console unless the user explicitly requests that capability.

## Verification

- Run only commands that exist in the project and report the actual result.
- Treat static checks, lint, type checks, and builds as their own evidence; they do not prove rendered layout or visual behavior.
- For visual changes, verify the affected states and viewports with the project's available tooling where possible. Use full-viewport screenshots or measurements; a cropped image can hide overflow, clipping, or a missing tail.
- If required tooling, data, credentials, or services are unavailable, report the change as not fully verified and list the missing prerequisites.
- Do not report a check as passed unless it was run and observed. Do not mark a skipped test as passed.

## Stop conditions

Stop and report when:

- the project has no applicable UI surface;
- the target surface or canonical owner is ambiguous;
- the requested behavior conflicts with existing documentation, tests, or a shared UI contract;
- the change would alter a shared contract without an owner and a verification plan;
- required verification cannot be run;
- delivering the request would require a capability the project does not have and the user has not asked to introduce it.
