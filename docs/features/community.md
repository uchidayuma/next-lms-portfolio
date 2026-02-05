**Community**

- **Purpose:** 学習者間の交流とサポート。
- **UX Flows:**
  - Topic作成 → Post/Reply → ピン/ロック（管理者）
- **Data Entities:**
  - community_topics(id, title, description, course_id, created_by, pinned, locked)
  - community_posts(id, topic_id, user_id, content, parent_id, created_at)
- **API:**
  - 取得/作成/返信のAPI（詳細は実装方針に依存）
- **Security:**
  - RLS: 自分の投稿のみ編集/削除可、管理者はモデレーション可
- **Edge Cases:**
  - ツリー深度、編集履歴、通報/凍結ポリシー
- **Metrics:**
  - 投稿数/返信率、解決までの時間、モデレーション件数

**API Sequences**

- Create Topic
  - Client → API `/api/community/topics` (POST: title, description, course_id?)
  - API → Supabase: insert topic
  - API → Client: topic

- Reply Post
  - Client → API `/api/community/posts` (POST: topic_id, content, parent_id?)
  - API → Supabase: insert post
  - API → Client: post

**Error Policy**

- 401: 未認証。
- 403: 編集/削除は本人のみ。管理者はモデレーション可。
- 400: 入力不備（空投稿/長すぎる本文）。
- 404: トピック不存在/ロック中。
- 409: 同一内容短時間連投（レート制限/重複防止）。

**Detailed Flows**

- Create Topic
  - Client → API: `POST /api/community/topics` { title, description?, course_id? }
  - API: バリデーション（title必須, 長さ制限）→ Supabase insert → topic返却

- Reply / Threading
  - Client → API: `POST /api/community/posts` { topic_id, content, parent_id? }
  - API: バリデーション（content必須, 長さ制限）→ Supabase insert
  - UI: 親子関係でツリー表示（浅めのネストを推奨）

- Moderation (pin/lock)
  - Admin → API: `PUT /api/community/topics/{id}` { pinned, locked }
  - API: admin権限チェック → 更新

**Mermaid Sequences**

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant DB as Supabase

  U->>API: POST /api/community/topics { title }
  API->>DB: insert community_topics
  DB-->>API: topic
  API-->>U: 201 topic
```

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant DB as Supabase

  U->>API: POST /api/community/posts { topic_id, content, parent_id? }
  API->>DB: insert community_posts
  DB-->>API: post
  API-->>U: 201 post
```

**Error Mapping (User-facing)**

- 投稿内容を入力してください（400）
- 権限がありません（403）
- トピックが見つかりません/ロックされています（404/409）
- しばらく時間を空けて再投稿してください（429/409）

**Security Controls**

- RLS: 自分の投稿のみ編集/削除可、管理者はモデレーション可
- レート制限: 同一ユーザー/同一内容の短時間連投の抑制
- 監査: 変更履歴/モデレーション操作の記録（将来）

**Edge Cases（詳細）**

- 深いスレッドの可読性低下 → ネスト制限/折り畳み
- 編集後の差分表示/履歴保持
- 通報フロー/凍結ポリシー（将来）

**Test Scenarios**

- 正常: トピック作成→返信→表示
- 権限: 他人の投稿編集/削除→403
- 競合: ロック中の投稿→409
- レート: 短時間同一投稿→429/409

**Response Examples**

- Create Topic — Success (201)
```json
{
  "id": "3b2c1d4e-5f6a-7b8c-9d0e-f1a2b3c4d5e6",
  "title": "学習計画の立て方",
  "description": "毎日のルーティン共有",
  "course_id": null,
  "created_by": "user-uuid",
  "pinned": false,
  "locked": false,
  "created_at": "2024-01-01T00:00:00Z"
}
```

- Create Topic — Error (400)
```json
{ "error": "Validation failed", "code": "VALIDATION_ERROR", "details": { "title": "required" } }
```

- Reply Post — Success (201)
```json
{
  "id": "77d1f6e1-2aa3-4b44-8ce3-7acb0c1b2d3e",
  "topic_id": "3b2c1d4e-5f6a-7b8c-9d0e-f1a2b3c4d5e6",
  "user_id": "user-uuid",
  "content": "とても参考になります！",
  "parent_id": null,
  "created_at": "2024-01-01T00:00:00Z"
}
```

- Reply Post — Error (403)
```json
{ "error": "Forbidden", "code": "FORBIDDEN", "details": { "action": "edit_or_delete_other_user" } }
```
