**Contracts Overview**

- **Scope:** 本ドキュメントは外部/内部インターフェースの契約（JSON Schema中心）を集約します。対象はNext.js API Routes、Webhook、ストリーミング署名URLの契約です。
- **Versioning:** セマンティックバージョニングに準拠（BREAKING=MAJOR）。各スキーマに`$id`と`version`フィールドを付与します。
- **Compatibility:** 追加フィールドは非破壊。削除/変更は非推奨期間を設け、`x-deprecated`で告知後に除去します。

**Conventions**

- **Encoding:** `application/json; charset=utf-8`。Webhookは`application/x-www-form-urlencoded`の可能性あり（プロバイダ仕様に従う）。
- **Time:** ISO8601（UTC, `YYYY-MM-DDTHH:mm:ss.sssZ`）。
- **IDs:** `uuid`（DB参照は文字列UUID）。
- **Headers:** 冪等は`Idempotency-Key`、署名は`X-Signature`（具体名称はプロバイダに合わせて変更）。
- **Errors:** 共通エンベロープ（後述）で返却。

**Common Error Envelope**

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/common.error.v1.json",
  "title": "CommonError",
  "type": "object",
  "properties": {
    "error": { "type": "string" },
    "code": { "type": "string" },
    "details": { "type": "object", "additionalProperties": true }
  },
  "required": ["error"],
  "additionalProperties": false
}
```

**Headers**

- **Idempotency-Key:** 最大128文字の英数字/ダッシュ。重複キーは重複実行を防ぎ同一応答を返却。
- **X-Signature:** Webhook署名。HMAC-SHA256(Secret, RawBody)。フォーマット例: `t=timestamp,v1=hex_hmac`。

**1. Lessons Progress — POST /api/lessons/{lessonId}/progress**

- **Request**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/progress.update.request.v1.json",
  "title": "ProgressUpdateRequest",
  "type": "object",
  "properties": {
    "status": { "type": "string", "enum": ["not_started", "in_progress", "completed"] },
    "last_position": { "type": "number", "minimum": 0 }
  },
  "required": ["status"],
  "additionalProperties": false,
  "version": 1
}
```

- **Response**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/progress.update.response.v1.json",
  "title": "ProgressUpdateResponse",
  "type": "object",
  "properties": {
    "progress": {
      "type": "object",
      "properties": {
        "user_id": { "type": "string", "format": "uuid" },
        "lesson_id": { "type": "string", "format": "uuid" },
        "status": { "type": "string", "enum": ["not_started", "in_progress", "completed"] },
        "last_position": { "type": ["number", "null"], "minimum": 0 },
        "completed_at": { "type": ["string", "null"], "format": "date-time" },
        "updated_at": { "type": "string", "format": "date-time" }
      },
      "required": ["user_id", "lesson_id", "status", "updated_at"],
      "additionalProperties": true
    }
  },
  "required": ["progress"],
  "additionalProperties": false,
  "version": 1
}
```

**2. Objectives Complete — POST /api/objectives/{objectiveId}/complete**

- **Request**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/objective.complete.request.v1.json",
  "title": "ObjectiveCompleteRequest",
  "type": "object",
  "properties": { "completed": { "type": "boolean" } },
  "required": ["completed"],
  "additionalProperties": false,
  "version": 1
}
```

- **Response**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/objective.complete.response.v1.json",
  "title": "ObjectiveCompleteResponse",
  "type": "object",
  "properties": {
    "progress": {
      "type": "object",
      "properties": {
        "user_id": { "type": "string", "format": "uuid" },
        "objective_id": { "type": "string", "format": "uuid" },
        "completed": { "type": "boolean" },
        "completed_at": { "type": ["string", "null"], "format": "date-time" }
      },
      "required": ["user_id", "objective_id", "completed"],
      "additionalProperties": true
    }
  },
  "required": ["progress"],
  "additionalProperties": false,
  "version": 1
}
```

**3. Payment Create Session — POST /api/payment/create-session**

- **Request**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/payment.create-session.request.v1.json",
  "title": "PaymentCreateSessionRequest",
  "type": "object",
  "properties": {
    "courseId": { "type": "string", "format": "uuid" }
  },
  "required": ["courseId"],
  "additionalProperties": false,
  "version": 1
}
```

