# Assets Library

`assets/` stores deliverables and reusable knowledge artifacts.

This directory is intentionally separate from `.company/`:

- `.company/` owns operating context, decisions, summaries, and handoffs
- `assets/` owns the actual deliverables departments create or reference

## Structure

```text
assets/
├── shared/
│   └── ...
└── businesses/
    └── <business>/
        └── ...
```

## Rules

- Put cross-business assets in `assets/shared/`.
- Put business-specific assets in `assets/businesses/<business>/`.
- Keep department logs and decision narratives in `.company/`.
- When a department creates or uses an asset, store the file here and keep only a summary plus a link in `.company/`.

## Current Examples

- `assets/shared/personas/` for reusable team/persona definitions
- `assets/businesses/poker/research/competitive/` for poker business competitive research
