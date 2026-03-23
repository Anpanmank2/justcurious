# Company Workspace Sample

## Purpose

This file describes the reusable structure for a company operating workspace.
It is a sanitized sample meant for new ventures, not a live operating record.

## Owner Profile

- **Business / Activity**: fill in during onboarding
- **Mission**: define per venture
- **Primary language**: choose during onboarding
- **Created at**: generated at setup time

## Directory Structure

```text
.company/
├── CLAUDE.md
├── secretary/
│   ├── CLAUDE.md
│   ├── inbox/
│   │   └── _template.md
│   ├── notes/
│   │   └── _template.md
│   └── todos/
│       └── _template.md
├── ceo/
│   ├── CLAUDE.md
│   └── decisions/
│       └── _template.md
├── reviews/
│   └── _template.md
├── pm/
│   ├── CLAUDE.md
│   ├── projects/
│   │   └── _template.md
│   └── tickets/
│       └── _template.md
├── research/
│   ├── CLAUDE.md
│   └── topics/
│       └── _template.md
└── engineering/
    ├── CLAUDE.md
    ├── docs/
    │   └── _template.md
    └── debug-log/
        └── _template.md
```

## Operating Principles

- The secretary is always the entry point.
- CEO routing is used when work needs a department owner.
- Templates stay generic; live records are created in the real ops workspace.
- Deliverable bodies live in `assets/`; `.company/` keeps summaries and decisions.
- Naming is date-based or kebab-case depending on record type.
- Existing records are extended, not overwritten.

## File Naming Rules

- Daily files: `YYYY-MM-DD.md`
- Topic files: `kebab-case-title.md`
- Templates: `_template.md`
- Weekly reviews: `YYYY-WXX.md`
- Monthly reviews: `YYYY-MM.md`

## Separation Rules

- Do not store real company philosophy or private operating history in this sample.
- Do not reference product-local paths such as `poker-app/`.
- Do not use this folder as the active operating workspace.
- Use `assets/shared/` for reusable assets and `assets/businesses/<business>/` for business-specific deliverables.

## Related Paths

- Reusable workflow skill: `plugins/company/skills/company/SKILL.md`
- Live operating workspace: `.company/`
- Boundary definition: `docs/repository-boundaries.md`
