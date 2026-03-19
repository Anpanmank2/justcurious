# QA Report: Fast Fold Poker — Smoke Test

## Report ID: QA-2026-03-17-001
## Date: 2026-03-17
## Build: 55b36da (master)
## Panel: Smoke Test Persona Panel (personas_panel_smoke.json)
## Inspector: QA Department (Code Inspection Mode)
## Method: Static code analysis + simulated scenario walkthrough (no browser runtime)

---

## Executive Summary

The Fast Fold Poker application delivers a functional core game loop — dealing, betting, hand evaluation, and showdown — in an attractive dark-themed UI built on Svelte 5 + SvelteKit 2. However, code inspection reveals **critical poker rule violations** (side pot logic missing entirely, bet sizing calculation errors, incorrect hand scoring precision), **a disconnected stats/ranking system** (all mock data), and **zero test coverage**. The product is playable as a demo but **not shippable as a competitive poker product** in its current state. Roughly 60% of the game engine works correctly; the remaining 40% contains logic gaps that would be immediately noticed by any experienced poker player.

## Product Validity Assessment

**Verdict: VALID DEMO / INVALID PRODUCT**

The application successfully implements:
- Card dealing, shuffling, and burn mechanics
- 6-max position rotation (BTN/SB/BB/UTG/HJ/CO)
- Basic preflop and postflop betting
- Hand evaluation for all 10 hand ranks
- Fast Fold mechanic (instant new hand on fold)
- Equity display (preflop Chen formula + postflop Monte Carlo)
- Attractive, responsive UI with animations

The application fails to implement:
- Correct side pot distribution (critical for multi-way all-ins)
- Persistent stats tracking (everything is mock data)
- Min-raise reopening rules (partial violation)
- Safe hand score comparison (floating-point precision risk)
- Any form of hand history, replay, or session persistence

---

## Findings by Dimension

### 1. Rule Integrity

**Grade: C- (Significant Issues)**

**Correct:**
- Preflop action order: UTG acts first, clockwise through CO, BTN, SB, BB. (`game.ts:329`)
- Postflop action order: first active player after BTN (SB→BB→...). (`game.ts:671-680`)
- Blinds posting: SB posts 0.5bb, BB posts 1bb. (`game.ts:303-319`)
- BTN rotation: advances +1 each hand. (`game.ts:284-287`)
- Burn cards: one burn before flop, turn, and river. (`game.ts:634,640,646`)
- Ace-low straight (A-2-3-4-5): correctly detected as 5-high. (`evaluator.ts:82-85`)

**Incorrect / Missing:**

**(a) Side Pots — NOT IMPLEMENTED (P0)**
`game.ts:85` declares `sidePots: PotInfo[]` but it is **never populated**. The `resolveHand()` function at `game.ts:691-750` awards the entire pot to the best hand, ignoring stack size differences. In a 3-way all-in where Player A has 30bb, Player B has 60bb, and Player C has 100bb, the current code gives Player A access to chips they can't win. This is a **fundamental poker rule violation**.

**(b) BB Fast Fold Available After Raise (P1)**
`game.ts:401`: `canBBFastFold` checks `hero.position === 'BB' && state.phase === 'preflop'` but does NOT check whether anyone has raised. The comment at line 398 says "no raise" but the code doesn't enforce it. This means BB can Fast Fold even when facing a 3x raise — which is fine mechanically (it's just folding), but the UX suggestion "BB Fast Fold" implies an uncontested BB, creating confusion.

**(c) Min-Raise Size Tracking After All-In (P2)**
`game.ts:475-481`: When a player goes all-in for less than a full raise, the code still updates `s.currentBet` and `s.lastAggressor`, potentially reopening the action when it shouldn't. Per standard poker rules, an all-in that is less than a full raise does NOT reopen the betting to a player who has already acted.

