# QAテスターペルソナ 詳細要件定義書

## 0. 本成果物の目的
本成果物は、6-max NLHE cash game（100bb, rakeなし）の学習アプリに対して、顧客母集団100人分のAIペルソナ、およびその代表21体のQAテスターを定義するための仕様一式である。目的は次の3点。
1. ランキング機能の妥当性検証
2. 「正しいプレイが正しく報われるか」のバランス検証
3. 学習ツールとして、ブラフ・バリュー・ポジション優位が機能する対戦環境の再現

## 1. 前提条件
- 形式: 6-max NLHE cash
- 有効スタック: 100bb
- rake: なし
- プリフロップ open size:
  - UTG/HJ/CO/BTN: 2.5x
  - SB: 3.0x
- 3bet size:
  - IP: 8.5x
  - OOP: 10x
  - SB vs BTN: 11x
- 4bet: 22bb固定
- 5bet: jam
- SB strategy:
  - GTO baselineとして limp を許可
  - ただし一部 advanced persona は SB raise-only を採用
- cold call structure:
  - solver簡略型、実戦標準型、完全実戦型の3系統を母集団に混在させる
- fidelity定義:
  - A-1は「プリフロップ: レンジ再現率」「ポストフロップ: EV損失」のハイブリッド評価
  - A-2, A-3, B, Cはこの基準からの逸脱率とリークにより設計

## 2. GTOベースライン

### 2-1. ポジション別RFI（canonical baseline）
- UTG: 17.5%
- HJ: 21.5%
- CO: 28.5%
- BTN: 47.5%
- SB: raise 36% + limp mix、total continue 72-78%

#### UTG RFI（rounded）
55+, A2s+, K9s+, Q9s+, J9s+, T8s+, 98s, 87s, 76s, AJo+, KQo

#### HJ RFI（rounded）
44+, A2s+, K8s+, Q8s+, J8s+, T8s+, 97s+, 86s+, 76s, 65s, 54s, ATo+, KJo+, QJo

#### CO RFI（rounded）
22+, A2s+, K7s+, Q7s+, J7s+, T7s+, 97s+, 86s+, 75s+, 64s+, 54s, A9o+, KTo+, QTo+, JTo

#### BTN RFI（rounded）
22+, A2s+, K2s+, Q5s+, J6s+, T6s+, 96s+, 85s+, 75s+, 64s+, 54s, 43s, A2o+, K8o+, Q8o+, J8o+, T8o+, 98o

#### SB continue baseline
- raise branch: value/linear中心
- limp branch: 中小ペア、弱い suited broadway / suited king / suited connector の多く
- pure fold: offsuit trashの下側

### 2-2. 3bet / cold call / BB defend baseline
- HJ vs UTG: 基本3bet中心、実戦完全型のみ少量call
- CO vs UTG/HJ: 3bet中心、callは限定
- BTN: 最も多く call を持てるポジション
- SB vs open: 原則 3bet or fold
- BB defend total continue:
  - vs UTG: 30-36%
  - vs HJ: 36-42%
  - vs CO: 42-50%
  - vs BTN: 50-58%

### 2-3. ポストフロップ判断フレーム
各nodeで hand を次のbucketに分類する。
- V1: strong value
- V2: thin/protection value
- B1: high-equity semibluff
- B2: low-showdown / denial bluff
- X: check bucket

#### 基本原則
- dry board: small / high frequency c-bet
- dynamic board: lower frequency / bigger size
- monotone/paired: blocker と range advantage を強く見る
- turn は flop より厳しく、river はより polar

### 2-4. bet sizing framework
#### SRP
- small: 25% / 33%
- medium: 50% / 66%
- large: 100%
- overbet: 125% / 150%

#### 3bet pot
- small: 20% / 25%
- medium: 50% / 56%
- large: 100% / 120%

#### 4bet pot
- small: 13% / 20%
- medium: 33% / 38%
- large: 67% / jam

#### sizingの使い分け
- small: range bet, thin value, deny
- medium: 標準barrel, semibluff, protection
- large: polar化、脆いvalueの保護、高equity draw
- overbet: nut advantage明確、相手range capped、river polar node

### 2-5. board texture class
- B1 High-card dry
- B2 Low/Mid dry
- B3 Two-tone dynamic
- B4 Highly connected wet
- B5 Paired
- B6 Monotone

