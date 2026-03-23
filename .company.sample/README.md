# `.company.sample`

This directory is the reusable sample workspace for the company operating system.

Unlike `.company/`, it is intentionally sanitized:

- no live decision history
- no company-specific identity
- no product-specific references
- no active TODOs or research logs

Use it as a reference when creating a new ops repository or when reviewing the expected shape of a generated `.company/`.

## Included here

- a generic root `CLAUDE.md`
- department-level `CLAUDE.md` files for common teams
- blank templates for core operating records

## Source of truth

The canonical reusable workflow still lives in `plugins/company/`.
This sample is the human-readable starter layout that complements that skill.
