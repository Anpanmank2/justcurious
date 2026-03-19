# HARDCODE_AUDIT.md

## 監査対象

- `poker-app/src`
- 監査日: 2026-03-18
- フェーズ: `Phase 1`

## 監査方針

本監査では、以下をハードコードとして扱う。

1. 色コード、グラデーション、影、透過率
2. 固定サイズ、固定余白、固定アニメーション時間
3. UI ラベル、ツールチップ、バッジ文言
4. モック統計値、サンプルランキング値
5. ゲーム表示に関わる固定値
6. 将来的に `config/` と `types/` へ移すべき値

## 集計サマリー

- `#[0-9a-fA-F]{3,8}` に一致する色指定: 少なくとも `84` 箇所
- `style="..."` による inline style: 少なくとも `10` 箇所
- `onclick=` を持つ Svelte 要素: 少なくとも `16` 箇所
- ロビーの明示的なモック数値: 少なくとも `9` 箇所
- `gameStore.ts` の進行タイミング定数参照: `8` 箇所

## 監査結果

| # | ファイル:行 | カテゴリ | 現状 | あるべき姿 | 重要度 |
|---|---|---|---|---|---|
| 1 | `src/routes/table/+page.svelte:68` | 行動色 | `fold/call/raise/check/allin` のログ色が文字列で直書き | `config.theme.actionColors` 参照 | HIGH |
| 2 | `src/routes/table/+page.svelte:117` | 背景テーマ | メイン背景グラデーションが直書き | `config.theme.pageBackground` 参照 | HIGH |
| 3 | `src/routes/table/+page.svelte:96` | 座席レイアウト | 6席の位置指定がクラス文字列配列で直書き | `config.ui.seatPositions` 参照 | HIGH |
| 4 | `src/routes/table/+page.svelte:146` | ブラインド表示 | `0.5/1 bb`, `6-Max` が直書き | `config.game.blinds`, `config.game.tableSizeLabel` 参照 | HIGH |
| 5 | `src/routes/table/+page.svelte:175` | テーブル装飾 | ドットパターン、光沢演出が inline style で直書き | `config.theme.tableTexture` / CSS token 化 | MEDIUM |
| 6 | `src/routes/table/+page.svelte:192` | ポット装飾 | ミニチップ3段の色・位置・サイズが直書き | `config.theme.potDisplay`, `config.ui.potChips` 参照 | MEDIUM |
| 7 | `src/routes/table/+page.svelte:197` | UIテキスト | `POT`, `bb` ラベルが直書き | `config.ui.labels` 参照 | MEDIUM |
| 8 | `src/routes/table/+page.svelte:254` | ショーダウン表示 | ゴールド系色、最小幅、強調表現が直書き | `config.theme.showdownOverlay` 参照 | MEDIUM |
| 9 | `src/routes/table/+page.svelte:279` | ログ表示件数 | `actionLog.slice(-5)` が固定 | `config.ui.actionLog.visibleEntries` 参照 | MEDIUM |
| 10 | `src/routes/table/+page.svelte:127` | a11y警告記録 | clickable `div` により `npm run check` で a11y 警告 | Phase 1 では修正しない。Phase 3 以降で UI コンポーネント化 | LOW |
| 11 | `src/routes/table/+page.svelte:145` | a11y警告記録 | blind tooltip も clickable `div` により a11y 警告 | Phase 1 では修正しない。Phase 3 以降で button/popover 化 | LOW |
| 12 | `src/lib/components/ActionButtons.svelte:21` | プリセット文言 | `33%`, `50%`, `75%`, `100%`, `ALL IN` が直書き | `config.ui.raisePresets` と `config.ui.labels` 参照 | HIGH |
| 13 | `src/lib/components/ActionButtons.svelte:39` | レイズ刻み | `0.5` 刻みがロジックに直書き | `config.game.raiseStepBb` 参照 | HIGH |
| 14 | `src/lib/components/ActionButtons.svelte:156` | 入力UI色 | RAISE 入力欄の背景色、枠線色、フォーカス影が直書き | `config.theme.actionPanel.raiseInput` 参照 | HIGH |
| 15 | `src/lib/components/ActionButtons.svelte:190` | 確認文言 | `ALL IN {stack} bb?`, `CANCEL`, `CONFIRM` が直書き | `config.ui.confirmationMessages` 参照 | MEDIUM |
| 16 | `src/lib/components/ActionButtons.svelte:220` | ボタン色 | FOLD / CHECK / CALL / RAISE の配色と hover が直書き | `config.theme.actionButtons` 参照 | HIGH |
| 17 | `src/lib/components/ActionButtons.svelte:280` | 補助機能文言 | `FAST FOLD` 文言とオレンジ系配色が直書き | `config.ui.labels.fastFold`, `config.theme.fastFoldButton` 参照 | MEDIUM |
| 18 | `src/lib/components/PlayerSeat.svelte:24` | モックアバター | `😎`, `🤖`, `🦊` などのアバター割当が直書き | `config.ui.playerAvatars` 参照 | MEDIUM |
| 19 | `src/lib/components/PlayerSeat.svelte:29` | 行動ラベル | `FOLD`, `CHECK`, `CALL`, `RAISE`, `ALL IN` が直書き | `config.ui.actionLabels` 参照 | HIGH |
| 20 | `src/lib/components/PlayerSeat.svelte:33` | 行動色 | アクションポップアップの背景・文字色が直書き | `config.theme.actionPopup` 参照 | HIGH |
| 21 | `src/lib/components/PlayerSeat.svelte:107` | 席デザイン | アバター、ネームプレート、ディーラーボタン、ベットチップの色・サイズが直書き | `config.theme.playerSeat` / `config.ui.playerSeat` 参照 | HIGH |
| 22 | `src/lib/components/PlayerSeat.svelte:149` | スタック閾値 | `> 50`, `> 20` による色分岐が直書き | `config.ui.stackThresholds` 参照 | HIGH |
| 23 | `src/lib/components/PlayerSeat.svelte:49` | アニメーション時間 | アクション表示 `2.8s`, タイマーバー `20s` が直書き | `config.ui.timers` / `config.theme.animation` 参照 | MEDIUM |
| 24 | `src/lib/components/PlayingCard.svelte:13` | スーツ配色 | 4色スーツの背景・ボーダー・シャドウがコンポーネントに直書き | `config.theme.cardSuits` 参照 | HIGH |
| 25 | `src/lib/components/PlayingCard.svelte:21` | カード寸法 | `68x94`, `46x64`, `56x78` 相当のサイズが直書き | `config.ui.cardSizes` 参照 | HIGH |
| 26 | `src/lib/components/PlayingCard.svelte:50` | 裏面デザイン | 赤グラデーション、チェック柄、内枠が直書き | `config.theme.cardBack` 参照 | MEDIUM |
| 27 | `src/lib/components/Header.svelte:4` | ナビ文言 | `LOBBY`, `PLAY`, `RANKING`, `STATS`, `BETA` が直書き | `config.ui.navigation` 参照 | LOW |
| 28 | `src/routes/+page.svelte:4` | モック統計値 | `4127`, `312`, `847293`, `12450` が直書き | Phase 2 以降で live data か mock config に分離 | HIGH |
| 29 | `src/routes/+page.svelte:11` | モックランキング | `recentWinners` が固定配列 | Phase 2 以降で live ranking store または mock source 分離 | HIGH |
| 30 | `src/routes/+page.svelte:40` | マーケ文言 | `6-Max NLHE / 100bb固定 / 完全無料` などのコピーが直書き | `config.ui.lobbyCopy` 参照 | MEDIUM |
| 31 | `src/routes/stats/+page.svelte:21` | ラベル文言 | `Total Hands`, `Win Rate`, `EV Win Rate`, `Total Profit` が直書き | `config.ui.statsLabels` 参照 | LOW |
| 32 | `src/routes/stats/+page.svelte:77` | inline style | 進捗バー幅が `style="width: ..."` で直書き | CSS変数か共通 progress component を使用 | LOW |
| 33 | `src/routes/stats/+page.svelte:125` | フォーマット文言 | `6-Max Fast Fold / 100bb` が直書き | `config.ui.formatLabels` 参照 | MEDIUM |
| 34 | `src/routes/ranking/+page.svelte:5` | フィルタ閾値 | `all/weekly/daily`, `100/1000/5000/10000` が直書き | `config.ui.rankingFilters` 参照 | MEDIUM |
| 35 | `src/routes/ranking/+page.svelte:124` | バッジ文言 | `YOU` が直書き | `config.ui.labels.youBadge` 参照 | LOW |
| 36 | `src/lib/components/WinRateGraph.svelte:49` | Canvas色とフォント | `rgba(...)`, `#22c55e`, `JetBrains Mono`, `Inter` が直書き | `config.theme.graph` 参照 | MEDIUM |
| 37 | `src/lib/stores/gameStore.ts:58` | 進行タイミング | `350`, `900`, `3000`, `300` のタイミング定数が直書き | `config.game.timing` 参照 | HIGH |
| 38 | `src/lib/engine/game.ts:196` | ゲーム基本値 | `100bb`, `0.5 SB`, Monte Carlo 回数 `500/2000`, AI noise `0.3` が直書き | `config.game.rules`, `config.game.simulation`, `config.game.ai` 参照 | HIGH |
| 39 | `src/lib/stores/game.ts:154` | EV係数 | `profit * 0.8`, `winRate * 0.8` が説明なしで直書き | `config.constants.estimatedEvFactor` 参照、または仕様確認 | MEDIUM |

