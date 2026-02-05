**Courses & Lessons**

- **Purpose:** コースの発見性と学習コンテンツの編成/配信。
- **UX Flows:**
  - Catalog: 公開コース一覧 → 詳細 → 章/レッスンを閲覧
  - Admin: コース/章/レッスンの作成・編集・公開
- **Data Entities:**
  - courses(id/title/description/thumbnail_url/price/status)
  - chapters(id/course_id/title/order_index)
  - lessons(id/chapter_id/title/order_index/video_ref/...)
- **API:**
  - `GET /api/courses`（公開コース一覧、章/レッスン要約含む）
- **State/Components:**
  - `CourseList`/`CourseCard`、詳細ページ、管理UI
- **Security:**
  - RLS: 公開（status='published'）のみ匿名閲覧可、管理操作はadmin
- **Edge Cases:**
  - 非公開/アーカイブの扱い、順序入れ替え、削除のカスケード
- **Metrics:**
  - 閲覧→購入コンバージョン、コース閲覧レイテンシ

**API Sequences**

- List Courses (published)
  - Client → API `/api/courses`
  - API → Supabase: select courses (status='published') with chapters/lessons
  - Supabase → API: rows
  - API → Client: { courses: [...] }

**Error Policy**

- 200: 正常応答。空配列許容。
- 400: クエリパラメータ不正（将来フィルタ追加時）。
- 500: DBエラー/タイムアウト。リトライ可。
- セキュリティ: 非公開コースは返さない（RLS + where）。

**Detailed Flows**

- List Published Courses
  - Client → API: `GET /api/courses`
  - API → Supabase: courses (status='published') + chapters/lessons (subset)
  - API → Client: { courses: [...] }

- Course Detail
  - Client → API: `GET /api/courses/{id}`（必要なら）
  - API: status='published'確認 → 返却

**Mermaid Sequences**

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant DB as Supabase

  U->>API: GET /api/courses
  API->>DB: select courses where status='published' (with chapters/lessons)
  DB-->>API: rows
  API-->>U: { courses: [...] }
```

**Error Mapping (User-facing)**

- 取得に失敗しました（再読み込みしてください）
- コースが見つかりません/非公開です

**Security Controls**

- 公開状態のみ返却（RLS + 明示条件）
- 将来の検索/フィルタもサニタイズ/バリデーション

**Edge Cases**

- 章/レッスンなしのコース表示（空状態のUX）
- 大量データのページング/遅延読み込み

**Test Scenarios**

- 正常: コース一覧に公開コースのみ表示
- 非公開: draft/archivedは除外
- パフォーマンス: p95レスポンスとN+1回避

**Response Examples**

- List Courses — Success (200)
```json
{
  "courses": [
    {
      "id": "6e1c2d3a-4b5c-6d7e-8f90-a1b2c3d4e5f6",
      "title": "TypeScript入門",
      "description": "基礎から学ぶ",
      "thumbnail_url": null,
      "price": 9800,
      "status": "published",
      "created_at": "2024-01-01T00:00:00Z",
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

- List Courses — Error (500)
```json
{ "error": "Internal server error", "code": "DB_ERROR" }
```
