# Patch Proposal: Fast Fold Poker — Post-Smoke-Test Fixes

## Proposal ID: PP-2026-03-17-001
## Source QA Report: QA-2026-03-17-001
## Date: 2026-03-17
## Status: Pending Approval

---

## Summary

The QA smoke test identified 18 observed issues, 5 inferred issues, and 8 blocked issues across the Fast Fold Poker application. This proposal groups them into **9 fix themes** organized by dependency and priority. The themes separate **engineering fixes** (things that are objectively wrong) from **product decisions** (things that require direction from the product owner). The proposal covers the path from "valid demo" to "shippable beta" — it does not address features beyond the current product scope (tournaments, multiplayer server, accounts).

---

## Fix Themes

---

### THEME-01: Side Pot Engine

| Field | Value |
|-------|-------|
| theme_id | THEME-01 |
| title | Implement side pot calculation and distribution |
| linked_findings | OBS-01, INF-01, INF-02 |
| severity | **P0** |

**Problem Summary**
The `sidePots: PotInfo[]` field exists in the GameState interface but is never populated. The `resolveHand()` function at `game.ts:691-750` awards the entire pot to the single best hand, regardless of each player's investment. In a 3-way all-in with stacks of 30bb, 60bb, and 100bb, the 30bb player could incorrectly receive 190bb. This violates fundamental poker rules and is immediately noticeable by any player who understands all-ins.

Additionally, `game.ts:722` splits ties via `pot / winners.length`, which can produce non-integer bb amounts. Real poker rounds to the smallest denomination and awards the remainder by position (closest to the button).

**Proposed Solution**
1. Before showdown, compute side pots from `totalBet` values of all alive players:
   - Sort alive players by `totalBet` ascending
   - For each unique bet level, create a pot of `(delta × eligible_count)` with the list of eligible player IDs
   - Store in `state.sidePots`
2. In `resolveHand()`, iterate side pots from main pot outward:
   - For each side pot, evaluate only eligible players
   - Award to the best hand among eligible players (or split among ties)
3. Handle tie remainder by awarding to the player closest to the button (positional priority)
4. Update the showdown result overlay to display multiple pot winners when side pots exist

**Gameplay Impact**
Critical. Without this, any multi-way all-in hand produces incorrect outcomes. With this fix, the game becomes rule-correct for all standard scenarios.

**UX Impact**
The showdown overlay needs to display multiple winners (e.g., "Main Pot: You +90bb (Two Pair) / Side Pot: Shark_99 +100bb (Flush)"). Current overlay design assumes a single winner — will need redesign for multi-line results.

**Implementation Risk**
**Medium-High.** Side pot logic is one of the most complex areas of poker engine development. Edge cases include:
- Multiple all-ins at different amounts in the same hand
- All-in during pre-flop with posted blinds counted as investment
- Tie in a side pot (split only that pot, not others)
- Player wins main pot but loses side pot to a different player

The current `resolveHand()` function must be substantially rewritten. Regression risk to existing showdown behavior is high — **THEME-02 (test suite) should be implemented first or in parallel** to catch regressions.

**Estimated Scope**
**L** (4+ hours) — Engine logic + UI display + edge case handling

**Recommendation**
**MUST FIX** — This is the only P0 issue. Cannot ship without it.

---

### THEME-02: Test Foundation

| Field | Value |
|-------|-------|
| theme_id | THEME-02 |
| title | Add test framework and core engine test suite |
| linked_findings | OBS-02 (scoring), OBS-03 (betting rules), OBS-05 (Chen formula) |
| severity | **P1** |

**Problem Summary**
The project has zero tests, zero test framework, and zero test configuration. The hand evaluator, equity calculator, betting engine, and side pot logic (once implemented) have no automated verification. Every code change — including the THEME-01 side pot fix — is a regression risk with no safety net.

