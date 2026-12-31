# Generic Skill Candidates

This directory stages project-agnostic Skills extracted from real project experience.

It is not a DSH-discovered skill root. DSH scans `.dsh/skills` and `.agents/skills`; candidates here stay inactive until copied or installed into a consuming project or a dedicated skills repository.

No dedicated skills repository has been created yet. This is an in-repository staging area, not a distribution target.

## Candidate: ui-change-safety

Status:

```text
PARTIAL  validation probes passed; not promoted or globally installed
PASSED   real ToolManager unbiased read-only probe with same-prompt no-skill baseline (2026-12-31)
PASSED   no-UI Node.js CLI negative-trigger probe (2026-12-31)
PASSED   real safety_code SystemCard implementation; lint, lint:css, check:contract, build passed (2026-12-31)
PENDING  independent repository/distribution, multi-model/multi-sample evaluation, rendered visual verification, broader real-world usage
```

Source:

```text
Method and verification lessons from the BaicaiBlogs project skills,
with all project-specific names, paths, domains, roles, and commands removed.
```

Keep this candidate free of project fingerprints. Project facts stay in the consuming project's instructions and documentation. Before promoting it, follow the extraction and validation rules in `docs/architecture/skills.md`.

All probes used temporary worktrees; the source projects were not modified. The earlier synthetic and real-project capability probes included explicit capability guidance in their prompts, so those results are initial probes only. The candidate was also extracted before broader real-project use, so the retrospective validation does not justify promotion. The follow-up unbiased and implementation evidence is recorded in `docs/architecture/skills.md`.
