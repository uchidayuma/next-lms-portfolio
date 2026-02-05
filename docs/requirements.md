**Requirements — LMS + Community (Readable Edition)**

- **Scope:** 個人オンラインスクールのLMS + コミュニティをNext.js 14 + Supabase + Bunny.net + CCBill + Vercelで提供。MVPから拡張可能な形で設計。
- **Goals:** 学習体験の継続性（進捗・目標・動画）、運用効率（管理UI・監視）、収益化（決済）を両立。

**Personas & Primary User Stories**

- **Student**
  - コースを探す/詳細を見る/購入して受講する
  - 動画を視聴し、途中から再開できる
  - レッスン進捗と学習目標を管理する
  - コミュニティで質問/投稿/返信する
- **Admin**
  - コース/章/レッスンを作成・編集・公開する
  - 動画/大容量ファイルを安全にアップロードする
  - 受講者/購入状況を把握し、通知を送る

**Functional Requirements**

- **Catalog:** 公開コース一覧/詳細、章・レッスン階層、価格表示
- **Enrollment/Payments:** CCBillで購入→受講登録を作成、失敗/キャンセル処理
- **Playback:** Bunny streamingで動画再生、視聴位置の保存/復帰
- **Progress:** レッスン進捗（not_started/in_progress/completed）、完了日時
- **Objectives:** 目標の設定/達成、達成率表示
- **Community:** トピック/投稿/返信、ピン/ロック、モデレーション（管理者）
- **Notifications:** 種別/リンク/既読
- **Auth:** Supabase Auth（登録/ログイン/セッション）
- **Admin Console:** コースCRUD、ユーザー参照、公開切替、アップロード
- **API:** Next.js API Routesで上記機能を提供

**Non‑Functional Requirements**

- **Availability:** 99.9%（アプリ/API）
- **Performance:** ページTTFB p95 < 500ms、API p95 < 300ms
- **Scalability:** サーバレス/CDN利用、DBインデックス/クエリ最適化
- **Security:** RLS/最小権限、署名付きURL、Webhook署名検証、Secrets管理
- **Privacy:** 収集最小化/目的限定/削除・輸出への対応
- **Observability:** Vercel Analytics + Sentryでリクエスト/エラー/UX指標を可視化

**Constraints & Assumptions**

- 決済はCCBillホスト型。カード情報は保持しない
- 動画はBunny.net CDN/Storage/Streamingを使用
- 認証はSupabase Auth、DBはPostgreSQL（Supabase）
- HostingはVercel、本番と近いステージングを用意

**Environments**

- dev（個人開発）/ staging（結合検証、sandbox決済）/ prod（本番運用）
- 変更はPR + CI/CD 経由、環境変数で設定差分管理

**Out of Scope (MVP)**

- 課題提出/自動採点、ライブ配信、バッジ/ゲーミフィケーション、高度検索

**Acceptance Criteria (MVP)**

- 主要フロー（購入→受講、再生→進捗保存、目標チェック、コミュ投稿）がE2Eで成功
- API/ページのp95指標が目標範囲内、5xx率 < 0.5%
- 重要操作に適切な権限/検証（RLS + API層）