### 2-6. baseline c-bet frequency
- High-card dry: 65-90%
- Low/Mid dry: 35-60%
- Two-tone dynamic: 45-70%
- Highly connected wet: 20-45%
- Paired dry: 55-80%
- Monotone: 25-55%

### 2-7. baseline fold-rate guardrail
#### Advanced
- flop fold: 22-32%
- turn fold: 28-40%
- river fold vs bet: 38-55%

#### Intermediate
- flop fold: 20-35%
- turn fold: 28-45%
- river fold vs bet: 38-58%

#### Beginner
- station型: flop 12-22%, turn 18-30%
- nit型: flop 30-45%, turn 40-55%

## 3. 母集団設計（100人）

### 3-1. tier distribution
- Advanced: 28
- Intermediate: 44
- Beginner: 28

### 3-2. cluster distribution
#### Advanced
- A1-1 PureSolverFaithful: 5
- A1-2 RoundedSolver: 3
- A1-3 RaiseOnlyElite: 2
- A2-1 PoolPunisher: 5
- A2-2 StationHunter: 3
- A2-3 RegAdjuster: 2
- A3-1 LiveProTAG: 4
- A3-2 PressureLAG: 3
- A3-3 FeelBasedGrinder: 1

#### Intermediate
- B1 RisingScholar: 10
- B2 PreflopStrongPostWeak: 9
- B3 AggroExperimenter: 8
- B4 CautiousImprover: 9
- B5 VideoLearner: 8

#### Beginner
- C1 LoosePassiveStation: 10
- C2 RecklessAggro: 6
- C3 NewLearner: 8
- C4 UltraNitty: 4

## 4. Tier別ペルソナ定義

### 4-1. A-1（GTO 98%）
#### 共通要件
- preflop fidelity: 0.95-0.99
- postflop average EV loss: 0.00-0.15 bb/100
- 相手適応: 原則なし
- 目的: 理論上限の基準点

#### 3人格
1. PureSolverFaithful  
   最も純粋。SB limp含む高mix。
2. RoundedSolver  
   境界ハンドを丸めてデバッグ性を上げる。
3. RaiseOnlyElite  
   SB raise-onlyの高精度TAG。

### 4-2. A-2（GTO 80% + exploit 20%）
#### 共通要件
- preflop fidelity: 0.77-0.85
- postflop EV loss: 0.08-0.35
- 相手適応: 軽度〜強い
- exploitトリガー:
  - 相手 flop fold to c-bet > 45% → dry board small c-bet増加
  - 相手 turn fold > 42% → scare turn barrel増加
  - 相手 WTSD > 31% かつ river fold < 42% → bluff削減、thin value増加
  - 相手 3bet < 5% → steal / iso / squeeze増加

#### 3人格
1. PoolPunisher  
   overfold pool処罰
2. StationHunter  
   station相手にthin value最大化
3. RegAdjuster  
   強者にはGTO、弱者にはexploit

### 4-3. A-3（GTO 60% + 独自 40%）
#### 共通要件
- preflop fidelity: 0.55-0.66
- postflop EV loss: 0.25-0.85
- 相手適応: 軽度
- old-school heuristic:
  - 線形3bet
  - scary turn / river で感覚的圧力
  - thin valueより「取り切り」重視
  - solver mixより pure action を好む

#### 3人格
1. LiveProTAG
2. PressureLAG
3. FeelBasedGrinder

### 4-4. B（中級）
#### 共通要件
- preflop fidelity: 0.68-0.84
- postflop EV loss: 0.35-1.15
- 相手適応: 基本なし、一部のみ軽度
- 長所: baseline理解あり
- 弱点: turn/river /特殊texture /極端size node

#### 代表5クラス
1. RisingScholar  
   あと10万ハンドでAdvanced候補
2. PreflopStrongPostWeak  
   暗記はあるが勝ち切れない
3. AggroExperimenter  
   SB赤字が大きくなりやすい
4. CautiousImprover  
   事故は少ないが利益率不足
5. VideoLearner  
   パターンは強いが例外に弱い

