# Project Operations

This file defines the minimum operating model required for `poker-app/` to live in its own repository.

## Repository Scope

This repository owns:

- application code in `src/`
- product-facing assets in `static/`
- product documentation in the root of `poker-app/`
- QA assets in `qa_department/`
- persona data used by the product in `src/data/personas/`

This repository does **not** own:

- company-wide secretary workflows
- CEO decision logs for unrelated initiatives
- cross-product research history
- generic company starter templates

## Local Operating Rules

- Product setup, commands, and architecture notes must be understandable from this directory alone.
- Product QA reports and release notes stay with the product.
- Product-specific design philosophy, charter, and hardcode audits stay with the product.
- Links to a live ops repository are optional context, not required knowledge.

## Suggested Internal Roles

Use these roles as a product-local operating baseline when this project is split out:

| Role | Responsibility |
|---|---|
| Product owner / PM | scope, priorities, acceptance criteria |
| Design / UX | product flow, screen clarity, interaction quality |
| Engineering | implementation, architecture, testability |
| QA | regression checks, release evidence, feedback loops |

## Existing Product Documents

- `TEAM_CHARTER.md`
- `DESIGN_PHILOSOPHY.md`
- `HARDCODE_AUDIT.md`
- `CHANGELOG_FROM_CHAT.md`
- `TEAM_DIAGNOSIS.md`
- `qa_department/QA_CHARTER.md`
- `qa_department/QA_PLAYBOOK.md`

## Split Guidance

When `poker-app/` becomes an independent repository:

1. Keep all files in this directory together.
2. Replace any references to root-level `.company/` documents with product-local guidance or external links.
3. Keep QA history with the product so release evidence remains auditable.
4. Treat the ops repository as an external coordination layer, not as a source of required runtime context.
