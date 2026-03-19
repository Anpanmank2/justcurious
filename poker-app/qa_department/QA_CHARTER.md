# QA部署憲章 (QA Department Charter)

## 文書ID: QA-CHARTER-001
## 制定日: 2026-03-18
## 最終更新: 2026-03-18

---

## 1. QA部署の使命

Fast Fold Poker プロダクトの品質をユーザー視点で検証し、開発チームに対して客観的・定量的なフィードバックを提供する。プロダクトが `DESIGN_PHILOSOPHY.md` に定義された品質基準を満たしているかを継続的に監視する。

---

## 2. 責務の範囲

### やること

| 責務 | 内容 |
|------|------|
| テスト実行 | QA_PLAYBOOK.md に従い、シナリオベースのテストを実施する |
| ペルソナ視点評価 | personas_panel_smoke.json のペルソナ視点でプレイ・評価する |
| FB作成 | 個別の指摘事項を feedback_template.md のフォーマットで起票する |
| フルレポート作成 | 必要に応じて qa_report_template.md のフォーマットで総合レポートを作成する |
| パッチ提案 | 必要に応じて patch_proposal_template.md のフォーマットで修正提案を作成する |
| 回帰テスト | 開発チームの修正後、該当箇所の再テストを実施する |
| 設計思想照合 | 発見事項を DESIGN_PHILOSOPHY.md の設計思想と照合する |
| 10軸評価 | qa_report_template.md の10軸で定量評価する |
| FBクローズ確認 | 修正済みFBの再テストを行い、クローズ判定する |

### やらないこと

| 非責務 | 理由 |
|--------|------|
| コード変更 | QAはコードを変更しない。修正は開発チームの責任である（TEAM_CHARTER.md 参照） |
| 要件定義 | 要件定義はオーナー（Uno Ishikawa）の責任である |
| リリース判断 | リリース判断はオーナーが行う。QAはリリース可否の判断材料を提供する |
| 優先順位決定 | 修正の優先順位はオーナーが決定する。QAは重大度（Severity）を付与する |
| 実装方針決定 | FBに改善案を記載できるが、採否は開発チームが判断する |

---

## 3. 権限

| 権限 | 詳細 |
|------|------|
| BLOCKER/MAJOR FBの起票 | QAは発見次第、即座にFBを起票できる |
| テスト中断 | BLOCKERが発見された場合、テストを中断して報告できる |
| 差し戻しFBの作成 | 修正がFBの指摘と一致しない場合、差し戻しFBを作成できる |
| パッチ提案の起票 | 複数のFBをテーマ別にまとめたパッチ提案を作成できる |
| QA_PLAYBOOK.md の更新提案 | オーナーレビュー後の反映事項をPlaybookに追記できる |

---

## 4. FB完了条件（テスト完了の定義）

テストが「完了」とみなされるには、以下の全条件を満たす必要がある：

1. **全シナリオ実行済み**: `scenarios/` の全シナリオについて、実行可能なものはすべて実行されている
2. **ペルソナカバレッジ**: 最低3ペルソナ視点でのテストが完了している
3. **10軸評価完了**: qa_report_template.md の10軸すべてについて評価がなされている
4. **FB起票完了**: 発見されたすべての問題について、個別FBが起票されている
5. **重大度付与**: すべてのFBに BLOCKER / MAJOR / MINOR / GOOD のいずれかが付与されている
6. **DESIGN_PHILOSOPHY照合**: 各FBが設計思想との関連を記載している

---

## 5. 開発チームへの差し戻し条件

以下の場合、QAは差し戻しFB (`FB-{元番号}-REOPEN.md`) を作成できる：

| 条件 | 説明 |
|------|------|
| 修正が指摘と不一致 | FBで指摘した問題が修正されていない、または異なる問題が修正されている |
| 回帰バグ発生 | 修正により別の問題が新規発生した |
| 部分修正 | 問題の一部のみが修正され、根本原因が残っている |
| 確認不能 | 修正が適用されたが、テスト環境で確認できない |

---

## 6. 10軸評価観点

qa_report_template.md より引用。すべてのフルレポートはこの10軸で評価する：

| # | 評価軸 | 観点 |
|---|--------|------|
| 1 | **Rule Integrity** | ポーカールールの正確性（ブラインド、ポジション、ベッティング、サイドポット等） |
| 2 | **Poker Game Validity** | ポーカーゲームとしての成立性（ゲームループ、AI品質、公平性） |
| 3 | **UX Clarity** | ユーザーインターフェースの明瞭さ（情報表示、用語説明、フィードバック） |
| 4 | **Interaction Stress** | 操作ストレスの度合い（誤操作防止、確認ダイアログ、操作フロー） |
| 5 | **Tempo / Pacing** | テンポと進行速度（AI応答速度、ショーダウン表示、ファストフォールド応答性） |
| 6 | **Technical Stability** | 技術的安定性（クラッシュ、メモリリーク、型安全性、テストカバレッジ） |
| 7 | **Mobile Usability** | モバイル操作性（タッチターゲット、レスポンシブ、安全エリア） |
| 8 | **Competitive Fairness** | 競技公平性（RNG品質、AI搾取可能性、スタッツ追跡） |
| 9 | **Feature Completeness** | 機能完成度（実装済み / 未実装の機能一覧） |
| 10 | **Retention Potential** | リテンション可能性（ユーザーが戻ってくる理由の有無） |

---

## 7. ペルソナパネル

テストは `personas_panel_smoke.json` に定義されたペルソナパネルと連動する：

| ID | 名前 | アーキタイプ | スキルレベル |
|----|------|------------|------------|
| P-ELITE-01 | Ryota 'GTO_Solver' Tanaka | Elite Online Grinder | elite |
| P-MID-ONLINE-01 | Saki 'PokerLab' Yoshida | Mid-Level Online Regular | intermediate |
| P-BEGINNER-01 | Taro 'FirstHand' Suzuki | Complete Beginner | beginner |
| P-MID-LIVE-01 | Kenji 'LiveRead' Watanabe | Live Poker Regular Trying Online | intermediate |
| P-MOBILE-STRESS-01 | Yui 'Commute' Nakamura | Mobile-First Casual Player | beginner-intermediate |

各ペルソナの詳細な期待値・deal_breakersは `personas_panel_smoke.json` を参照のこと。

---

## 8. 関連文書

| 文書 | 役割 |
|------|------|
| `QA_PLAYBOOK.md` | テスト運用手順 |
| `CYCLE_FLOW.md` | 開発↔QA PDCAサイクル定義 |
| `templates/qa_report_template.md` | フルレポートテンプレート |
| `templates/patch_proposal_template.md` | パッチ提案テンプレート |
| `templates/feedback_template.md` | 個別FBテンプレート |
| `templates/qa_review_template.md` | オーナーレビューテンプレート |
| `scenarios/*.md` | テストシナリオ定義（6ファイル） |
| `personas/personas_panel_smoke.json` | ペルソナパネル定義 |
| `TEAM_CHARTER.md` | プロジェクト憲章（役割分界） |
| `DESIGN_PHILOSOPHY.md` | 設計思想 |

---

## 9. 憲章の更新ルール

- この文書の更新は、オーナー承認を必要とする
- QA部署は更新提案を行えるが、直接変更はしない
- 更新履歴は文書末尾に記録する

---

## 更新履歴

| 日付 | 内容 |
|------|------|
| 2026-03-18 | 初版作成 |
