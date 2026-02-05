# 支払い・プラン設計メモ

## 1. 目的

- CCBill を利用した単発課金で各種プランを販売する。
- プランは複数のコースおよびコンサル特典を束ねられる。
- 購入完了後に権限付与と通知を自動化する。

## 2. プラン体系

| プラン例 | 内容 |
| --- | --- |
| 全コース見放題プラス | 全コース＋追加特典（コミュニティ等） |
| 上級コース | 個別コンサル付きのハイタッチ商品 |
| 中級コース | 全コンテンツ見放題 |
| お試しコース | 特定のコースのみ閲覧可 |

- 返金/キャンセル/途中解約は不可。
- 領収書は購入完了メールで代替。
- 価格は日本円（税込）のみ。
- 分割払いを選択式で提供（CCBill の FlexForms 設定を利用）。

## 3. データモデル案

```mermaid
erDiagram
  plans ||--o{ plan_courses : contains
  plans ||--o{ plan_consultations : includes
  plans ||--o{ plan_installments : offers
  plans ||--o{ orders : purchased
  orders ||--o{ order_items : details
  orders ||--o{ payment_events : logs
  orders ||--o{ consultation_entitlements : grants

  plans {
    uuid id PK
    text name
    text description
    integer price_jpy
    text status // draft/published/archived
    integer default_installments
    timestamptz created_at
    timestamptz updated_at
  }

  plan_courses {
    uuid plan_id FK->plans.id
    uuid course_id FK->courses.id
  }

  consultations {
    uuid id PK
    text name
    text description
    jsonb fulfillment_rule // 担当者・対応方法など
    timestamptz created_at
    timestamptz updated_at
  }

  plan_consultations {
    uuid plan_id FK->plans.id
    uuid consultation_id FK->consultations.id
  }

  plan_installments {
    uuid id PK
    uuid plan_id FK->plans.id
    integer installments // 1=一括、3,6 など
    integer surcharge_jpy // 分割手数料があれば
    text ccbill_form_name // FlexForm 名
    text notes
  }

  orders {
    uuid id PK
    uuid plan_id FK->plans.id
    uuid user_id FK->users.id
    text status // pending/paid/failed
    integer amount_jpy
    integer installments
    text external_session_id // CCBill session/transaction id
    text provider_status
    timestamptz created_at
    timestamptz updated_at
  }

  order_items {
    uuid id PK
    uuid order_id FK->orders.id
    text item_type // course or consultation
    uuid item_id
    jsonb metadata
  }

  payment_events {
    uuid id PK
    uuid order_id FK->orders.id
    text provider_event_id
    text event_type
    jsonb payload
    timestamptz created_at
  }

  consultation_entitlements {
    uuid id PK
    uuid order_id FK->orders.id
    uuid consultation_id FK->consultations.id
    text status // pending/assigned/completed
    uuid? assigned_to // 担当者
    jsonb notes
    timestamptz created_at
    timestamptz updated_at
  }
```

### 権限付与

- Webhook 成功時に `plan_courses` のコース ID を `enrollments` に upsert。
- `plan_consultations` があれば `consultation_entitlements` を作成して担当者割り当てを待つ。

## 4. API 設計概要

| メソッド | エンドポイント | 用途 |
| --- | --- | --- |
| `POST` | `/api/payment/create-session` | プラン＋分割オプションで CCBill FlexForm を取得、注文下書きを作成 |
| `POST` | `/api/payment/webhook` | CCBill からの通知を検証し、注文ステータス更新＆権限付与 |
| `GET` | `/api/plans` | 管理画面用プラン一覧 |
| `POST` | `/api/plans` | プラン作成（コース/コンサル含む） |
| `PUT` | `/api/plans/:id` | プラン更新 |
| `POST` | `/api/plans/:id/publish` | 公開状態切替 |
| `GET` | `/api/orders` | 管理画面の注文一覧（フィルタ付） |
| `POST` | `/api/orders/:id/resend-email` | 購入完了メール再送（必要に応じて） |

- `create-session` のレスポンス例:

```json
{
  "checkoutUrl": "https://secure.ccbill.com/wap-frontflex/flexforms/.../planA",
  "orderId": "ord_123",
  "sessionId": "sess_abc",
  "expiresAt": "2024-01-01T00:10:00Z"
}
```

- Webhook 処理フロー:
  1. 署名/タイムスタンプ検証。リプレイ防止用に `provider_event_id` をチェック。
  2. 該当注文を `orders` から取得。未決済 or pending のみ処理。
  3. `orders.status` を `paid` に更新し、金額や installments を確定。
  4. `plan_courses` のコースを `enrollments` に upsert。
  5. `plan_consultations` から `consultation_entitlements` を作成。
  6. メール送信キューに追加（ユーザー、管理者）。

## 5. 管理 UI 要件

- プラン作成フォーム: 基本情報、価格、分割オプション、含めるコース/コンサルを設定。
- プラン一覧: 公開状態、価格、分割オプション、紐づくコース数、更新日。
- 注文一覧: ユーザー、プラン名、金額、支払い状況、受講権限付与状況。
- アップセル: 既存ユーザーが上位プランへアップグレードする際の差額注文を作成できる UI を後で追加。

## 6. 通知フロー（暫定）

- Webhook 成功 → `order_paid` イベントを発火。
- 通知対象とテンプレート（仮称）:
  - 購入ユーザー向け `email_order_receipt`（領収書相当）。
  - 管理者向け `email_admin_order_alert`。
- 具体的な本文/差し込みデータは後日詳細を詰める。

## 7. TODO メモ

1. **分割払いオプションの詳細設計**
   - 利用可能な回数（例: 1, 3, 6, 12）と CCBill FlexForm の対応関係。
   - 分割手数料やサーチャージがある場合の金額処理。

2. **アップセル差額計算ロジック**
   - 既存の購入価格・利用期間をどう評価するか。
   - 上位プラン購入時の金額計算と注文生成手順。

3. **通知テンプレート仕様**
   - ユーザー宛て/管理者宛てメール本文の詳細。
   - 送信タイミング、再送フロー、翻訳対応の要否。

4. **コンサル特典の運用設計**
   - `consultation_entitlements` の担当割り当て UI。
   - ステータス更新（例: pending → assigned → completed）のオペレーション。

5. **CCBill 連携設定の洗い出し**
   - FlexForms のフォーム名/ID の命名規則。
  - テスト/本番環境切り替えとクレデンシャル管理。

6. **監査ログ/レポート要件**
   - 決済イベントや注文変更の監査記録が必要か。
   - 売上レポートのエクスポート要否。

7. **セキュリティ確認**
   - Webhook 署名の検証手順とキー管理。
   - 分割選択 UI への不正リクエスト対策（サーバー側バリデーション）。

8. **法務/会計対応**
   - 領収書メールで必要な項目（社名、所在地、消費税内訳など）。
   - 個人情報保護・利用規約の反映。

9. **UI/UX**
   - プラン選択画面での分割選択 UI、特典表示。
   - 決済完了後のダッシュボード導線。

上記 TODO を消化しながら、順次 API 実装とテスト計画を進める。

