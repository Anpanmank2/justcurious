# PHASE1_HANDOFF.md

## Purpose

This document does **not** start Phase 1 work. It prepares the exact entry point for Phase 1 after `TEAM_DIAGNOSIS.md` is reviewed and accepted.

## Inputs From Phase 0

- `TEAM_DIAGNOSIS.md`
- `poker-app-dev-directive.md`
- `cursorrules-prompt.md`
- `poker-ui-requirements.md`
- `TDA_2024_NoLimit_Holdem_Rules.md`

## Phase 1 Goal

Rebuild project-local delivery discipline before touching feature code:

1. define responsibility clearly
2. reconstruct owner intent in an auditable form
3. identify hardcodes before refactoring them
4. establish a stable config/types architecture for later code changes

## Recommended Order

### Step 1: Create `TEAM_CHARTER.md`

Use Phase 0 findings to define a project-local operating contract.

Required contents:

- owner vs development-team accountability
- instruction intake flow
- pre-implementation clarification rule
- commit discipline
- hardcode ban
- conflict handling rule

Source inputs:

- `poker-app-dev-directive.md`
- `TEAM_DIAGNOSIS.md`

### Step 2: Create `DESIGN_PHILOSOPHY.md`

Freeze what is already clear from requirements and current code.

Safe to include immediately:

- dark premium theme
- 4-color suits
- BB notation
- 6-max table
- target user: poker players familiar with GTO
- quality bar: release-grade

Mark as `TODO: オーナー確認待ち` if not recoverable from evidence:

- explicit rejected directions from older chat history
- any unresolved conflict between current code and missing chat transcript evidence

Primary sources:

- `poker-ui-requirements.md`
- `TDA_2024_NoLimit_Holdem_Rules.md`
- current Svelte UI implementation

### Step 3: Draft `CHANGELOG_FROM_CHAT.md`

This should be created only from evidence that can be defended.

Use these source classes in order:

1. authoritative poker-specific chat transcripts, if provided
2. current requirements documents
3. QA artifacts that clearly describe owner intent rather than only reviewer opinion

Important constraint:

- if a correction order cannot be tied back to a reliable source, log it as unresolved instead of inventing chronology

### Step 4: Create `HARDCODE_AUDIT.md`

Start with the highest-impact files:

- `src/routes/table/+page.svelte`
- `src/lib/components/ActionButtons.svelte`
- `src/lib/components/PlayerSeat.svelte`
- `src/lib/components/PlayingCard.svelte`
- `src/routes/+page.svelte`
- `src/lib/components/Header.svelte`
- `src/lib/components/WinRateGraph.svelte`

Audit categories:

- color tokens
- spacing / sizing tokens
- animation timing
- copy / labels
- mock numbers
- gameplay constants leaking into UI

## Refactor Preparation After Documents

Once the four Phase 1 documents exist, the next implementation batch should begin with structure, not behavior:

1. create `src/config/theme.ts`
2. create `src/config/game.ts`
3. create `src/config/ui.ts`
4. create `src/config/constants.ts`
5. create `src/types/game.ts`
6. create `src/types/player.ts`
7. create `src/types/ui.ts`

Then refactor in this order:

1. presentation-only components
2. page-level UI assembly
3. store/view-model glue
4. engine logic

## Highest-Risk Areas

### Hardcode concentration

- `table/+page.svelte` is both layout-heavy and state-aware, so refactoring it too early without config scaffolding risks churn.

### Mixed live and mock concerns

- `src/routes/+page.svelte`
- `src/lib/components/Header.svelte`
- `src/lib/stores/game.ts`

These areas mix product messaging, mock numbers, and live/session behavior. They need explicit classification before any cleanup.

### Test confidence gap

- test files exist
- `npm run check` passes with warnings
- `npm test` did not complete during Phase 0

Before heavy engine refactors, test execution reliability should be investigated and stabilized.

## Open Questions For Owner Confirmation

1. Is SvelteKit the confirmed target stack for this product, and should all future documents use Svelte terminology instead of the older React wording?
2. Is there another authoritative transcript source for poker-specific owner corrections, or should missing history be treated as unrecoverable and logged conservatively?

## Definition of Ready for Phase 1

Phase 1 is ready to start when all of the following are true:

- `TEAM_DIAGNOSIS.md` is accepted
- technical baseline is explicitly confirmed
- chat-history source of truth is confirmed or declared incomplete
- the four Phase 1 documents are scoped from evidence, not guesswork

Until then, no code refactor should be treated as authoritative cleanup.