**Proposed Solution**
1. Install Vitest (native Vite test runner, zero-config with SvelteKit)
2. Create test suites for the four engine modules:
   - **`evaluator.test.ts`**: All 10 hand ranks, edge cases (A-low straight, Royal vs Straight Flush, kicker comparisons, tie detection), scoring precision verification
   - **`deck.test.ts`**: Shuffle produces 52 unique cards, deal/burn accounting, exhaustion throws
   - **`equity.test.ts`**: Chen formula vs known values, MC equity convergence for known matchups (AA vs KK ≈ 81%)
   - **`game.test.ts`**: Full hand lifecycle, blind posting, position rotation, action processing, street advancement, all-in handling
3. Add `npm test` script
4. Run all tests to green before beginning any other theme

**Gameplay Impact**
None directly. Tests don't change behavior — they verify it.

**UX Impact**
None.

**Implementation Risk**
**Low.** Vitest integrates cleanly with Vite projects. The test files are additive — no application code changes. The only risk is discovering additional bugs during test writing (which is a benefit, not a problem).

**Estimated Scope**
**M** (2-4 hours) — Framework setup + 4 test suites with comprehensive cases

**Recommendation**
**MUST FIX** — Required as a safety net before modifying engine code in any other theme.

---

### THEME-03: Betting Rule Corrections

| Field | Value |
|-------|-------|
| theme_id | THEME-03 |
| title | Fix all-in reopening rules and floating-point scoring |
| linked_findings | OBS-02, OBS-03, OBS-05 |
| severity | **P1** |

**Problem Summary**
Three separate correctness issues in the engine:

**(a) All-in under-raise reopening** (`game.ts:475-481`): When a player goes all-in for an amount that exceeds `currentBet` but by less than a full min-raise, the code resets `numActedThisStreet = 0` and updates `lastAggressor`. This reopens action to players who have already acted. Standard poker rules state: an all-in that is less than a full raise does NOT reopen the betting.

**(b) Hand score floating-point risk** (`evaluator.ts:126-129`): Scores are encoded as `rank * 1e10 + sum(tiebreaker[i] * 15^(4-i))`. While JavaScript's 53-bit integer range (2^53 ≈ 9e15) is sufficient for current values (max ~9e10), the use of `Math.pow` with floating-point multiplication is unnecessary and fragile. An integer-only encoding eliminates any theoretical precision risk.

**(c) Chen formula gap calculation** (`equity.ts:142-156`): The gap between ranks is computed from `RANK_STRENGTH` values (K=8, Q=7, J=6, T=5, 9=4.5, ...) instead of ordinal ranks. This means T-9 has gap=0.5 instead of gap=1, and 9-8 has gap=0.5 instead of gap=1. This understates connectors for middle ranks.

**Proposed Solution**
**(a)** In the `allin` case of `processAction()`, add a condition: only reset `numActedThisStreet` and update `lastAggressor` if `raiseSize >= s.minRaise`. Otherwise, update `currentBet` (to allow calling the all-in amount) but do NOT reopen.

**(b)** Replace floating-point score encoding with a pure integer scheme. Example: `score = rank * 15^5 + tiebreaker[0] * 15^4 + ... + tiebreaker[4] * 15^0`. Maximum value: `9 * 759375 + 14 * 50625 + ... ≈ 7,543,890`. Safely within 32-bit integer range. No `1e10`, no `Math.pow`.

**(c)** Create a separate ordinal rank map for gap calculation: `{A:14, K:13, Q:12, J:11, T:10, 9:9, ...}` and use `Math.abs(ordinal1 - ordinal2) - 1` as the gap value for the Chen formula.

**Gameplay Impact**
**(a)** Fixes a scenario where a player who has already acted gets to act again after a non-qualifying all-in — a rule violation that experienced players would immediately notice. **(b)** Eliminates a theoretical edge case where two very close hands could compare incorrectly. **(c)** Corrects preflop equity display for middle-rank hands (T9s, 98s, etc.).

