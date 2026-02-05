**Admin Console**

- **Purpose:** コンテンツ/ユーザー/運用の一元管理。
- **UX Flows:**
  - コース作成/編集/公開切替、ユーザー参照、アップロード
- **API:**
  - コース/レッスンCRUD、公開フラグ更新、アップロードAPI呼び出し
- **Security:**
  - role=admin のみアクセス可（middleware + RLS）
- **Edge Cases:**
  - 公開切替の在庫/リンク整合、削除のカスケード
- **Metrics:**
  - 管理操作の成功率、所要時間、変更監査件数

**API Sequences**

- Publish Course
  - Admin → API `/api/courses/{id}` (PUT: status='published')
  - API: 権限確認（admin）
  - API → Supabase: update courses.status
  - API → Client: updated course

- Create Lesson
  - Admin → API `/api/lessons` (POST: chapter_id, title, order_index, video_ref ...)
  - API → Supabase: insert
  - API → Client: lesson

**Error Policy**

- 401/403: 未認証/非管理者。
- 400/422: 不正パラメータ/ビジネス制約違反（順序重複など）。
- 409: 公開中の整合性競合（同時編集）。

**Detailed Flows**

- Publish/Unpublish Course
  - Admin → API: `PUT /api/courses/{id}` { status }
  - API: admin権限チェック → Supabase更新 → 返却
  - 下位のレッスン/章は非公開でも可（段階公開）。

- Create/Update Lesson
  - Admin → API: `POST /api/lessons` / `PUT /api/lessons/{id}`
  - API: バリデーション（title最小長, order_index >= 0）→ Supabase CRUD

- Upload Asset (Thumbnail/Video)
  - Admin → API: `POST /api/upload` (multipart/form-data)
  - API: admin確認 → Bunny StorageへPUT → URL/参照返却

**Mermaid Sequences**

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant DB as Supabase

  Admin->>API: PUT /api/courses/{id} { status: 'published' }
  API->>DB: update courses.status
  DB-->>API: row
  API-->>Admin: 200 updated course
```

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant DB as Supabase

  Admin->>API: POST /api/lessons { chapter_id, title, order_index }
  API->>DB: insert lessons
  DB-->>API: lesson
  API-->>Admin: 201 lesson
```

**Error Mapping (User-facing)**

- 保存に失敗しました。入力内容をご確認ください（400/422）
- 権限がありません（403）
- 他の変更と競合しました。再読み込みしてやり直してください（409）
- サーバエラーが発生しました（5xx）

**Security Controls**

- すべての管理APIはmiddlewareでrole=adminを強制
- 監査ログ（誰が何をいつ）をDBか外部に記録（将来）
- アップロードは拡張子/サイズ/コンテントタイプのチェック

**Edge Cases（詳細）**

- 公開中に階層変更した場合の一時的不整合
- レッスン順序の穴埋め/重複の自動修正
- アップロード途中エラー/再開可否

**Test Scenarios**

- 正常: 公開切替、レッスン作成/編集/削除、サムネアップロード
- 権限: 一般ユーザーの管理API呼び出し→403
- 競合: 同一レッスンの同時編集→409
- 検証: タイトル空/順序負値→400/422

**Examples**

Request
```json
{ "status": "published" }
```

Response
```json
{ "id": "...", "status": "published", "updated_at": "2024-01-01T00:00:00Z" }
```

**Response Examples**

- Publish Course — Success (200)
```json
{
  "id": "6e1c2d3a-4b5c-6d7e-8f90-a1b2c3d4e5f6",
  "title": "TypeScript入門",
  "status": "published",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

- Publish Course — Error (403)
```json
{ "error": "Forbidden", "code": "FORBIDDEN", "details": { "reason": "admin_only" } }
```

- Create Lesson — Success (201)
```json
{
  "id": "11111111-1111-1111-1111-111111111111",
  "chapter_id": "9d8c7b6a-5e4f-3a2b-1c0d-e9f8a7b6c5d4",
  "title": "環境構築",
  "order_index": 1,
  "created_at": "2024-01-01T00:00:00Z"
}
```

- Create Lesson — Error (422)
```json
{ "error": "Validation failed", "code": "VALIDATION_ERROR", "details": { "title": "required" } }
```
