**Notifications**

- **Purpose:** 重要イベントの通知と再訪促進。
- **Data Entities:**
  - notifications(id, user_id, type, title, message, link, read, created_at)
- **API:**
  - 作成/既読更新、ユーザー別一覧取得
- **UX Flows:**
  - 新着バッジ/一覧、クリックで該当画面へ遷移
- **Security:**
  - RLS: 自分宛のみ閲覧可
- **Edge Cases:**
  - 多量通知の圧縮、既読一括、TTL/アーカイブ
- **Metrics:**
  - 既読率、クリック率、遷移後コンバージョン

**API Sequences**

- List Notifications
  - Client → API `/api/notifications`
  - API → Supabase: select user_id=me
  - API → Client: { notifications }

- Mark Read
  - Client → API `/api/notifications/{id}/read` (POST or PATCH)
  - API → Supabase: update read=true
  - API → Client: 204

**Error Policy**

- 401: 未認証。
- 403: 他人の通知は参照不可。
- 404: 通知不存在（既に削除/TTL切れ）。

**Detailed Flows**

- Create Notification (server-side event)
  - Event発生（返信、メンション、コース更新）→ insert notifications
  - UIでバッジ/一覧に反映

- List / Mark Read
  - Client → API: `GET /api/notifications`
  - Client → API: `POST /api/notifications/{id}/read`

**Mermaid Sequences**

```mermaid
sequenceDiagram
  participant S as Server
  participant DB as Supabase
  participant U as User

  S->>DB: insert notifications { user_id, type, link }
  U->>DB: GET notifications (via API)
  DB-->>U: { notifications }
```

**Error Mapping (User-facing)**

- 通知の取得に失敗しました（再読み込みしてください）
- 通知は既に既読/削除されています

**Security Controls**

- RLS: user_id=auth.uid() のみSELECT/UPDATE
- 既読APIは対象通知の所有権検証

**Edge Cases**

- 多量通知の古いもののアーカイブ/TTL
- 大量既読のバッチ更新

**Test Scenarios**

- 正常: 通知作成→一覧→既読
- 権限: 他人の通知操作→403
- 404: 既にTTL削除済み→404

**Response Examples**

- List Notifications — Success (200)
```json
{
  "notifications": [
    {
      "id": "ab12cd34-ef56-7890-ab12-cd34ef567890",
      "user_id": "user-uuid",
      "type": "reply",
      "title": "あなたの投稿に返信がありました",
      "message": "詳しく見るをクリック",
      "link": "/community/xyz",
      "read": false,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

- Mark Read — Success (204)
```
No Content
```

- Mark Read — Error (404)
```json
{ "error": "Not found", "code": "NOT_FOUND" }
```