- **Response**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/payment.create-session.response.v1.json",
  "title": "PaymentCreateSessionResponse",
  "type": "object",
  "properties": {
    "checkoutUrl": { "type": "string", "format": "uri" },
    "sessionId": { "type": "string", "minLength": 1 }
  },
  "required": ["checkoutUrl", "sessionId"],
  "additionalProperties": false,
  "version": 1
}
```

**4. Payment Webhook — POST /api/payment/webhook**

- 本番ペイロードはプロバイダ（CCBill）の仕様に準拠。内部処理では正規化エンベロープへマッピングして扱います。

- **Normalized Envelope (Internal)**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/payment.webhook.normalized.v1.json",
  "title": "PaymentWebhookEvent",
  "type": "object",
  "properties": {
    "event": { "type": "string", "enum": ["payment_succeeded", "payment_failed", "refund", "chargeback"] },
    "transactionId": { "type": "string", "minLength": 1 },
    "status": { "type": "string", "minLength": 1 },
    "amount": { "type": "number", "minimum": 0 },
    "currency": { "type": "string", "minLength": 3, "maxLength": 3 },
    "userRef": { "type": "string", "minLength": 1 },
    "courseId": { "type": ["string", "null"], "format": "uuid" },
    "occurredAt": { "type": "string", "format": "date-time" },
    "signature": { "type": ["string", "null"], "minLength": 1 }
  },
  "required": ["event", "transactionId", "status", "amount", "currency", "userRef", "occurredAt"],
  "additionalProperties": true,
  "version": 1
}
```

- **Security Notes**
  - `X-Signature`ヘッダでHMAC検証（共有シークレット）。
  - `t`（エポック秒）とボディから署名文字列を構築。許容時差（例: ±5分）。
  - リプレイ防止: `Idempotency-Key`または`transactionId`+`event`で一意制約。

**5. Courses — GET /api/courses**

- **Response**
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/courses.list.response.v1.json",
  "title": "CoursesListResponse",
  "type": "object",
  "properties": {
    "courses": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": { "type": "string", "format": "uuid" },
          "title": { "type": "string" },
          "description": { "type": ["string", "null"] },
          "thumbnail_url": { "type": ["string", "null"], "format": "uri" },
          "price": { "type": "integer", "minimum": 0 },
          "status": { "type": "string", "enum": ["draft", "published", "archived"] },
          "created_at": { "type": "string", "format": "date-time" },
          "chapters": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "id": { "type": "string", "format": "uuid" },
                "title": { "type": "string" },
                "order_index": { "type": "integer", "minimum": 0 },
                "lessons": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "id": { "type": "string", "format": "uuid" },
                      "title": { "type": "string" },
                      "order_index": { "type": "integer", "minimum": 0 }
                    },
                    "required": ["id", "title", "order_index"],
                    "additionalProperties": true
                  }
                }
              },
              "required": ["id", "title", "order_index"],
              "additionalProperties": true
            }
          }
        },
        "required": ["id", "title", "status", "created_at"],
        "additionalProperties": true
      }
    }
  },
  "required": ["courses"],
  "additionalProperties": false,
  "version": 1
}
```

**6. Notifications — GET /api/notifications, POST /api/notifications/{id}/read**

- GET List — Response
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/notifications.list.response.v1.json",
  "title": "NotificationsListResponse",
  "type": "object",
  "properties": {
    "notifications": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": { "type": "string", "format": "uuid" },
          "user_id": { "type": "string", "format": "uuid" },
          "type": { "type": "string" },
          "title": { "type": "string" },
          "message": { "type": ["string", "null"] },
          "link": { "type": ["string", "null"], "format": "uri" },
          "read": { "type": "boolean" },
          "created_at": { "type": "string", "format": "date-time" }
        },
        "required": ["id", "user_id", "type", "title", "read", "created_at"],
        "additionalProperties": true
      }
    }
  },
  "required": ["notifications"],
  "additionalProperties": false,
  "version": 1
}
```

