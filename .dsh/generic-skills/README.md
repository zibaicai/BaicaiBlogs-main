# Generic Skill Candidates

This directory stages project-agnostic Skills extracted from real project experience.

It is not a DSH-discovered skill root. DSH scans `.dsh/skills` and `.agents/skills`; candidates here stay inactive until copied or installed into a consuming project or a dedicated skills repository.

No dedicated skills repository has been created yet. This is an in-repository staging area, not a distribution target.

## Candidate: ui-change-safety

Status:

```text
VERIFIED synthetic static UI project without backend/authentication/roles/routing/admin (2026-12-31)
VERIFIED ToolManager (Vue 3 + Tauri, no Vue Router), real read-only project validation (2026-12-31)
VERIFIED safety_code safety-gui/frontend (Vue 3 + Element Plus, router/API present), real read-only project validation (2026-12-31)
PENDING  independent repository and broader real-world usage
```

Source:

```text
Method and verification lessons from the BaicaiBlogs project skills,
with all project-specific names, paths, domains, roles, and commands removed.
```

Keep this candidate free of project fingerprints. Project facts stay in the consuming project's instructions and documentation. Before promoting it, follow the extraction and validation rules in `docs/architecture/skills.md`.

Both real-project validations used temporary worktrees and read-only sessions; no files were modified in the source projects.
