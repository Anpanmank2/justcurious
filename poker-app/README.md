# poker-app

6-max No-Limit Hold'em キャッシュゲームを題材にした SvelteKit プロトタイプです。ダークテーマのテーブル UI、ランキング、統計表示、ペルソナ設定、QA ドキュメントをひとまとめにしています。

## 主な内容

- `/table`: テーブル画面、アクションボタン、ハンド進行、ショーダウン表示
- `/ranking`: リーグ順位とプレイヤー比較ビュー
- `/stats`: セッション統計や推移表示
- `src/data/personas/`: AI ペルソナ定義
- `qa_department/`: QA シナリオ、フィードバック、リリースメモ、レポート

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

## 補足

- 現在はフロントエンド試作と検証資産を同居させた構成です
- 実装意図や開発判断の補足は `poker-app-dev-directive.md` や各種 handoff ドキュメントにあります