## 優先度別まとめ

### HIGH

- テーマ色、カード仕様、席デザイン、テーブルレイアウト
- BB表記とゲームフォーマット文言
- モック統計値とロビーランキング
- ゲーム進行タイミングと基本ルール定数
- レイズ UI の刻み幅、プリセット、ボタン配色

### MEDIUM

- 装飾用の影、光沢、グラデーション
- 確認ダイアログ文言
- ログ表示件数
- アニメーション時間
- バッジ、補助コピー、グラフ色

### LOW

- ナビゲーション文言
- a11y 警告の記録
- 一部のラベル定義

## Phase 1 の記録事項

### a11y warnings

`npm run check` では `src/routes/table/+page.svelte` に 4 件の a11y 警告がある。

- Equity tooltip の clickable `div`
- Blind tooltip の clickable `div`

Phase 1 では修正せず、監査記録のみ保持する。

### Vitest

`npm test` は起動したが完走しなかった。

- Phase 1 では原因調査・修正を行わない
- Phase 3 以降のテスト整備対象として記録のみ保持する

## 結論

現行実装は、デザイン意図そのものが存在しないのではなく、ほぼすべての重要な意図が `Svelte` コンポーネント内のリテラルに閉じ込められていることが問題である。

Phase 2 以降の優先順は次の通り。

1. `theme/game/ui/constants` の config 層を作る
2. `PlayingCard`, `PlayerSeat`, `ActionButtons`, `table/+page.svelte` から値を外出しする
3. ロビーとランキングのモック値を source 分離する
4. `gameStore.ts` と `game.ts` の時間・ルール定数を設定層へ移す