**(d) Check Allowed When Facing a Bet of Exactly Current Bet (P2)**
`game.ts:405`: `canCheck: toCall === 0` — this is correct logically, but combined with the bet tracking, if a player's `bet` somehow equals `currentBet` via floating-point rounding, they could check when they should need to call. The 0.5bb increments create floating-point edge cases.

### 2. Poker Game Validity

**Grade: B- (Playable Demo, Not Tournament-Ready)**

The core hand lifecycle works: deal → preflop → flop → turn → river → showdown → next hand. A player can fold, check, call, raise, and go all-in. The Fast Fold mechanic correctly skips to a new hand.

**However:**
- Stack resets to 100bb every hand (`game.ts:299`). This is documented as intentional for Fast Fold format, but:
  - There is no communication to the user that stacks reset
  - The "win" display shows "+X bb" but this amount vanishes next hand
  - Win rate tracking has no actual backend (mock data)
  - This fundamentally undermines the "competitive" positioning of the product

- AI decision-making (`game.ts:755-799`) is simplistic:
  - Postflop hand strength uses `hand.rank / 9` — a linear mapping that doesn't reflect actual hand strength (e.g., bottom pair and top pair both rank as "Pair" = rank 1)
  - Noise of ±0.15 can make strong hands fold and weak hands raise
  - No concept of board texture, draws, position advantage, or opponent modeling
  - All 5 AI players use the same algorithm with only VPIP-based aggression variation

### 3. UX Clarity

**Grade: B (Clean but Unexplained)**

**Strengths:**
- Dark theme is visually appealing
- Phase indicators (PRE-FLOP, FLOP, etc.) are color-coded and clear
- Pot display is prominent and readable
- Card design is clean with proper suit coloring (red hearts/diamonds, white/gray spades/clubs)
- Action buttons are well-labeled (FOLD/CHECK/CALL/RAISE with correct terminology)
- BET vs RAISE distinction is correctly implemented (`ActionButtons.svelte:11-12`)
- Pot-percentage presets (33%, 50%, 75%, 100%) are GTO-study friendly

**Weaknesses:**
- **No tutorial, help, or onboarding** — a complete beginner arrives at the table with no guidance
- **bb unit is unexplained** — tooltip exists for blinds but requires hover (invisible on mobile)
- **Equity % is shown without explanation** for beginners — tooltip says "50%以上なら有利" but doesn't explain what equity IS
- **Showdown result display lasts only 1.8 seconds** (`gameStore.ts:58`) — too fast for beginners to read the winning hand, understand why they lost, and process the result
- **No hand history** — once a hand ends, there is no way to review what happened
- **Event log** shows only the last event in a tiny 10px font at the very bottom (`table/+page.svelte:237-241`) — practically invisible

### 4. Interaction Stress

**Grade: B+ (Low Stress for Experienced, High for Beginners)**

**Low-stress elements:**
- Fast Fold is available during opponent turns (reduces wait anxiety)
- Hero fold → instant new hand (no forced watching of AI play out)
- Raise slider with presets reduces decision paralysis
- No time bank or shot clock (unlimited decision time)

**High-stress elements:**
- **No undo or confirmation** for any action. One misclick = fold. No "are you sure?" on all-in
- **Raise requires two taps** (first tap opens slider, second tap confirms) — good design but not discoverable
- **AI actions are visible but the hero cannot interact** during opponent turns except via Fast Fold
- **Showdown auto-advances** — user cannot pause to study the board

### 5. Tempo / Pacing

**Grade: A- (Well-Tuned for Target Audience)**

- AI delay: 350-900ms random (`gameStore.ts:56-57`) — feels natural
- Between-hands delay: 300ms (`gameStore.ts:59`) — appropriately fast for Fast Fold
- Showdown display: 1800ms (`gameStore.ts:58`) — too fast for beginners, appropriate for grinders
- Hero fold → new hand: instant + 300ms delay — excellent Fast Fold implementation
- No artificial wait states or forced animations blocking gameplay

**Issue:** Tempo is optimized for P-MID-ONLINE-01 (online grinder) but too fast for P-BEGINNER-01 and P-MID-LIVE-01. There is no way to adjust speed.

