# cc-company

このリポジトリは、会社運営の基盤と個別プロダクトを切り分けるための移行ワークスペースです。

いまはまだ 1 つの Git リポジトリに同居していますが、役割は次の 3 つに整理しました。

- `foundation`: 新しい事業を始めるときに複製できる会社基盤
- `ops`: 特定の会社インスタンスのライブ運営データ
- `product`: 個別プロダクトの実装と検証資産

この3分類に加えて、成果物の実体を置く `assets/` を導入しています。`assets/` は部署の生成物と参照資産を管理し、`.company/` は要約・判断・進行管理を持ちます。

詳しい判定基準は `docs/repository-boundaries.md` を参照してください。

## 現在の配置

| Path | 役割 | 目標分類 |
|---|---|---|
| `assets/` | 共有資産と事業別資産の保管庫 | `foundation` と `product` の補助構造 |
| `plugins/company/` | 仮想会社運営スキル | `foundation` |
| `.company.sample/` | 再利用用の匿名化サンプル | `foundation` |
| `.company/` | 現在のライブ運営ワークスペース | `ops` |
| `poker-app/` | 個別プロダクト | `product` |
| `monetize-challenge/` | 収益化・販売検証資産 | `foundation` 候補または `ops` |
| `assets/shared/personas/` | 汎用チーム設計資産 | `foundation` |
| `assets/businesses/poker/` | ポーカー事業専用の知識資産 | `product` 補助 |

## 会社基盤

`/company` を実行すると、秘書が窓口となってヒアリングし、必要な部署構成を提案・生成します。日常運用では、ユーザーは部署を意識せず秘書に依頼し、必要に応じて CEO が各部署へ仕事を振り分けます。

```text
あなた -> 秘書 -> CEO -> 各部署
```

- 実装の中心: `plugins/company/skills/company/SKILL.md`
- 再利用用サンプル: `.company.sample/`
- ライブ運営データ: `.company/`
- 成果物ライブラリ: `assets/`

`.company/` はテンプレではなく、現在の会社運営の実データです。新規事業向けの雛形として使うのは `.company.sample/` と `plugins/company/` です。部署が作る成果物そのものは `assets/` に置き、`.company/` には要約と意思決定の文脈だけを残します。

## アセット構造

`assets/` は成果物の実体を保管する層です。共通資産と事業別資産を分けています。

- `assets/shared/`: 事業横断で使う共通資産
- `assets/businesses/<business>/`: 特定事業専用の資産

現在の例:

- `assets/shared/personas/game_dev_team_personas.md`
- `assets/businesses/poker/research/competitive/TenFour_総合評価レポート.md`

## プロダクト

`poker-app/` は、6-max No-Limit Hold'em のテーブル UI と周辺体験をまとめた SvelteKit プロトタイプです。プロダクト単体で理解できるように、README と運用境界を `poker-app/` 内へ寄せています。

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

参照先:

- `poker-app/README.md`
- `poker-app/PROJECT_OPERATIONS.md`

## 目標構成

将来的には、次の 3 リポジトリへ分離する想定です。

1. `foundation repo`: `plugins/company/` と `.company.sample/` を中核にした基礎リポジトリ
2. `ops repo`: 現在の `.company/` を中心としたライブ運営リポジトリ
3. `product repo`: `poker-app/` のような個別プロダクトリポジトリ

## ディレクトリ構成

```text
cc-company/
├── assets/
│   ├── shared/
│   └── businesses/
├── .company/                 # live ops workspace
├── .company.sample/          # reusable sample workspace
├── docs/
│   └── repository-boundaries.md
├── monetize-challenge/
├── plugins/
│   └── company/
├── poker-app/
├── README.md
└── LICENSE
```

## ライセンス

MIT
