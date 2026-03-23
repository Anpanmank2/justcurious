# poker-app

6-max No-Limit Hold'em キャッシュゲームを題材にした SvelteKit プロトタイプです。ダークテーマのテーブル UI、ランキング、統計表示、ペルソナ設定、QA ドキュメントをひとまとめにしています。

このディレクトリは、将来的に独立したプロダクトリポジトリとして切り出す前提で整理しています。セットアップや運用の理解に、ルートの `.company/` を必須にしない方針です。

## 主な内容

- `/table`: テーブル画面、アクションボタン、ハンド進行、ショーダウン表示
- `/ranking`: リーグ順位とプレイヤー比較ビュー
- `/stats`: セッション統計や推移表示
- `src/data/personas/`: AI ペルソナ定義
- `qa_department/`: QA シナリオ、フィードバック、リリースメモ、レポート
- `PROJECT_OPERATIONS.md`: このプロダクト単体での運用境界と分離方針

## セットアップ

```sh
npm install
```

## 開発コマンド

```sh
npm run dev
npm run build
npm run preview
npm run check
npm run test
```

## 技術スタック

- SvelteKit
- Svelte 5
- TypeScript
- Vitest

## ディレクトリの見どころ

```text
poker-app/
├── src/
│   ├── routes/          # ランディング、テーブル、ランキング、統計
│   ├── lib/components/  # UI コンポーネント
│   ├── lib/engine/      # ゲーム進行・評価ロジック
│   ├── lib/stores/      # セッション、ゲーム、リーグ状態
│   └── data/personas/   # ペルソナ定義
├── qa_department/       # QA 資産
├── static/
└── package.json
```

## プロダクト運用ドキュメント

- `PROJECT_OPERATIONS.md`: このリポジトリに残すべき運用文脈
- `TEAM_CHARTER.md`: プロジェクト責任範囲
- `DESIGN_PHILOSOPHY.md`: 体験と設計の判断軸
- `HARDCODE_AUDIT.md`: ハードコード管理の監査メモ
- `qa_department/QA_CHARTER.md`: QA 部署の役割定義
- `qa_department/QA_PLAYBOOK.md`: QA 実行フロー

## 補足

- 現在はフロントエンド試作と検証資産を同居させた構成です
- 実装意図や開発判断の補足は `poker-app-dev-directive.md` や各種 handoff ドキュメントにあります
- 会社全体の運営ログはルートの `.company/` 側にありますが、このディレクトリは単独で読める状態を目指します