### 6. Technical Stability

**Grade: B (Compiles Clean, But Fragile)**

**Positive:**
- TypeScript strict mode: **0 errors, 0 warnings** on `svelte-check`
- Clean build: Vite builds successfully
- Timer cleanup: `destroyGame()` properly clears all timers on component destroy
- AI scheduling: safety check prevents double-execution (`gameStore.ts:133-135`)

**Concerns:**

**(a) Floating-Point Score Comparison (P1)**
`evaluator.ts:126-129`: Hand scores are computed as `rank * 1e10 + tiebreaker[i] * Math.pow(15, 4-i)`. For Flush hands, the tiebreaker is 5 values, producing scores like `5e10 + 14*50625 + 13*3375 + 12*225 + 9*15 + 7*1 = 50,000,755,847`. JavaScript's `Number` has 53 bits of integer precision (~9e15), so this is safe for most cases. However, at the upper bound (RoyalFlush = `9e10`), scores approach `90,000,000,000` and tiebreaker math could theoretically collide with floating-point precision near `2^53`. **Risk is LOW but non-zero** for extreme edge cases.

**(b) Shallow Copy Mutation Pattern (P2)**
`game.ts` uses `const s = { ...state }` for all state transitions. This creates a **shallow copy** — meaning `s.seats`, `s.board`, `s.shoe`, `s.events`, etc. are **shared references** with the original state. When `resolveHand` modifies `winner.stack`, it mutates the original object. This works because Svelte's `update()` replaces the store value, but it means intermediate state is technically mutated. This could cause bugs if subscriptions fire mid-update.

**(c) No Test Coverage (P1)**
Zero unit tests. Zero integration tests. Zero e2e tests. No test framework installed. The hand evaluator, equity calculator, and game engine have no automated verification. Every code change is a regression risk.