**UX Impact**
Minimal. The equity % display for some preflop hands will change slightly. No UI changes needed.

**Implementation Risk**
**Low-Medium.** The all-in fix (a) is a small conditional change but requires careful testing — incorrect implementation could make all-ins always fail to reopen, or conversely never reopen. The scoring fix (b) changes every hand comparison — must verify against a comprehensive test suite (THEME-02) before deploying.

**Estimated Scope**
**M** (2-3 hours) — Three targeted fixes + test verification

**Recommendation**
**MUST FIX** — These are poker rule violations and correctness issues.

---

### THEME-04: Live Stats Pipeline

| Field | Value |
|-------|-------|
| theme_id | THEME-04 |
| title | Connect gameplay to stats tracking and ranking |
| linked_findings | OBS-04, OBS-10, OBS-16 |
| severity | **P1** |

**Problem Summary**
The `/stats` page shows hardcoded mock data (5,420 hands, +12.5 bb/100). The `/ranking` page shows hardcoded leaderboard entries. Neither updates based on actual gameplay. The old `stores/game.ts` file exports a `gameState` and types that conflict with the real engine in `stores/gameStore.ts`. The user plays hands that have no lasting consequence — the "competitive Fast Fold" positioning is entirely fictional.

**Proposed Solution**
1. **Consolidate stores**: Remove or repurpose `stores/game.ts`. Move ranking types to a shared types file. Ensure a single source of truth for `gameState`.
2. **Add a session tracker**: Create a `sessionStore.ts` that subscribes to game events and tracks:
   - Hands played this session
   - Total bb won/lost this session
   - VPIP, PFR (from hero actions)
   - Win rate (bb/100)
   - Per-hand results array (for graph data)
3. **Wire stats page**: Replace mock data in `/stats` with live data from `sessionStore`
4. **Wire ranking page**: Generate a ranking that includes the hero's live stats alongside the (still mock) AI players. The hero's rank updates in real time.
5. **Communicate stack reset**: Add a brief explainer to the table page (e.g., "Fast Fold: 100bb固定 — 毎ハンド同条件でWin Rateを競う") so users understand why stacks reset.

**Gameplay Impact**
Transformative for retention. Users can now see their actual win rate, track improvement, and compete on the leaderboard. The "one more hand" loop gains purpose.

**UX Impact**
Stats page goes from static mock to live data. Graph shows real session curve. Ranking page shows the hero's real position. Stack reset is explained. The old store file's conflicting types are eliminated.

**Implementation Risk**
**Medium.** The store consolidation requires updating imports in `ranking/+page.svelte` and `stats/+page.svelte`. The session tracker is new code but doesn't touch the game engine. Risk of breaking existing ranking/stats page styling during the transition.

**Estimated Scope**
**L** (4+ hours) — Store consolidation + session tracker + two page rewires + explainer UI

**Recommendation**
**MUST FIX** — Mock data fundamentally undermines the product's value proposition.

---

### THEME-05: Mobile Touch Compatibility

| Field | Value |
|-------|-------|
| theme_id | THEME-05 |
| title | Fix hover-dependent UI and touch target sizes |
| linked_findings | OBS-07, OBS-08, OBS-13 |
| severity | **P2** |

**Problem Summary**
Three mobile-specific issues block a significant portion of the target audience:
- Opponent VPIP/PFR HUD uses `group-hover:flex` — invisible on touch devices (`PlayerSeat.svelte:129`)
- Equity and blinds tooltips use `group-hover:block` — non-functional on mobile (`table/+page.svelte:86-89,96-99`)
- Raise slider thumb is 20x20px, below the 44px Apple HIG minimum (`ActionButtons.svelte:106-111`)

