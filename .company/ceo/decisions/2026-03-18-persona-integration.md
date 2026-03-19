# CEO決定ログ: ペルソナ統合プロジェクト

**日付:** 2026-03-18
**起案:** プロダクトオーナー（指示書による）
**判断者:** CEO

## 決定事項

### 振り分け

| 部署 | 担当内容 | ステータス |
|------|---------|-----------|
| 開発（主担当） | Phase A — ペルソナデータ配置、GTO baseline実装、makeAIDecision()リファクタリング、ペルソナ割当、guardrail実装 | 完了 |
| PM | 全Phase A〜Dのタスクトラッキング | 進行中 |
| QA（poker-app/qa_department） | Phase B — シミュレーション検証、Phase C — UX評価 | 進行中 |

### 判断理由
- 100人ペルソナパッケージはプロダクトの根幹を変えるAIエンジン刷新
- 開発部門が主担当として実装し、QAが品質検証を並行実施
- 指示書の実行順序（A→B/C並行→D）に従い、Phase A完了後にPhase B/Cを同時着手

### 技術的意思決定
1. **ペルソナデータ配置先**: `src/data/personas/` — アプリコードからの直接import可能な位置
2. **GTO baseline**: `src/config/gto.ts` に集約 — ハードコード禁止原則に従い設定ファイルに定義
3. **AIエンジン分離**: `ai-decision.ts` として新規モジュール化 — game.ts の肥大化を防止
4. **レガシー互換**: ペルソナ未割当プレイヤー用にfallback関数を残置
5. **guardrail**: `guardrails.ts` として独立モジュール — ゲーム開始時に自動チェック実行

### 成果物
- `src/types/persona.ts` — 型定義
- `src/config/gto.ts` — GTOベースライン
- `src/lib/engine/ai-decision.ts` — ペルソナベースAI判断エンジン
- `src/lib/engine/personas.ts` — ペルソナローダー
- `src/lib/engine/guardrails.ts` — guardrail
- `src/data/personas/` — 100体分データ一式

### ビルド検証
- `npm run check`: 0 errors (245 files)
- `npm test`: 106 tests all green

## リスク評価
- **低リスク**: ペルソナデータは読み取り専用、既存テストに影響なし
- **中リスク**: AIの挙動が大幅に変わるため、Phase Bのシミュレーション検証が重要
- **対策**: guardrailによる自動監視 + QAシミュレーションレポートによる人的検証
