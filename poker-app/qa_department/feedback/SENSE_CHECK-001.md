# SENSE_CHECK-001

## 日付: 2026-03-18
## 発見者: QAチーム（自動検証）
## 重要度: LOW〜MEDIUM

### 検出された違和感・改善候補

#### SC-01: ツールチップ外タップで閉じない（LOW）
- **ファイル**: `src/routes/table/+page.svelte` line 70, 94
- **状態**: `showEqTooltip` と `showBbTooltip` はonclickトグルだが、ツールチップ外タップで閉じない
- **一般的なポーカーアプリ**: 背景タップで閉じる
- **提案**: `window.addEventListener('click')` またはSvelteの `use:clickOutside` アクションで閉じ処理

#### SC-02: ショーダウンでベストハンド5枚が表示されない（MEDIUM）
- **ファイル**: `src/routes/table/+page.svelte` line 198-212
- **状態**: 結果オーバーレイに `winnerName` と `handName` と `amount` のみ表示
- **初心者への影響**: 「なぜそのハンドが勝ったのか」が分からない
- **PokerStars/GGPoker**: ウィニングハンドのカードがハイライトされる

#### SC-03: スタック100bbリセットの説明がUIにない（LOW）
- **ファイル**: `src/lib/engine/game.ts` line 305
- **状態**: 毎ハンドスタックが100bbにリセットされるが、UIに説明がない
- **初心者**: 「勝った分が消えた → バグ?」と感じる可能性

#### SC-04: AIが全員同一ロジック（LOW）
- **ファイル**: `src/lib/engine/game.ts` makeAIDecision()
- **状態**: 全AIが同じ判断関数。VPIPの差のみが変動要素
- **経験者**: 50-100ハンドでパターンを見抜ける
- **提案**: プレイスタイル分類（TAG/LAG/TIGHT-PASSIVE等）で分岐

#### SC-05: 行動ポップアップ時間の重なり可能性（LOW）
- **設定**: `actionPopupMs: 2800`, AIディレイ: 350-900ms
- **状態**: clearTimeoutで前回タイマーをキャンセル済みだが、次のアクションが来る前に複数ポップアップが同時に見える瞬間がある可能性
- **対応済み**: PlayerSeat.svelteでclearTimeout処理あり

### 対応方針

- SC-01, SC-03: 次回スプリントで対応可能（工数小）
- SC-02: オーナー判断待ち（情報表示ポリシーに関わる）
- SC-04: 長期課題（AI改善は別THEMEとして切り出し推奨）
- SC-05: 現状問題なし（監視継続）
