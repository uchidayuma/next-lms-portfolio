**API Guidelines — Status, Errors, Retries**

**Response Envelope**

- Success: 200/201/204 with JSON body as各APIで定義（リスト/オブジェクト/空）。
- Error: 共通エンベロープ `{ error: string, code?: string, details?: object }`。

**Status Codes**

- 200 OK: 正常取得/更新。
- 201 Created: 作成成功。
- 202 Accepted: 非同期処理受領（例: Webhook再処理キュー投入など）。
- 204 No Content: 本文なし成功（例: 既読更新）。
- 400 Bad Request: バリデーションエラー/不正フォーマット。
- 401 Unauthorized: 未認証。
- 403 Forbidden: 権限不足/RLS違反。
- 404 Not Found: リソース不存在/非公開。
- 409 Conflict: 冪等重複/状態競合。
- 422 Unprocessable Entity: ビジネス制約に違反。
- 429 Too Many Requests: レート制限超過。
- 5xx: サーバ/依存先エラー。

**Idempotency & Retries**

- 推奨ヘッダ: `Idempotency-Key`（最大128文字）。同一キーは重複実行を抑止。
- クライアント再試行: ネットワーク/5xxは指数バックオフ（初回500ms, ×2, 最大5回）。
- Webhook: `transactionId + event`で重複判定。重複は409/200同等の無害応答。

**Validation**

- 受信ボディはスキーマ検証（Zod/JSON Schema同等）を想定。`400`でエラー配列を`details`へ。

**Observability**

- すべてのAPIで`X-Request-Id`を付与/ログ出力（Vercel/Sentryと相関）。
- PIIはログに含めない。エラー本文に内部実装/秘密情報を出力しない。

**Error Codes Dictionary**

- VALIDATION_ERROR: 400/422. 入力/スキーマ/ビジネス制約違反。`details`にフィールド毎の理由。
- UNAUTHORIZED: 401. セッションなし/期限切れ。
- FORBIDDEN: 403. 権限不足（admin専用/他人データ）。
- NOT_FOUND: 404. リソース不存在/非公開。
- CONFLICT: 409. 冪等重複/同時更新競合/状態矛盾。
- RATE_LIMIT: 429. レート制限超過/スパム検知。
- DB_ERROR: 500. DB関連の内部エラー/タイムアウト。
- DEPENDENCY_ERROR: 502/503/504. 外部依存の失敗（CCBill/Bunny/Supabase）。
- INTERNAL: 500. 予期しない内部エラー。

Notes

- `details`はオブジェクトで、`fieldName: reason | { code, message } | string[]`など柔軟に。PIIは含めない。
- クライアントは`code`で分岐し、HTTPステータスはUXのフォールバックに利用。