**Proposed Solution**
1. **HUD**: Replace hover trigger with a tap-to-toggle. On tap, show/hide the VPIP/PFR overlay. Alternatively, make it always visible in a compact format (no toggle needed).
2. **Tooltips**: Replace hover tooltips with tap-to-open popovers. Use a small `(?)` icon as the touch target. Dismiss on tap-outside.
3. **Slider thumb**: Increase to `w-11 h-11` (44x44px). Adjust the visual design to remain aesthetic at the larger size.

**Gameplay Impact**
Mobile players gain access to HUD stats and educational tooltips that are currently invisible to them. Bet sizing becomes more precise on touch.

**UX Impact**
Visible UI changes to HUD, tooltips, and slider. The tap-to-toggle pattern must be intuitive and not clutter the screen.

**Implementation Risk**
**Low.** These are CSS/interaction changes. No engine logic affected. Risk of overlapping tap targets if HUD popovers are poorly positioned. Slider visual may need design iteration.

**Estimated Scope**
**M** (2-3 hours) — Three targeted UI fixes

**Recommendation**
**SHOULD FIX** — Affects all mobile users. The app positions itself as mobile-friendly but blocks information on mobile.

---

### THEME-06: Showdown & Pacing Controls

| Field | Value |
|-------|-------|
| theme_id | THEME-06 |
| title | Add showdown pause control and improve result display |
| linked_findings | OBS-09, OBS-18 |
| severity | **P2** |

**Problem Summary**
The showdown result overlay displays for exactly 1800ms before auto-advancing. This is too fast for beginners to read the winning hand name, the winner's name, and the amount won — especially when they need to understand WHY they lost. There is no way to pause or extend the display. The event log at the bottom shows only the last event in 10px font at 20% opacity — practically invisible.

**Proposed Solution**
Two options (requires product decision — see below):

**Option A: Click-to-Continue**
Replace the auto-advance timer with a "Next Hand" button at the bottom of the showdown overlay. User must explicitly click to proceed. Keep auto-advance as a fallback after 8-10 seconds of inactivity.

**Option B: Longer Timer + Tap-to-Skip**
Increase showdown display from 1800ms to 3500ms. Allow experienced users to tap anywhere to skip immediately. This preserves the flow for grinders while giving beginners more time.

Additionally (for both options): Replace the single-line event log with a scrollable mini-log showing the last 3-5 events, at 12px font with 40% opacity.

**Gameplay Impact**
Beginners get more time to learn and process results. Grinders retain control of their pace. Neither group is blocked.

**UX Impact**
Showdown phase behavior changes. A new "Next Hand" button or tap-to-skip interaction appears. Event log becomes more visible and informative.

**Implementation Risk**
**Low.** Timer adjustment is trivial. The click-to-continue button adds a small interaction. Event log expansion is CSS + minor template change. No engine changes.

**Estimated Scope**
**S** (1-2 hours)

**Recommendation**
**SHOULD FIX** — Directly impacts beginner retention and learning.

---

### THEME-07: Action Safety

| Field | Value |
|-------|-------|
| theme_id | THEME-07 |
| title | Add all-in confirmation and fix BB Fast Fold condition |
| linked_findings | OBS-06, OBS-12 |
| severity | **P2** |

**Problem Summary**
Two interaction safety issues:
- The ALL IN button in the raise slider panel triggers immediately with no confirmation (`ActionButtons.svelte:87-94`). A single misclick goes all-in.
- The BB Fast Fold button appears even when the BB faces a raise (`game.ts:401`). The code comment says "no raise" but the condition doesn't check for it. Mechanically this works (it's just folding), but the special "Fast Fold" UX implies an uncontested situation, which is misleading.

**Proposed Solution**
1. **All-in confirmation**: When ALL IN is tapped, show a brief confirmation state (e.g., button changes text to "CONFIRM ALL IN" with a red pulsing border, requiring a second tap within 3 seconds). Single-tap no longer commits.
2. **BB Fast Fold condition**: Add `&& state.currentBet <= state.bigBlind` to the `canBBFastFold` check. This ensures BB Fast Fold is only available when no one has raised — the BB's optional check-or-raise situation. When facing a raise, the standard FOLD button is sufficient.

