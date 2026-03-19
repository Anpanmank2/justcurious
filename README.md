# cc-company

このリポジトリは、`company` スキル群と、その運用例・派生プロジェクトをまとめたワークスペースです。現状は「仮想会社運営」と「ポーカーアプリ開発」の両方を同居させています。

## 含まれているもの

- `plugins/company/`: `/company` トリガーで使う仮想会社運営スキル
- `.company/`: 実際に生成・運用している社内ワークスペース例
- `poker-app/`: 6-max NLHE キャッシュゲームの SvelteKit プロトタイプ
- `monetize-challenge/`: 事業化・販売検証用ドキュメント群

## `company` スキル概要

`/company` を実行すると、秘書が窓口となってヒアリングし、必要な部署構成を提案・生成します。日常運用では、ユーザーは部署を意識せず秘書に依頼するだけで、必要に応じて CEO が各部署へ仕事を振り分けます。

![組織構成図](image.png)

```text
あなた -> 秘書 -> CEO -> 各部署
```

- 秘書: 窓口、TODO管理、壁打ち、メモ整理
- CEO: 裏方の意思決定と部署振り分け
- 各部署: PM、リサーチ、開発などの専門作業

実装の中心は `plugins/company/skills/company/SKILL.md` にあります。

## `poker-app` 概要

`poker-app/` は、6-max No-Limit Hold'em のテーブル UI と周辺体験をまとめたフロントエンド試作です。テーブル画面だけでなく、ランキング、統計、ペルソナデータ、QA レポート類も同梱しています。

開発を始める場合:

```sh
cd poker-app
npm install
npm run dev
```

主なコマンド:

```sh
npm run dev
npm run build
npm run preview
npm run check
npm run test
```

詳しくは `poker-app/README.md` を参照してください。

## ディレクトリ構成

```text
cc-company/
├── .company/
├── monetize-challenge/
├── plugins/
│   └── company/
├── poker-app/
├── README.md
└── LICENSE
```

## 補足

- `.company/` は生成例であり、スキルの動作結果も兼ねています
- `poker-app/qa_department/` には QA の検証ログやリリースメモが含まれます
- ルートと `poker-app/` では役割が異なるため、README も分けています

## ライセンス

MIT
