**Uploads & Media (Bunny.net)**

- **Purpose:** 大容量/動画コンテンツの安全な配信。
- **UX Flows:**
  - Admin Upload → Bunny Storage へ転送 → Streaming再生（署名URL）
  - 大容量対策: ブラウザ→(signed URL 経由で) Supabase Storage (`lesson-uploads` バケット) に一時保存→APIがBunnyへ転送後に削除
- **API:**
  - `POST /api/upload`（admin限定、File受領→Bunnyへアップロード）
- **Security:**
  - 署名URL/TTL、コンテンツ直リンク防止、管理者のみアップロード
- **Edge Cases:**
  - 大容量/タイムアウト、再開、拡張子/サイズ制限、マルウェア対策（将来）
- **Metrics:**
  - 再生開始p95、エラー率、転送量/コスト

**API Sequences**

- Upload (admin)
  - Client (Admin) → API `/api/upload` (multipart/form-data: file)
  - API: 権限確認（admin）
  - API → Bunny Storage: PUT file
  - API → Client: { url or assetRef }

- Playback
  - Client → API (optional) 署名URL取得
  - API → Bunny: 署名URL生成
  - API → Client: { signedUrl, ttl }
  - Client → Bunny CDN: GET video

**Error Policy**

- 401/403: 未認証/非管理者。
- 400: ファイル未添付/サイズ上限超過/拡張子不許可。
- 502/504: ストレージ側タイムアウト。リトライ推奨。
- セキュリティ: 署名URL/TTL、直接リンクのブロック、メタデータにPIIを含めない。

**Mermaid Sequences**

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant BS as Bunny Storage/CDN

  Admin->>API: POST /api/upload (multipart file)
  API->>API: check admin
  API->>BS: PUT file
  BS-->>API: 201/URL
  API-->>Admin: { url or assetRef }
```

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant BS as Bunny CDN

  U->>API: GET signed URL (optional)
  API-->>U: { signedUrl, ttl }
  U->>BS: GET signedUrl
  BS-->>U: stream video
```

**Error Mapping (User-facing)**

- アップロードに失敗しました（ファイルを確認してください）
- 権限がありません（管理者のみ）
- 再生できません（ネットワーク/一時的な問題）

**Security Controls**

- 管理者のみアップロード、拡張子/サイズ制限
- 署名URLのTTL調整、ホットリンク対策（Referer/IP制御が可能なら）

**Edge Cases**

- 大容量ファイルのタイムアウト/分割アップロード
- キャッシュミス時の初回遅延、プリウォーム戦略

**Test Scenarios**

- 正常: アップロード→URL発行→再生
- 権限: 一般ユーザーのアップロード→403
- 失敗: 途中切断→再試行が成功

**Response Examples**

- Upload — Success (200)
```json
{ "url": "https://cdn.example.com/videos/20240101-abcdef.mp4" }
```

- Upload — Error (403)
```json
{ "error": "Forbidden", "code": "FORBIDDEN", "details": { "reason": "admin_only" } }
```

- Upload — Error (400)
```json
{ "error": "No file provided", "code": "BAD_REQUEST" }
```