**(d) Dead/Duplicate Store File (P3)**
`src/lib/stores/game.ts` contains a legacy `GameState` interface with incompatible types (`Suit = 'heart' | 'diamond'` vs `deck.ts`'s `Suit = 's' | 'h' | 'd' | 'c'`). The ranking page and stats page import from this old store. The actual game engine uses `src/lib/stores/gameStore.ts`. Two coexisting store files with conflicting types is a maintenance hazard.

### 7. Mobile Usability

**Grade: B (Responsive Layout, Untested Touch)**

**Code-level positive signals:**
- `min-h-[100dvh]` on table page — uses dynamic viewport height (handles mobile address bar)
- `pb-[max(0.75rem,env(safe-area-inset-bottom))]` — handles notched phones (iPhone safe area)
- Responsive card sizes: `w-[52px] h-[72px] sm:w-[60px] sm:h-[84px]` — smaller on mobile
- Seat positions use `%`-based positioning — scales with container
- `aspect-[16/10] sm:aspect-[2/1]` — different aspect ratios for mobile vs desktop
- Tailwind breakpoints used throughout for mobile-first design

**Code-level concerns:**
- **Raise slider**: `<input type="range">` with `step="0.5"` — standard HTML range inputs are notoriously imprecise on touch. No custom touch handler. The thumb size is 20px (`w-5 h-5`) which is below the 44px Apple HIG minimum
- **Action buttons**: `py-3.5` ≈ 14px padding, with `text-sm` ≈ 14px font. Total button height ~42px — borderline acceptable, under 44px minimum
- **Opponent HUD**: `hidden group-hover:flex` — **hover doesn't exist on mobile**. VPIP/PFR stats are completely invisible on touch devices
- **Tooltips**: All equity/blind tooltips use `group-hover:block` — **non-functional on mobile**
- **Bet preset buttons**: `flex-1 py-1.5` inside a 5-column grid — each button may be ~60px wide on a 375px screen. Adequate but tight

### 8. Competitive Fairness

**Grade: C (Undermined by Design Choices)**

**RNG:** Fisher-Yates shuffle using `Math.random()` (`deck.ts:38-43`). This is a standard, unbiased shuffle algorithm. However, `Math.random()` is not cryptographically secure — it uses a PRNG that could theoretically be predicted. For a play-money/practice app, this is acceptable. For a competitive ranking system, it is insufficient.

**Stack Reset:** All stacks reset to 100bb every hand (`game.ts:299`). This eliminates:
- Deep-stack play skill
- Short-stack adjustment skill
- Stack management as a competitive dimension
- The feeling of "winning" or "losing" chips

**AI Predictability:** All 5 AI players use the same algorithm (`makeAIDecision`). The only variation is the VPIP-derived aggression factor. An attentive player can learn the AI's patterns within 50-100 hands, then exploit them indefinitely. This undermines competitive integrity.

**Win Rate Tracking:** Not implemented. The `/stats` and `/ranking` pages show hardcoded mock data that never updates based on gameplay. A player cannot meaningfully compete because there is no measurement.

### 9. Feature Completeness

**Grade: D (Core Loop Only)**

| Feature | Status | Notes |
|---------|--------|-------|
| Deal & play hands | Implemented | Core loop works |
| Fast Fold | Implemented | Instant new hand |
| Hand evaluation | Implemented | All 10 ranks, mostly correct |
| Equity display | Implemented | Chen preflop + MC postflop |
| BET/RAISE sizing | Implemented | Slider + pot% presets |
| Position rotation | Implemented | Correct 6-max rotation |
| Showdown display | Implemented | Shows winner + hand name |
| Side pots | **NOT IMPLEMENTED** | Critical poker feature |
| Hand history | **NOT IMPLEMENTED** | No way to review hands |
| Stats tracking | **NOT IMPLEMENTED** | Mock data only |
| Ranking tracking | **NOT IMPLEMENTED** | Mock data only |
| Session persistence | **NOT IMPLEMENTED** | Refresh = total reset |
| User accounts | **NOT IMPLEMENTED** | No login/auth |
| Chat | **NOT IMPLEMENTED** | |
| Player notes | **NOT IMPLEMENTED** | |
| Hand replay | **NOT IMPLEMENTED** | |
| Settings/preferences | **NOT IMPLEMENTED** | No speed, theme, sound options |
| Sound/audio | **NOT IMPLEMENTED** | Completely silent |
| Keyboard shortcuts | **NOT IMPLEMENTED** | Mouse/touch only |
| Tutorial/help | **NOT IMPLEMENTED** | |
| Multiple table sizes | **NOT IMPLEMENTED** | 6-max only |
| Bet amount text input | **NOT IMPLEMENTED** | Slider only |

### 10. Retention Potential

**Grade: D+ (Fun for 10 Minutes, No Reason to Return)**

**Why users might stay (short-term):**
- Attractive UI makes good first impression
- Fast Fold mechanic creates addictive "one more hand" loop
- Equity display is educational for learners
- AI opponents are fast and keep the game moving

**Why users will leave:**
- **No progression**: Stack resets every hand, stats don't track, ranking is fake
- **No challenge escalation**: AI plays the same forever, no difficulty curve
- **No social features**: No chat, no friends, no competition
- **No investment**: No account, no history, nothing saved
- **Repetitive**: Same 5 AI opponents with same algorithm, same blind level, same stack
- **No feedback loop**: Win rate graph shows random mock data, not real performance

---

## Issue Registry

### Observed Issues (confirmed by code inspection)

| # | Title | Severity | Dimension | Confidence | File:Line | Description |
|---|-------|----------|-----------|------------|-----------|-------------|
| OBS-01 | Side pots not implemented | **P0** | Rule Integrity | **High** | `game.ts:85,691-750` | `sidePots` array declared but never populated. Multi-way all-ins with unequal stacks award entire pot to best hand regardless of stack sizes. Player with 30bb stack can "win" 200bb pot. |
| OBS-02 | Hand score floating-point precision risk | **P1** | Rule Integrity | **Medium** | `evaluator.ts:126-129` | Score computation uses `rank * 1e10 + tiebreaker * Math.pow(15, n)`. At high ranks with similar kickers, floating-point precision could cause incorrect hand comparisons. Should use integer-only encoding. |
| OBS-03 | All-in under-raise reopens action incorrectly | **P1** | Rule Integrity | **High** | `game.ts:475-481` | When all-in amount exceeds currentBet but by less than a full raise, `numActedThisStreet` resets to 0 and `lastAggressor` updates. This reopens action to players who have already acted, violating standard poker rules. |
| OBS-04 | Stats and ranking pages show only mock data | **P1** | Feature Completeness | **High** | `stores/game.ts:58-95` | `userStats` and `rankingData` are hardcoded writable stores. No connection to game engine. Stats page shows "5,420 hands" and "+12.5 bb/100" regardless of gameplay. |
| OBS-05 | Chen formula gap uses non-integer rank strengths | **P2** | Rule Integrity | **High** | `equity.ts:142-156` | Gap is computed from `RANK_STRENGTH` values (e.g., K=8, Q=7, J=6) not ordinal ranks. This means K-Q gap = 1 (correct connector) but T-9 gap = 0.5 (treated as less than connector). The Chen formula should use ordinal rank gaps. |
| OBS-06 | BB Fast Fold available even after raise | **P2** | UX Clarity | **High** | `game.ts:401` | `canBBFastFold` checks position and phase but not whether `currentBet > bigBlind`. BB can "Fast Fold" facing a 3-bet, which is just a fold — but the UX implies a special uncontested-BB action. |
| OBS-07 | Opponent HUD invisible on mobile (hover-only) | **P2** | Mobile Usability | **High** | `PlayerSeat.svelte:129` | VPIP/PFR display uses `hidden group-hover:flex`. No touch alternative. Mobile users never see opponent stats. |
| OBS-08 | All tooltips non-functional on mobile | **P2** | Mobile Usability | **High** | `table/+page.svelte:86-89,96-99` | Equity and blinds tooltips use `group-hover:block`. Touch devices cannot trigger hover. |
| OBS-09 | Showdown display time only 1800ms | **P2** | Tempo/Pacing | **Medium** | `gameStore.ts:58` | Beginners cannot read winner name + hand name + amount in 1.8 seconds. No pause or "Next Hand" button option. |
| OBS-10 | Two conflicting store files with different type definitions | **P2** | Technical Stability | **High** | `stores/game.ts:1-9` vs `engine/deck.ts:5-9` | `Suit = 'heart'\|'diamond'\|...` in old store vs `Suit = 's'\|'h'\|...` in engine. Both exports named `gameState`. Ranking + Stats pages use old store; Table uses new store. |
| OBS-11 | Shallow copy mutation in state updates | **P2** | Technical Stability | **Medium** | `game.ts:266,420,516,535` | All state functions use `{ ...state }` (shallow copy). Nested objects (seats, board, shoe) are shared references. Mutations affect original state. |
| OBS-12 | No confirmation dialog for all-in | **P2** | Interaction Stress | **High** | `ActionButtons.svelte:87-94` | ALL IN button triggers immediately with no confirmation. Single misclick can go all-in on a bluff. |
| OBS-13 | Raise slider thumb 20px (below 44px touch minimum) | **P2** | Mobile Usability | **Medium** | `ActionButtons.svelte:106-111` | Slider thumb is `w-5 h-5` (20x20px). Apple HIG recommends 44x44px minimum touch target. |
| OBS-14 | AI uses identical algorithm for all 5 opponents | **P3** | Competitive Fairness | **High** | `game.ts:755-799` | Only VPIP-based aggression varies. No distinct play styles (tight-aggressive, loose-passive, etc.). Easily exploitable once pattern is learned. |
| OBS-15 | AI postflop strength is purely rank-based, ignores board texture | **P3** | Poker Game Validity | **High** | `game.ts:766-768` | `handStrength = 0.3 + (hand.rank / 9) * 0.7` — bottom pair on a 4-flush board scores the same as bottom pair on a dry board. No concept of draws, position, or relative hand strength. |
| OBS-16 | Stacks reset to 100bb every hand with no UI communication | **P3** | UX Clarity | **High** | `game.ts:299` | The "always 100bb" design is uncommented in code but never explained to the user. Win amount display (+X bb) is misleading since it vanishes. |
| OBS-17 | No sound/audio feedback for any action | **P3** | UX Clarity | **Medium** | (entire app) | No deal sound, no chip sound, no win/loss sound. Silent experience reduces engagement. |
| OBS-18 | Event log shows single line in 10px font | **P3** | UX Clarity | **High** | `table/+page.svelte:237-241` | Only the last event is shown. Font is `text-[10px]` with `text-white/20` (20% opacity). Practically invisible even on desktop. |

### Inferred Issues (high probability, not directly runtime-confirmed)

| # | Title | Severity | Dimension | Confidence | Description |
|---|-------|----------|-----------|------------|-------------|
| INF-01 | Multi-way all-in produces incorrect payouts | **P0** | Rule Integrity | **High** | With no side pot logic, a 3-way all-in where stacks differ will award the full pot to the strongest hand regardless of investment. E.g., if Player A (30bb) beats Player B (60bb) and Player C (100bb), Player A receives the entire 190bb pot instead of only 90bb (their eligible share). |
| INF-02 | Split pot with unequal stacks may produce fractional bb | **P2** | Rule Integrity | **Medium** | `game.ts:722`: `share = s.pot / winners.length` — if pot is odd and there are 2 winners, each gets a non-integer bb amount. Real poker rounds to smallest denomination and awards remainder by position. |
| INF-03 | Rapid Fast Fold could cause timer race condition | **P2** | Technical Stability | **Medium** | If hero Fast Folds rapidly, `clearAllTimers()` then `setTimeout()` sequence could overlap with a pending `gameState.update()` callback, potentially scheduling AI moves on an already-replaced game state. |
| INF-04 | Long sessions may accumulate memory in events array | **P3** | Technical Stability | **Low** | Each hand creates a new `events[]` array, but the previous hand's events are discarded (`s.events = []` at `game.ts:279`). This is actually fine — low risk. |
| INF-05 | Canvas-based WinRateGraph may not render on some mobile browsers | **P3** | Mobile Usability | **Medium** | `WinRateGraph.svelte` uses raw Canvas 2D API with `devicePixelRatio` scaling. Some mobile browsers have Canvas size limits. The graph renders mock data so impact is limited. |

### Blocked Issues (cannot be tested in current environment)

| # | Title | Dimension | Reason Blocked |
|---|-------|-----------|----------------|
| BLK-01 | Actual mobile touch interaction quality | Mobile Usability | No browser automation / physical device available |
| BLK-02 | Animation frame rate on low-end devices | Mobile Usability | Requires device testing |
| BLK-03 | Viewport behavior with mobile keyboard | Mobile Usability | Requires device testing |
| BLK-04 | Portrait vs landscape layout on tablets | Mobile Usability | Requires device testing |
| BLK-05 | Raise slider precision on touch | Interaction Stress | Requires touch device |
| BLK-06 | Memory usage over 100+ hands session | Technical Stability | Requires runtime profiling |
| BLK-07 | Actual game flow UX (does it feel fun?) | Retention Potential | Requires human playtesting |
| BLK-08 | Load time on mobile networks | Technical Stability | Requires network throttling |

---

## Persona Disagreements

### Elite (P-ELITE-01) vs Beginner (P-BEGINNER-01)

| Topic | Elite View | Beginner View |
|-------|-----------|---------------|
| Equity display | "Chen formula is inaccurate for 6-max. Use MC everywhere." | "I don't know what 67.3% means. Please explain." |
| Showdown speed | "1.8s is fine, maybe even slow. Let me click to continue." | "Way too fast. I couldn't read who won or what hand." |
| AI quality | "These bots are terrible. I'll crush them in 20 hands." | "I don't know if AI is good or bad. I just want to play." |
| HUD stats | "VPIP/PFR minimum. I need AF, WTSD, W$SD, 3-bet%." | "What is VPIP? These numbers are scary." |
| BET/RAISE label | "Correct implementation. Appreciate the distinction." | "What's the difference between BET and RAISE?" |
| Sound | "I play with sound off anyway. Don't care." | "Silent game feels broken. Expected at least deal sounds." |
| Side pots | "CRITICAL BUG. Cannot ship without this." | "I don't know what a side pot is." |

### Online (P-MID-ONLINE-01, P-ELITE-01) vs Live (P-MID-LIVE-01)

| Topic | Online View | Live View |
|-------|-----------|-----------|
| Fast Fold | "Essential feature. This is why I'm here." | "Confusing. In live poker you stay at the table." |
| Bet slider | "Slider + presets = perfect workflow." | "I want to type '12.5' exactly. Where's the input box?" |
| HUD stats | "Must have. Can't play without VPIP/PFR." | "HUDs are an online crutch. Show me player tendencies through behavior instead." |
| AI personality | "AI should play reasonable GTO. Personality is irrelevant." | "AI should bluff sometimes, slowplay sometimes, have tells. Make them FEEL like opponents." |
| Table aesthetics | "Function over form. Don't care about felt color." | "The table looks good actually. Missing chip stacks and dealer button placement feels off though." |
| Stack reset | "Acceptable for Fast Fold format." | "In real poker your stack matters. This feels like a toy." |
| Hand replay | "Want hand2note export or at least HH text." | "Want to replay the hand like watching a poker show." |

### Mobile (P-MOBILE-STRESS-01) Unique Concerns

| Concern | Impact |
|---------|--------|
| Hover-only HUD/tooltips | Complete loss of information on mobile |
| 20px slider thumb | Imprecise bet sizing on touch screens |
| No haptic feedback | Actions feel "dead" without vibration |
| No landscape lock warning | Accidental rotation disrupts gameplay |
| 10px event log | Invisible on phone screens |

### Cross-Persona Feature Requests (Requested by 3+ Personas)

| Feature | Personas Requesting | Priority |
|---------|-------------------|----------|
| Hand history / replay | P-ELITE-01, P-MID-ONLINE-01, P-MID-LIVE-01, P-MOBILE-STRESS-01 | **High** |
| Real stats tracking | P-ELITE-01, P-MID-ONLINE-01, P-MID-LIVE-01 | **High** |
| Sound effects | P-BEGINNER-01, P-MID-LIVE-01, P-MOBILE-STRESS-01 | **Medium** |
| Tutorial / help | P-BEGINNER-01, P-MOBILE-STRESS-01, P-MID-LIVE-01 | **Medium** |
| Bet amount text input | P-MID-LIVE-01, P-ELITE-01, P-MID-ONLINE-01 | **Medium** |
| Side pot display | P-ELITE-01, P-MID-ONLINE-01, P-MID-LIVE-01 | **Critical** |
| Variable AI personalities | P-MID-LIVE-01, P-BEGINNER-01, P-MID-ONLINE-01 | **Medium** |
| Session persistence | P-MID-ONLINE-01, P-MOBILE-STRESS-01, P-ELITE-01 | **High** |

---

## Scenario Coverage

| Scenario | Status | Notes |
|----------|--------|-------|
| SC-ONBOARD-01 (Onboarding) | **FAIL** | No tutorial, no explanation of terms, bb unit unexplained, first-time user is dropped into a hand cold |
| SC-TOURNEY-01 (Tournament) | **BLOCKED** | Not implemented. Fast Fold cash format only. |
| SC-CASH-01 (Cash Game Flow) | **PARTIAL PASS** | Hands deal and play correctly. Stacks reset to 100bb (by design). Stats don't track. |
| SC-SHOWDOWN-01 (Showdown) | **CONDITIONAL PASS** | Hand evaluation is mostly correct. Side pots are broken. Showdown display works but is too fast. |
| SC-RECONNECT-01 (Reconnect) | **BLOCKED** | No server, no persistent state. Browser refresh = total loss. |
| SC-MOBILE-01 (Mobile Stress) | **PARTIAL BLOCK** | Responsive CSS looks correct. Touch-specific issues (hover, slider thumb) confirmed via code. Actual device testing blocked. |

---

## Recommendations (Prioritized)

### Must Fix Before Any User Testing (P0)

1. **Implement side pot logic** — This is a fundamental poker rule. Without it, multi-way all-in hands produce incorrect outcomes that any player will notice.

### Should Fix Before Beta (P1)

2. **Add unit tests for hand evaluator** — Verify all 10 hand ranks, edge cases, tiebreakers. This is the foundation of the game; it must be provably correct.
3. **Fix all-in under-raise reopening** — Prevent action from reopening when an all-in is less than a full raise.
4. **Connect stats to actual gameplay** — Even basic session tracking (hands played, bb won/lost this session) would be transformative for retention.
5. **Replace or supplement Chen formula for preflop equity** — Use a lookup table or precomputed MC results for better accuracy.
6. **Fix floating-point hand scoring** — Use integer-only encoding to eliminate any precision risk.

### Should Fix Before Public Launch (P2)

7. **Add mobile-friendly alternatives for hover-only elements** — Replace `group-hover` with click/tap toggles for HUD and tooltips.
8. **Increase slider thumb to 44px touch target** — Critical for mobile bet sizing.
9. **Add showdown pause control** — Let user click "Next Hand" instead of auto-advancing after 1.8s.
10. **Add all-in confirmation dialog** — Prevent misclick all-ins.
11. **Fix BB Fast Fold condition** — Only show when BB is uncontested.
12. **Clean up duplicate store files** — Remove `stores/game.ts` or merge with `stores/gameStore.ts`.

### Should Add for Product Viability (P3)

13. **Sound effects** — Deal, bet, fold, win sounds.
14. **Hand history** — Text-based hand log at minimum.
15. **Tutorial / onboarding** — Explain poker basics, bb unit, equity.
16. **Diverse AI personalities** — At least 3 distinct play styles.
17. **Bet amount text input** — Allow typing exact amounts alongside slider.
18. **Session persistence** — Save game state to localStorage at minimum.
19. **Keyboard shortcuts** — F for fold, C for check/call, R for raise.

---

## Appendix: File Reference

| File | Lines | Role |
|------|-------|------|
| `src/lib/engine/game.ts` | 800 | Core game engine — state management, betting, AI |
| `src/lib/engine/evaluator.ts` | 172 | Hand evaluation — 7-card to best 5-card |
| `src/lib/engine/deck.ts` | 82 | Card/Deck/Shoe management |
| `src/lib/engine/equity.ts` | 171 | Monte Carlo equity + Chen formula |
| `src/lib/stores/gameStore.ts` | 149 | Svelte store bridge — actions + AI scheduling |
| `src/lib/stores/game.ts` | 127 | Legacy mock data store (ranking, stats) |
| `src/lib/components/ActionButtons.svelte` | 215 | Fold/Check/Call/Raise/AllIn UI |
| `src/lib/components/PlayerSeat.svelte` | 166 | Player info + cards + HUD |
| `src/lib/components/PlayingCard.svelte` | 62 | Card rendering |
| `src/lib/components/WinRateGraph.svelte` | 138 | Canvas profit graph |
| `src/lib/components/Header.svelte` | 51 | Navigation bar |
| `src/routes/+page.svelte` | 157 | Lobby page |
| `src/routes/table/+page.svelte` | 253 | Main game table |
| `src/routes/ranking/+page.svelte` | 157 | Leaderboard |
| `src/routes/stats/+page.svelte` | 148 | Player statistics |

---

*Report generated by QA Department — Code Inspection Mode*
*No application code was modified during this review*
