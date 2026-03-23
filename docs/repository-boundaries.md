# Repository Boundaries

## Purpose

This document defines how this workspace is split into three concerns:

- `foundation`: reusable company operating system and starter assets
- `ops`: the live operating workspace for a specific company
- `product`: an individual product or business implementation

It also defines a storage split between:

- `.company/` for operating context, decisions, and summaries
- `assets/` for the actual deliverables and reusable knowledge artifacts

The goal is to make new ventures start from a clean base without carrying over live operating history or product-specific context.

## Boundary Rules

| Classification | What belongs here | What must stay out |
|---|---|---|
| `foundation` | reusable skills, templates, generic role definitions, sanitized sample workspaces, startup playbooks that can be copied into a new venture | live decisions, company-specific philosophy, project-specific QA logs, product code |
| `ops` | real company operating logs, decisions, active TODOs, live research, project coordination across multiple products | reusable starter templates, product runtime code |
| `product` | app code, product docs, product QA artifacts, design decisions needed to ship that product | global company constitution, secretary inbox, CEO decision log for unrelated work |

## Asset Storage Rules

| Location | Owns | Should contain |
|---|---|---|
| `.company/` | operating narrative | summaries, decision rationale, task flow, links to deliverables |
| `assets/shared/` | shared knowledge assets | reusable personas, generic references, cross-business materials |
| `assets/businesses/<business>/` | business-specific assets | competitive research, market notes, planning assets for one business |
| `poker-app/` or another product directory | product runtime and shipping docs | code, QA evidence, product-local operations |

## Current Workspace Mapping

| Path | Current role | Target classification | Notes |
|---|---|---|---|
| `assets/` | deliverable library | mixed support layer | separates operating logs from asset bodies |
| `plugins/company/` | company operating skill | `foundation` | canonical reusable asset |
| `.company.sample/` | sanitized sample workspace | `foundation` | reference structure for new ventures |
| `.company/` | live Just Curious workspace | `ops` | keep as real operating data, not a template |
| `poker-app/` | poker prototype and QA assets | `product` | should be understandable without root `.company/` |
| `monetize-challenge/` | monetization playbooks and experiments | `foundation` or `ops` | move only reusable parts into the base |
| `assets/shared/personas/game_dev_team_personas.md` | reusable team persona asset | `foundation` | shared asset |
| `assets/businesses/poker/research/competitive/TenFour_総合評価レポート.md` | poker business research asset | `product` support | business-specific research body |

## Decision Checklist

Before placing any file in the base repository, verify all of the following:

1. A new venture could copy it without inheriting someone else's operating history.
2. The file does not depend on a specific product path such as `poker-app/`.
3. The content describes a pattern, template, or role rather than a live decision.
4. Removing company-specific names would not destroy the file's meaning.

If any item fails, the file belongs in `ops` or `product`, not `foundation`.

Before placing anything in `.company/`, also verify:

1. The file is a summary, decision, or operating log rather than a reusable asset body.
2. The same content would lose value if separated from its decision context.

## Migration Guidelines

### Foundation

- Keep `plugins/company/` as the source of truth for reusable workflow behavior.
- Keep `.company.sample/` as a human-readable example of the generated structure.
- Only move reusable playbooks or persona assets here after removing company- or product-specific references.

### Ops

- Treat `.company/` as a live operating workspace.
- Preserve decision logs, PM project files, research notes, and secretary artifacts here.
- Keep research summaries and decision links here, not the full asset body when the asset should be reusable or business-scoped.
- Replace hardcoded local product paths with repository links when products move out.

### Assets

- Store shared deliverables in `assets/shared/`.
- Store business-specific deliverables in `assets/businesses/<business>/`.
- When a department creates an asset, keep the full file in `assets/` and a short summary plus link in `.company/`.

### Product

- Each product repo must have its own README and project-local operating notes.
- Product QA and release evidence stay with the product, not in the company template.
- Product repos may link back to the live ops repo, but should not require it to understand setup or architecture.