- Mark Read — Request
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/notifications.mark-read.request.v1.json",
  "title": "NotificationMarkReadRequest",
  "type": "object",
  "properties": {},
  "additionalProperties": false,
  "version": 1
}
```

- Mark Read — Response: 204 No Content（本文なし）

**7. Uploads — POST /api/upload (multipart/form-data)**

- Request (Informative)
```json
{
  "contentType": "multipart/form-data",
  "fields": {
    "file": "binary"
  }
}
```

- Response
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/upload.response.v1.json",
  "title": "UploadResponse",
  "type": "object",
  "properties": {
    "url": { "type": "string", "format": "uri" }
  },
  "required": ["url"],
  "additionalProperties": false,
  "version": 1
}
```

**8. Admin — PUT /api/courses/{id}, POST /api/lessons**

- Update Course Status — Request
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/courses.update-status.request.v1.json",
  "title": "CourseUpdateStatusRequest",
  "type": "object",
  "properties": {
    "status": { "type": "string", "enum": ["draft", "published", "archived"] }
  },
  "required": ["status"],
  "additionalProperties": false,
  "version": 1
}
```

- Update Course Status — Response
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/courses.update-status.response.v1.json",
  "title": "CourseUpdateStatusResponse",
  "type": "object",
  "properties": {
    "id": { "type": "string", "format": "uuid" },
    "status": { "type": "string", "enum": ["draft", "published", "archived"] },
    "updated_at": { "type": "string", "format": "date-time" }
  },
  "required": ["id", "status", "updated_at"],
  "additionalProperties": true,
  "version": 1
}
```

- Create Lesson — Request
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/lessons.create.request.v1.json",
  "title": "LessonCreateRequest",
  "type": "object",
  "properties": {
    "chapter_id": { "type": "string", "format": "uuid" },
    "title": { "type": "string", "minLength": 1 },
    "order_index": { "type": "integer", "minimum": 0 },
    "video_ref": { "type": ["string", "null"] }
  },
  "required": ["chapter_id", "title", "order_index"],
  "additionalProperties": false,
  "version": 1
}
```

- Create Lesson — Response
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/lessons.create.response.v1.json",
  "title": "LessonCreateResponse",
  "type": "object",
  "properties": {
    "id": { "type": "string", "format": "uuid" },
    "chapter_id": { "type": "string", "format": "uuid" },
    "title": { "type": "string" },
    "order_index": { "type": "integer", "minimum": 0 },
    "created_at": { "type": "string", "format": "date-time" }
  },
  "required": ["id", "chapter_id", "title", "order_index", "created_at"],
  "additionalProperties": true,
  "version": 1
}
```

**Examples**

- Progress Update Request
```json
{ "status": "in_progress", "last_position": 123.45 }
```

- Payment Create Session Response
```json
{ "checkoutUrl": "https://secure.ccbill.com/checkout/...", "sessionId": "sess_abc123" }
```

- Courses List Response（要約）
```json
{
  "courses": [
    {
      "id": "6e1c2d3a-4b5c-6d7e-8f90-a1b2c3d4e5f6",
      "title": "TypeScript入門",
      "status": "published",
      "created_at": "2024-01-01T00:00:00.000Z",
      "chapters": [
        {
          "id": "9d8c7b6a-5e4f-3a2b-1c0d-e9f8a7b6c5d4",
          "title": "基礎",
          "order_index": 1,
          "lessons": [
            { "id": "11111111-1111-1111-1111-111111111111", "title": "環境構築", "order_index": 1 },
            { "id": "22222222-2222-2222-2222-222222222222", "title": "型の基本", "order_index": 2 }
          ]
        }
      ]
    }
  ]
}
```

**Change Control**

- **Propose:** PRでスキーマ差分（JSON Patchまたはdiff）を提示し、レビュア（APIオーナー）承認。
- **Document:** `docs/contracts.md`更新、バージョン/非推奨期間/移行手順を追記。
- **Deprecate:** `x-deprecated: true`と期日、メトリクスで利用状況を監視。

**Security & Privacy Notes**

- **PII:** 最小化。ログ/トレースにはPIIを含めない（マスキング/サニタイズ）。
- **Secrets:** Webhook署名鍵/環境変数はSecret管理（Vercel/AWS SSM/KMS）。
- **RLS:** APIレイヤの検証とDBレイヤ（RLS）で二重防御。
