**Payments (CCBill)**

- **Purpose:** 収益化（購入→受講登録）。
- **UX Flows:**
  - Create Session → Hosted Checkout → Webhook → Enrollment作成
- **Data Entities:**
  - enrollments(id, user_id, course_id, status, created_at)
- **API:**
  - `POST /api/payment/create-session`（コースID→checkoutUrl, sessionId）
  - `POST /api/payment/webhook`（署名検証→enrollments更新）
- **Security:**
  - 署名検証/HMAC、リプレイ防止、冪等（transactionId + eventで一意）
- **Edge Cases:**
  - 失敗/キャンセル/返金/チャージバック、重複通知、遅延通知
- **Metrics:**
  - 購入成功率、Webhook成功率/遅延、受講反映までのp95時間

**API Sequences**

- Create Session
  - Client → API `/api/payment/create-session` (POST: courseId)
  - API → Supabase: course存在/公開確認
  - API → CCBill: セッション作成
  - CCBill → API: checkoutUrl/sessionId
  - API → Client: { checkoutUrl, sessionId }
  - Client → Redirect: Hosted Checkout

- Webhook
  - CCBill → API `/api/payment/webhook` (signed payload)
  - API: 署名検証 → 正規化 → 重複検出（transactionId+event）
  - API → Supabase: enrollments作成/更新
  - API → CCBill: 200/409（重複）または202（再試行キュー）

**Error Policy**

- 400: courseId不正 / 仕様外パラメータ。
- 401: 未認証（create-session）。
- 403: 購入権限なし（特別コースなど）。
- 409: Webhook重複（idempotent）。
- 422: 返金/チャージバック時の状態遷移矛盾。
- 5xx: 依存先エラー。Webhookは再送される想定、冪等で安全。
- セキュリティ: 署名/HMAC、許容時差（±5分）、リプレイ防止、PII最小化。

**Mermaid Sequences**

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant CC as CCBill
  participant DB as Supabase

  U->>API: POST /api/payment/create-session { courseId }
  API->>DB: validate course (published)
  API->>CC: create session
  CC-->>API: checkoutUrl, sessionId
  API-->>U: 200 { checkoutUrl, sessionId }
  U-->>CC: Redirect to checkoutUrl
```

```mermaid
sequenceDiagram
  participant CC as CCBill
  participant API
  participant DB as Supabase

  CC->>API: POST /api/payment/webhook (signed)
  API->>API: verify signature & timestamp
  API->>API: dedupe (transactionId + event)
  API->>DB: upsert enrollments
  API-->>CC: 200 or 409/202
```

**Error Mapping (User-facing)**

- 購入セッションの作成に失敗しました（再度お試しください）
- すでに処理済みの決済通知です（重複）
- 決済がキャンセルされました/失敗しました

**Security Controls**

- Webhook署名/HMACの検証、許容時差、リプレイ防止
- 冪等キー（`transactionId+event`）で重複処理回避
- コース公開状態の再確認（不正購入防止）

**Edge Cases（詳細）**

- 遅延/重複通知、部分返金/チャージバック
- セッション作成直後の在庫/公開切替の競合

**Test Scenarios**

- 正常: create-session→Hosted Checkout→webhook→enrollment作成
- 署名エラー: 400/401応答、処理しない
- 重複: 同一`transactionId+event`→409/200
- 返金: enrollment状態遷移整合を確認

**Examples**

- Create Session Request
```json
{ "courseId": "d4f20e12-3456-789a-bcde-ff1122334455" }
```

- Create Session Response
```json
{ "checkoutUrl": "https://secure.ccbill.com/checkout/...", "sessionId": "sess_abc123" }
```

**Response Examples**

- Create Session — Error (400)
```json
{ "error": "Validation failed", "code": "VALIDATION_ERROR", "details": { "courseId": "invalid_uuid" } }
```

- Create Session — Error (401)
```json
{ "error": "Unauthorized", "code": "UNAUTHORIZED" }
```

- Webhook — Success (200)
```json
{ "status": "ok" }
```

- Webhook — Duplicate (409)
```json
{ "error": "Duplicate webhook", "code": "IDEMPOTENT_REPLAY", "details": { "transactionId": "tx_123" } }
```
