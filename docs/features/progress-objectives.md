**Progress & Objectives**

- **Purpose:** 学習の継続性と達成感の可視化。
- **UX Flows:**
  - 進捗: 動画視聴中に自動で`last_position`保存/完了時に`completed`
  - 目標: チェックボックスで達成切替→達成率表示
- **Data Entities:**
  - learning_progress(user_id, lesson_id, status, last_position, completed_at)
  - objectives(id, course_id, title, description)
  - objective_progress(user_id, objective_id, completed, completed_at)
- **API:**
  - `POST /api/lessons/{id}/progress`
  - `POST /api/objectives/{id}/complete`
- **State/Components:**
  - `ProgressTracker`、`ObjectiveList`/`ObjectiveCheckbox`
- **Security:**
  - RLS: 自己データのみ参照/作成/更新可
- **Edge Cases:**
  - 同時更新の競合、重複リクエストの冪等化、位置の丸め/範囲チェック
- **Metrics:**
  - 進捗更新の成功率、目標達成率、継続率（翌日/翌週復帰）

**API Sequences**

- Update Progress
  - Client → API `/api/lessons/{id}/progress` (POST: status, last_position)
  - API → Supabase: upsert learning_progress (user_id, lesson_id)
  - Supabase → API: row
  - API → Client: { progress }

- Toggle Objective
  - Client → API `/api/objectives/{id}/complete` (POST: completed)
  - API → Supabase: upsert objective_progress
  - Supabase → API: row
  - API → Client: { progress }

**Error Policy**

- 401: 未認証。ログイン導線を表示。
- 403: 他ユーザーの進捗/目標はRLS拒否。
- 400: 不正値（status/last_position）。
- 409: 冪等キー重複（同一リクエスト多重送信時は最後の状態を返却）。
- 再試行: 5xx/ネットワークは指数バックオフ。UIは一時的なトーストで再試行誘導。

**Mermaid Sequences**

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant DB as Supabase

  U->>API: POST /api/lessons/{id}/progress { status, last_position }
  API->>DB: upsert learning_progress
  DB-->>API: progress
  API-->>U: { progress }
```

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant DB as Supabase

  U->>API: POST /api/objectives/{id}/complete { completed }
  API->>DB: upsert objective_progress
  DB-->>API: progress
  API-->>U: { progress }
```

**Error Mapping (User-facing)**

- 進捗の保存に失敗しました（オフライン/ネットワーク）
- 無効な操作です（他ユーザーのデータ）
- 少し時間をおいて再試行してください（過負荷/5xx）

**Security Controls**

- RLS: 自分の`learning_progress`/`objective_progress`のみ許可
- リクエスト値はサニタイズ（位置の丸め、enum検証）

**Edge Cases**

- 動画終了直前でタブを閉じた場合の最終位置保存
- 重複POST（冪等）と競合の解決方針（最後の書込みを採用）

**Test Scenarios**

- 正常: 視聴位置の保存→復帰、目標トグル
- 401/403: 未認証/他人データ→拒否
- 競合/重複: 連打→最終状態が反映

**Examples**

Request (progress)
```json
{ "status": "in_progress", "last_position": 123.4 }
```

Response (progress)
```json
{ "progress": { "user_id": "...", "lesson_id": "...", "status": "in_progress" } }
```

**Response Examples**

- Update Progress — Error (400)
```json
{ "error": "Validation failed", "code": "VALIDATION_ERROR", "details": { "status": "invalid_enum" } }
```

- Update Progress — Error (401)
```json
{ "error": "Unauthorized", "code": "UNAUTHORIZED" }
```

- Toggle Objective — Success (200)
```json
{ "progress": { "user_id": "...", "objective_id": "...", "completed": true, "completed_at": "2024-01-01T00:00:00Z" } }
```

- Toggle Objective — Error (403)
```json
{ "error": "Forbidden", "code": "FORBIDDEN" }
```