**Gameplay Impact**
Prevents accidental all-ins. BB Fast Fold now only appears in the correct game state.

**UX Impact**
All-in requires two taps (same pattern as the raise slider). BB Fast Fold disappears when facing a raise — one fewer button on screen in that situation, which is simpler.

**Implementation Risk**
**Low.** Both are small, localized changes. The all-in confirmation is UI-only. The BB Fast Fold fix is a one-line condition.

**Estimated Scope**
**S** (< 1 hour)

**Recommendation**
**SHOULD FIX** — Low cost, meaningful misclick protection.

---

### THEME-08: AI Personality System

| Field | Value |
|-------|-------|
| theme_id | THEME-08 |
| title | Introduce distinct AI play styles |
| linked_findings | OBS-14, OBS-15 |
| severity | **P3** |

**Problem Summary**
All 5 AI opponents use the identical `makeAIDecision()` algorithm (`game.ts:755-799`). Variation comes only from VPIP-based aggression. Postflop hand strength is purely rank-based (`hand.rank / 9`) — bottom pair on a 4-flush board scores identically to bottom pair on a dry rainbow board. Within 50-100 hands, an attentive player recognizes the pattern and can exploit it indefinitely. AI provides no challenge and no variety.

**Proposed Solution**
1. Define 3-4 AI archetypes:
   - **TAG (Tight-Aggressive)**: Low VPIP, high aggression when entering. Folds weak hands, raises strong ones.
   - **LAG (Loose-Aggressive)**: High VPIP, high aggression. Plays many hands, bets/raises frequently.
   - **Calling Station**: High VPIP, low aggression. Calls everything, rarely raises.
   - **NIT**: Very low VPIP, minimal aggression. Only plays premium hands.
2. Assign each AI a random archetype on game creation
3. Improve postflop hand strength evaluation:
   - Factor in flush draw potential (3-4 suited cards on board)
   - Factor in straight draw potential (connected board)
   - Factor in relative hand strength (top pair vs bottom pair, using kicker comparison to board)
4. Add light bluffing logic for LAG/TAG archetypes (bet with nothing on certain board textures)

**Gameplay Impact**
Significant for retention. Players face varied opponents that require different strategies. The game becomes less predictable and more educational.

**UX Impact**
None directly — AI decisions happen internally. Could optionally add archetype indicators to AI names (e.g., style-colored name borders) but this is not required.

**Implementation Risk**
**Medium.** Changing AI decision logic could produce degenerate behavior (e.g., AI always folding, or always going all-in). Requires playtesting. The postflop improvement requires careful calibration of thresholds. Recommend implementing behind a simple A/B flag initially.

**Estimated Scope**
**L** (4+ hours) — Archetype system + improved evaluation + calibration/playtesting

**Recommendation**
**NICE TO HAVE** — Important for retention but not a correctness issue. Can ship beta without it.

---

### THEME-09: Structural Cleanup

| Field | Value |
|-------|-------|
| theme_id | THEME-09 |
| title | Remove dead store, address shallow copy pattern |
| linked_findings | OBS-10, OBS-11 |
| severity | **P3** |

**Problem Summary**
Two structural code quality issues:
- `stores/game.ts` contains a legacy `GameState` interface and `Suit` type that conflict with the engine's real types in `engine/deck.ts`. Two files export `gameState`. The ranking and stats pages import from the old file.
- All game state functions use `{ ...state }` (shallow copy), meaning nested objects (seats, board, shoe, events) are shared references. Mutations to these nested objects affect the original state. This works today because Svelte's `store.update()` replaces the reference, but it's fragile.