### 4-5. C（初心者）
#### 共通要件
- preflop fidelity: 0.40-0.66
- postflop EV loss: 1.00-3.20
- 相手適応: なし
- 典型リーク: 受けすぎ/攻めすぎ/サイズ単調/texture無視

#### 代表4クラス
1. LoosePassiveStation
2. RecklessAggro
3. NewLearner
4. UltraNitty

## 5. 実装パラメータ一覧

### 5-1. persona parameter schema
各personaは少なくとも以下のキーを持つ。
- id
- display_name
- cluster_code / cluster_name
- tier / subtype
- summary
- study_maturity
- temperament
- adaptation_level
- sb_strategy_style
- preflop_tree_mix
- solver_fidelity_preflop
- postflop_avg_ev_loss_bb100
- target_stats
- preflop_profile
- postflop_profile
- style_notes
- primary_leaks

### 5-2. preflop implementation parameters
- rfi_multiplier_vs_baseline
- cold_call_permissiveness
- three_bet_aggression_bias
- bb_defend_bias
- sb_strategy_style
- preflop_tree_mix

### 5-3. postflop implementation parameters
- cbet_bias_dry
- cbet_bias_wet
- xr_bias
- turn_barrel_bias
- river_bluff_bias
- size_preference

### 5-4. decision flow（簡易）
1. situation classify
   - street
   - position / IP-OOP
   - pot type（SRP / 3bet / 4bet）
   - board class
2. hand bucketize
   - V1 / V2 / B1 / B2 / X
3. apply persona bias
   - fidelity
   - exploit trigger
   - heuristic bias
4. choose action
   - fold / call / raise / check / bet size
5. record telemetry
   - node id
   - chosen line
   - solver delta
   - exploit trigger hit 여부

## 6. 検証基準

### 6-1. 期待bb/100レンジ（100人母集団内の相対戦）
※ これは同じ100人母集団内リーグを多数試行したときの相対レンジ。完全な実力絶対値ではなく、序列設計用の目安。
- A-1: +4.0 〜 +7.0
- A-2: +3.5 〜 +7.5
- A-3: +2.0 〜 +5.5
- B1: +0.5 〜 +3.0
- B2/B5: -0.5 〜 +1.5
- B3/B4: -1.5 〜 +1.5
- C3: -2.5 〜 -0.5
- C2/C4: -4.0 〜 -1.0
- C1: -6.5 〜 -2.0

### 6-2. A-1 vs A-2
- 平均的な未知相手環境では A-1 と A-2 は近い
- poolが明確にoverfold / overcallへ歪んでいれば A-2 が上回ることを許容
- 強者のみ対戦や適応困難環境では A-1 が安定して上回る設計が自然

### 6-3. hierarchy expectation
大まかに次の序列が出ることを期待する。
A-1 ≳ A-2 > A-3 > B1 > B2/B5 > B3/B4 > C3 > C2/C4 > C1

### 6-4. abnormal thresholds
次のいずれかが起きたら設計または実装の再点検対象。
- 全体PFR平均 < 14%
- 全体flop fold平均 < 18%
- C1がB群に安定勝ち
- A-1がA-3に大幅負け越し
- A-2がstation相手にA-1より明確に悪いまま
- BB vs BTN continue が多くのpersonaで40%未満
- overbet nodeが全tierでほぼ死んでいる
- exploit型と非exploit型の成績差が全く出ない

### 6-5. sample size
- スモーク確認: 5k hands / persona
- 一次比較: 20k-50k hands / persona
- 序列収束確認: 100k+ hands / persona
- A-1 vs A-2 の微差検証: 200k hands 以上推奨

## 7. QA代表21体
代表抽出は次の比率で行う。
- Advanced 6
- Intermediate 9
- Beginner 6

推奨抽出:
- A1-1 x2
- A1-2 x1
- A1-3 x1
- A2-1 x1
- A3-1 x1
- B1 x2
- B2 x2
- B3 x2
- B4 x1
- B5 x2
- C1 x2
- C2 x1
- C3 x2
- C4 x1

## 8. 運用上の推奨
- 学習価値を守るため、C1密度が高すぎる環境は避ける
- A-1を常に1人以上混ぜ、理論上限のベンチマークを維持する
- exploit型(A-2)を最低1人混ぜ、pool歪み検知器として使う
- B群を最も厚くし、実ユーザーに近い検証を行う
