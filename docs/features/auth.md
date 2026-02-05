**Auth**

- **Purpose:** ユーザーの登録/ログイン/セッション維持、管理者判定。
- **UX Flows:**
  - Login: email/password → 成功で`/courses`へ遷移
  - Register: email/password → ユーザーレコード作成（role=user）
- **Data Entities:**
  - users(id/email/display_name/role/avatar_path)
  - storage: public bucket `avatars` keeps profile image objects referenced by `avatar_path`
- **API:**
  - Supabase Auth（SDK経由）
  - middlewareで保護: `/courses|/community|/profile|/admin`
- **State/Components:**
  - `LoginForm`/`RegisterForm`、`AuthProvider`（必要なら）
- **Security:**
  - RLS: 自分自身のユーザーレコードのみ参照/更新可
  - admin判定: users.role === 'admin'
- **Edge Cases:**
  - メール未確認/パスワード誤り、アカウントロック方針
- **Metrics:**
  - ログイン成功率、p95ログイン時間

**API Sequences**

- Login
  - Client → Supabase Auth: signInWithPassword(email, password)
  - Supabase Auth → Client: session(token)
  - Client → Redirect `/courses`

- Guarded Route Access
  - Client → Next.js Middleware: request `/admin/...`
  - Middleware → Supabase: getSession + users.role
  - Middleware → Client: allow or redirect `/login`

**Error Policy**

- 400: 入力不備（メール形式、パスワード長）。UIでインライン表示。
- 401: 未認証（セッションなし/期限切れ）。ログイン画面へリダイレクト。
- 403: 管理者専用ルート。users.role !== 'admin'。
- 429: ログイン試行制限超過（将来）。
- ログ/監視: エラー詳細はサーバログへ、UIには一般的メッセージのみ。

**Detailed Flows**

- Registration (email/password)
  - Client: `signUp({ email, password })`
  - Email confirmation ON: 確認リンク経由で初回ログイン→ユーザーレコード作成
  - Email confirmation OFF: サインアップ直後にユーザーレコード作成（role=user）

- Profile Bootstrap
  - 成功ログイン後に`users`を取得
  - 存在しなければ`users.insert({ id: user.id, email, display_name: emailLocal, role: 'user' })`
  - 競合（同時作成）は無視して既存を採用

- Logout
  - Client: `signOut()` → セッション破棄 → `/login`遷移

- Session Refresh
  - Middlewareで`createMiddlewareClient`を用いセッションを最新化
  - サーバ/クライアント双方で`getSession/getUser`を活用

**Mermaid Sequences (Auth)**

```mermaid
sequenceDiagram
  participant U as User
  participant C as Next.js Client
  participant A as Supabase Auth
  participant DB as Supabase DB

  U->>C: Login submit (email, password)
  C->>A: signInWithPassword
  A-->>C: session(token)
  C->>DB: select users by user.id
  alt user exists
    DB-->>C: user row
  else no user
    C->>DB: insert users (role=user)
    DB-->>C: user row
  end
  C-->>U: Redirect /courses
```

```mermaid
sequenceDiagram
  participant U as User
  participant Edge as Next Middleware
  participant A as Supabase Auth
  participant DB as Supabase DB

  U->>Edge: GET /admin
  Edge->>A: getSession
  A-->>Edge: session(user)
  Edge->>DB: select users.role by user.id
  DB-->>Edge: role
  alt role==admin
    Edge-->>U: allow
  else
    Edge-->>U: redirect /courses
  end
```

**Error Mapping (User-facing)**

- 認証情報が正しくありません（email/password mismatch）
- メール確認が未完了です（確認メールを再送）
- 試行回数が多すぎます。しばらくしてからお試しください（429）
- 予期しないエラーが発生しました。時間をおいて再度お試しください（5xx）

**Security Controls**

- RLS: `users`は`auth.uid() = id`のみSELECT/UPDATE。
- 管理権限: `users.role = 'admin'`。昇格は限定ルート/手動のみ。
- Cookies: Supabaseセッション（SameSite=Lax）。
- CSRF: 認証はSDK経由（クッキー自動付与）。将来的にCSRFトークンを導入可能。
- Rate Limit: ログイン試行にIP/ユーザー別レート制限（将来）。

**Edge Cases**

- パスワードリセット: `resetPasswordForEmail`（UI導線は将来）
- メール変更: 再認証/確認メールの送信
- アカウント削除: 退会フロー（ユーザーデータの削除/匿名化方針）

**Test Scenarios**

- 正常: 新規登録→確認→初回ログイン→users自動作成
- 異常: パスワード誤り→一般的メッセージ、ログは詳細
- 権限: 一般ユーザーで`/admin`アクセス→リダイレクト
- 競合: usersが既に作成済み→重複作成なし

**Response Examples**

- Protected API — Error (401)
```json
{ "error": "Unauthorized", "code": "UNAUTHORIZED" }
```

- Admin API — Error (403)
```json
{ "error": "Forbidden", "code": "FORBIDDEN", "details": { "reason": "admin_only" } }
```

- Note: Login/RegisterはSupabase SDKが応答するため本APIのJSONレスポンス対象外。