**Proposed Solution**
1. **Store consolidation** (overlaps with THEME-04): If THEME-04 is approved, this is handled as part of that theme. If THEME-04 is deferred, at minimum rename the old store's `gameState` export to `mockGameState` to prevent accidental confusion, and add a `@deprecated` annotation.
2. **Shallow copy**: Defer to a future refactor. The current pattern works for Svelte stores. Converting to deep copy (e.g., `structuredClone()`) would impact performance for every state update. Not worth the risk/cost ratio today.

**Gameplay Impact**
None.

**UX Impact**
None.

**Implementation Risk**
**Low** for store rename. **Medium** for deep copy conversion (deferred).

**Estimated Scope**
**S** if THEME-04 is approved (subsumed). **S** standalone for rename-only.

**Recommendation**
**DEFER** — Subsumed by THEME-04 if approved. Otherwise, minimal standalone rename.

---

## Product Decisions Needed

The following questions **cannot be answered by engineering alone** and require product owner direction before implementation begins:

### PD-01: Showdown Pacing Model
**Question:** Should showdown use click-to-continue (Option A) or longer timer with tap-to-skip (Option B)?

| | Option A: Click-to-Continue | Option B: Longer Timer + Tap-to-Skip |
|-|---|---|
| Pros | User always in control. Beginners never rushed. | Preserves flow for grinders. No extra button. |
| Cons | Adds one mandatory click per hand. Grinders may find it tedious. | Beginners may still miss results. |
| Best for | Beginner-focused product | Grinder-focused product |

**Recommendation:** Option B with 3500ms default. This matches the product's Fast Fold identity while nearly doubling the current read time.

### PD-02: AI Investment Level
**Question:** Should THEME-08 (AI personality) be included in the beta, or deferred to a later release?

| | Ship with Beta | Defer |
|-|---|---|
| Pros | Better first impression, longer retention | Faster beta launch, simpler scope |
| Cons | +4 hours development, requires calibration | AI remains exploitable, limits retention |

**Recommendation:** Defer to post-beta. Fix correctness (THEME-01/02/03) and tracking (THEME-04) first. AI quality is a retention concern, not a correctness concern.

### PD-03: Target Audience Priority
**Question:** When elite and beginner persona needs conflict (equity display accuracy, HUD depth, pacing), which audience takes priority?

This affects:
- THEME-05 (HUD): Always-visible compact format (beginner-friendly) vs tap-to-toggle (grinder-friendly)
- THEME-06 (Pacing): Longer default timer (beginner) vs shorter with skip (grinder)
- Future: Tutorial depth, equity explanation depth, stat complexity

**Recommendation:** Prioritize beginner accessibility for beta. The app is single-player vs AI — competitive grinders will move to real-money platforms. The product's value is as a learning and practice tool.

### PD-04: Session Persistence Scope
**Question:** How much session data should persist across browser refreshes?

| Level | What's Saved | Storage | Complexity |
|-------|-------------|---------|------------|
| None (current) | Nothing | — | Zero |
| Session stats only | Hands, win rate, graph | localStorage | Low |
| Full game state | Mid-hand state + stats | localStorage | Medium |
| Account-based | Cross-device stats | Server/DB | High |

**Recommendation:** Session stats via localStorage for beta (THEME-04 scope). Full game state persistence is a nice-to-have. Account-based is a future release concern.

---

## Approval Checklist

- [ ] Product owner has reviewed all 9 fix themes
- [ ] Product decisions PD-01 through PD-04 are answered
- [ ] Engineering scope estimates are validated (total: ~20-30 hours for approved themes)
- [ ] Implementation order is agreed
- [ ] Accepted that THEME-08 (AI) and THEME-09 (structural cleanup) may be deferred
- [ ] Risk mitigations for THEME-01 (side pots) are accepted — THEME-02 (tests) goes first
- [ ] No code changes will be made until this proposal is approved

---

## Suggested Implementation Order

The order below respects **dependencies** (tests before engine changes), **severity** (P0 before P1), and **risk management** (safety net before dangerous changes):

