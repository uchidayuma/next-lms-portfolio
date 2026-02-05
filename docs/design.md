**System Design — LMS + Community**

**Architecture Overview**

- **Frontend/App:** Next.js 14 (App Router, TypeScript, Tailwind, shadcn/ui, CSR中心)
- **API:** Next.js API Routes（軽量CRUD/統合ポイント）
- **Auth:** Supabase Auth（middlewareでセッション検証）
- **DB:** Supabase PostgreSQL + RLS
- **Media:** Bunny.net Storage/Streaming（署名URL）
- **Payments:** CCBill（Hosted Checkout + Webhook）
- **Hosting:** Vercel（CDN/Edge） + GitHub Actions（CI）

```
Client (Next.js CSR)
   │  fetch
   ▼
API Routes ──┬── Supabase (DB/Auth)
             ├── Bunny.net (Storage/Streaming)
             └── CCBill (Checkout/Webhook)
```

**Tech Stack**

- Next.js 14 / TypeScript / Tailwind / shadcn/ui / Zustand or React Query
- Supabase: Postgres + Auth + RLS
- Bunny.net: Storage + Video CDN + Streaming
- CCBill: 決済 + Webhook
- Vercel: Hosting + Analytics、Sentry: エラートラッキング

**Data Model (Summary)**

- users（auth.users拡張、role=user/admin）
- courses → chapters → lessons（階層/順序/公開状態/価格）
- enrollments（user×course、支払いと連動）
- learning_progress（user×lesson、status/last_position/completed_at）
- objectives / objective_progress（コース単位の目標）
- community_topics / community_posts（トピック/投稿/返信/モデレーション）
- notifications（type/title/message/link/read）

**API Surface (Representative)**

- `GET /api/courses`（公開コース一覧）
- `POST /api/lessons/{id}/progress`（進捗更新）
- `POST /api/objectives/{id}/complete`（目標達成更新）
- `POST /api/payment/create-session`（決済セッション）
- `POST /api/payment/webhook`（結果通知）
- `POST /api/upload`（動画/大容量アップロード、admin）

**Security Model**

- 認証: Supabase Auth（middlewareで保護ルートへのアクセス制御）
- 認可: RLSにより自己データ/公開データのみ参照可。管理APIはrole=admin限定
- 秘密情報: 環境変数で管理（Vercel）
- メディア: 署名URL/TTL、不要な公開を避ける
- Webhook: 署名/HMAC検証、冪等、リプレイ防止

**Performance & Caching**

- CDN配信/画像最適化/動的import
- APIは軽量クエリ/インデックス最適化、React QueryでstaleTime設定

**Observability & Ops**

- Vercel AnalyticsでWeb指標、Sentryでエラー/トレース
- 監視指標: 5xx率、API p95、購入成功率、動画再生エラー率

**Deployment & CI/CD**

- GitHub Actions: type-check/lint/build、Vercelへデプロイ
- 環境: dev/staging/prod、PR経由、Feature Flagsで段階展開