```
Phase 1: Safety Net
  ├── THEME-02  Test Foundation             [M] ← FIRST. No engine changes without tests.
  │
Phase 2: Correctness
  ├── THEME-03  Betting Rule Corrections    [M] ← Fix scoring + all-in rules (verified by tests)
  ├── THEME-01  Side Pot Engine             [L] ← Hardest change, now protected by tests
  │
Phase 3: Product Value
  ├── THEME-04  Live Stats Pipeline         [L] ← Makes gameplay meaningful
  │
Phase 4: Polish
  ├── THEME-07  Action Safety               [S] ← Quick win: all-in confirm + BB fold fix
  ├── THEME-05  Mobile Touch Compatibility  [M] ← Unlocks mobile audience
  ├── THEME-06  Showdown & Pacing Controls  [S] ← Depends on PD-01 answer
  │
Phase 5: Optional / Deferred
  ├── THEME-08  AI Personality System       [L] ← Deferred unless PD-02 says otherwise
  └── THEME-09  Structural Cleanup          [S] ← Subsumed by THEME-04
```

**Critical path:** THEME-02 → THEME-03 → THEME-01 → THEME-04. These four themes take the product from "broken demo" to "functional beta." Phases 4-5 are parallelizable and can follow in any order.

**Estimated total for Phases 1-4:** 15-22 hours
**Estimated total including Phase 5:** 22-30 hours

---

## Risk Summary

| Theme | Risk | Mitigation |
|-------|------|------------|
| THEME-01 (Side Pots) | Most complex change. High regression risk to showdown behavior. | THEME-02 tests go first. Test every side pot edge case before merging. |
| THEME-03 (Scoring) | Changes hand comparison for every hand. Incorrect change = wrong winners. | Comprehensive evaluator test suite in THEME-02. Run full test suite after change. |
| THEME-04 (Stats Pipeline) | Store consolidation may break ranking/stats pages. | Test both pages manually after store migration. |
| THEME-08 (AI) | New AI behavior may be degenerate (always fold, always all-in). | Defer to post-beta. When implemented, add AI behavior unit tests and playtest. |

---

## プロダクトオーナー向けサマリー (Japanese Summary)

### 概要

QA部門による初回スモークテストが完了しました。現状は「動くデモ」であり「出荷可能なプロダクト」ではありません。

### 重大な問題点

1. **サイドポットが未実装（P0）** — 複数プレイヤーのオールイン時に、ポットの配分が完全に間違っています。ポーカーの基本ルール違反です。
2. **テストがゼロ** — ハンド評価やベッティングロジックの自動テストが一切ありません。コード変更のたびに壊れるリスクがあります。
3. **統計データがすべてモック** — スタッツページとランキングページは固定のダミーデータを表示しています。実際のプレイ結果は一切反映されません。

### 提案する修正の流れ

| フェーズ | 内容 | 規模 |
|---------|------|------|
| 1. 安全網 | テストフレームワークの導入 | M |
| 2. 正確性 | ベッティングルール修正 + サイドポット実装 | M + L |
| 3. 製品価値 | スタッツとランキングを実データに接続 | L |
| 4. 改善 | モバイル対応・ショーダウン改善・操作安全性 | S + M + S |

### プロダクト判断が必要な項目

4つの判断事項があります（上記 PD-01〜PD-04 参照）：
- **PD-01**: ショーダウン後の進行方法（ボタンクリック式 or 長めタイマー＋スキップ）
- **PD-02**: AI個性システムをベータに含めるか、後回しにするか
- **PD-03**: 初心者と上級者の要望が衝突する場合、どちらを優先するか
- **PD-04**: セッションデータの保存範囲（ブラウザリロードで消える問題）

### 次のステップ

このパッチ提案を承認いただければ、コード変更を開始します。**承認されるまでコードの変更は行いません。**

---

*Proposal prepared by QA Department*
*No application code was modified during this proposal*
