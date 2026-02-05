-- Seed data for local development
-- Run via: npm run db:local:reset (applies migrations and this seed)


-- Courses
insert into public.courses (slug, title, description)
values
  ('next-basics', 'Next.js Basics', 'Learn the fundamentals of Next.js with the App Router.'),
  ('ts-fundamentals', 'TypeScript Fundamentals', 'Strongly type your applications with practical TS patterns.'),
  ('css-tailwind', 'Tailwind CSS Essentials', 'Build modern UIs fast with Tailwind CSS v4.')
on conflict (slug) do nothing;

insert into public.consultations (name, description)
select 'Kickoff Consultation', '30-minute onboarding call to plan your study path.'
where not exists (
  select 1 from public.consultations where name = 'Kickoff Consultation'
);

insert into public.plans (name, description, price_jpy, status, default_installments, featured)
select
  'フルアクセスプラン',
  '全コースと特典コンサルティングが含まれたプランです。',
  39800,
  'published',
  1,
  true
where not exists (
  select 1 from public.plans where name = 'フルアクセスプラン'
);

update public.plans
set description = '全コースと特典コンサルティングが含まれたプランです。',
    price_jpy = 39800,
    status = 'published',
    default_installments = 1,
    featured = true
where name = 'フルアクセスプラン';

with plan_full_access as (
  select id from public.plans where name = 'フルアクセスプラン' limit 1
)
insert into public.plan_courses (plan_id, course_id)
select pf.id, c.id
from plan_full_access pf
join public.courses c on c.slug in ('next-basics', 'ts-fundamentals', 'css-tailwind')
where not exists (
  select 1
  from public.plan_courses pc
  where pc.plan_id = pf.id and pc.course_id = c.id
);

with plan_full_access as (
  select id from public.plans where name = 'フルアクセスプラン' limit 1
),
plan_installment_data as (
  select pf.id as plan_id, d.installments, d.surcharge_jpy, d.stripe_price_id, d.notes
  from plan_full_access pf
  cross join (
    values
      (1, 0, 'price_full_access_1pay', '一括払い'),
      (3, 1500, 'price_full_access_3pay', '3分割（手数料込）')
  ) as d(installments, surcharge_jpy, stripe_price_id, notes)
)
insert into public.plan_installments (plan_id, installments, surcharge_jpy, stripe_price_id, notes)
select plan_id, installments, surcharge_jpy, stripe_price_id, notes
from plan_installment_data pid
where not exists (
  select 1
  from public.plan_installments pi
  where pi.plan_id = pid.plan_id
    and pi.installments = pid.installments
);

with plan_full_access as (
  select id from public.plans where name = 'フルアクセスプラン' limit 1
),
plan_installment_data as (
  select pf.id as plan_id, d.installments, d.surcharge_jpy, d.stripe_price_id, d.notes
  from plan_full_access pf
  cross join (
    values
      (1, 0, 'price_full_access_1pay', '一括払い'),
      (3, 1500, 'price_full_access_3pay', '3分割（手数料込）')
  ) as d(installments, surcharge_jpy, stripe_price_id, notes)
)
update public.plan_installments pi
set surcharge_jpy = pid.surcharge_jpy,
    stripe_price_id = pid.stripe_price_id,
    notes = pid.notes
from plan_installment_data pid
where pi.plan_id = pid.plan_id
  and pi.installments = pid.installments;

-- Helper to get course id by slug
-- Videos use mock provider with a public test HLS URL
-- One free video per course; others gated by enrollment

-- Next.js Basics videos
insert into public.videos (course_id, title, file_url, provider, provider_id, is_free, sort_order)
select c.id, v.title, v.file_url, v.provider, v.provider_id, v.is_free, v.sort_order
from public.courses c
join (
  values
    ('Introduction', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, true, 0),
    ('Routing and Layouts', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, false, 1),
    ('Data Fetching', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, false, 2)
) as v(title, file_url, provider, provider_id, is_free, sort_order)
on true
where c.slug = 'next-basics'
and not exists (
  select 1 from public.videos vv where vv.course_id = c.id and vv.title = v.title
);

-- TypeScript Fundamentals videos
insert into public.videos (course_id, title, file_url, provider, provider_id, is_free, sort_order)
select c.id, v.title, v.file_url, v.provider, v.provider_id, v.is_free, v.sort_order
from public.courses c
join (
  values
    ('Welcome to TypeScript', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, true, 0),
    ('Types and Interfaces', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, false, 1),
    ('Generics 101', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, false, 2)
) as v(title, file_url, provider, provider_id, is_free, sort_order)
on true
where c.slug = 'ts-fundamentals'
and not exists (
  select 1 from public.videos vv where vv.course_id = c.id and vv.title = v.title
);

-- Tailwind CSS Essentials videos
insert into public.videos (course_id, title, file_url, provider, provider_id, is_free, sort_order)
select c.id, v.title, v.file_url, v.provider, v.provider_id, v.is_free, v.sort_order
from public.courses c
join (
  values
    ('Tailwind Intro', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, true, 0),
    ('Utilities and Themes', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, false, 1),
    ('Responsive Design', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'mock', null, false, 2)
) as v(title, file_url, provider, provider_id, is_free, sort_order)
on true
where c.slug = 'css-tailwind'
and not exists (
  select 1 from public.videos vv where vv.course_id = c.id and vv.title = v.title
);

-- Chapters
insert into public.chapters (course_id, title, description, order_index)
select c.id, ch.title, ch.description, ch.order_index
from public.courses c
join (
  values
    ('next-basics', 0, 'ようこそ Next.js へ', 'プロジェクト構成と開発環境をセットアップします。'),
    ('next-basics', 1, 'データフェッチング入門', 'App Router でのデータ取得パターンを学びます。'),
    ('ts-fundamentals', 0, 'TypeScript 概要', '静的型付けの基本を短時間でおさらいします。'),
    ('css-tailwind', 0, 'Tailwind の基礎', 'ユーティリティクラスとテーマ設定を理解しましょう。')
) as ch(course_slug, order_index, title, description)
  on c.slug = ch.course_slug
on conflict (course_id, order_index) do update
set title = excluded.title,
    description = excluded.description;

-- Lessons
insert into public.lessons (chapter_id, title, description, content_type, content_url, duration, order_index, is_free)
select ch.id, ls.title, ls.description, ls.content_type, ls.content_url, ls.duration, ls.order_index, ls.is_free
from public.chapters ch
join public.courses c on ch.course_id = c.id
join (
  values
    ('next-basics', 0, 0, '環境構築とプロジェクト作成', '開発環境を構築し、App Router プロジェクトをセットアップします。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 420, true),
    ('next-basics', 0, 1, 'ページとレイアウト', 'ページ・レイアウト・テンプレートの使い分けを整理します。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 360, false),
    ('next-basics', 1, 0, 'サーバーコンポーネント', 'サーバーコンポーネントでデータを取得する方法を実践します。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 480, false),
    ('ts-fundamentals', 0, 0, '型システムの基本', 'TypeScript のプリミティブ型とオブジェクト型の基礎。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 300, true),
    ('ts-fundamentals', 0, 1, 'ジェネリクス基礎', 'ジェネリクスとユーティリティ型による再利用性の向上。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 420, false),
    ('ts-fundamentals', 0, 2, '型安全な API 呼び出し', 'Fetch と型推論を組み合わせた実践例を紹介します。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 360, false),
    ('css-tailwind', 0, 0, 'Tailwind の思想', 'ユーティリティファーストなデザイン手法を掴みます。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 360, true),
    ('css-tailwind', 0, 1, 'カスタムテーマ', 'カラーパレットやフォントを Tailwind で定義する方法。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 390, false),
    ('css-tailwind', 0, 2, 'コンポーネント設計', '複雑な UI を Tailwind で管理するアプローチを学びます。', 'video', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 420, false)
) as ls(course_slug, chapter_order, order_index, title, description, content_type, content_url, duration, is_free)
  on c.slug = ls.course_slug and ch.order_index = ls.chapter_order
on conflict (chapter_id, order_index) do update
set title = excluded.title,
    description = excluded.description,
    content_type = excluded.content_type,
    content_url = excluded.content_url,
    duration = excluded.duration,
    is_free = excluded.is_free;

-- Learning objectives
insert into public.learning_objectives (lesson_id, title, description, order_index)
select ls.id, obj.title, obj.description, obj.order_index
from public.lessons ls
join public.chapters ch on ls.chapter_id = ch.id
join public.courses c on ch.course_id = c.id
join (
  values
    ('next-basics', 0, 0, 0, 'Next.js プロジェクトをローカルに作成できる', 'create-next-app を利用して初期プロジェクトを起動する'),
    ('next-basics', 0, 0, 1, 'App Router のディレクトリ構成を説明できる', null),
    ('next-basics', 0, 1, 0, 'layout.tsx と page.tsx の役割を理解する', null),
    ('next-basics', 1, 0, 0, 'サーバーコンポーネントのデータ取得タイミングを把握する', null),
    ('ts-fundamentals', 0, 0, 0, 'TypeScript の型注釈を適切に追加できる', null),
    ('ts-fundamentals', 0, 1, 0, 'ジェネリクスを使って関数を汎用化できる', null),
    ('ts-fundamentals', 0, 2, 0, '型定義を活用した API レスポンスの検証ができる', null),
    ('css-tailwind', 0, 0, 0, 'Tailwind のユーティリティクラスを用いたレイアウトを組める', null),
    ('css-tailwind', 0, 1, 0, 'テーマ設定でブランドカラーを管理できる', null),
    ('css-tailwind', 0, 2, 0, 'UI コンポーネントを抽象化して再利用できる', null)
) as obj(course_slug, chapter_order, lesson_order, order_index, title, description)
  on c.slug = obj.course_slug
 and ch.order_index = obj.chapter_order
 and ls.order_index = obj.lesson_order
on conflict (lesson_id, order_index) do update
set title = excluded.title,
    description = excluded.description;

-- Link lessons to videos by sort order
update public.lessons ls
set video_id = vid.id
from public.chapters ch
join public.courses c on ch.course_id = c.id
join public.videos vid on vid.course_id = c.id
join (
  values
    ('next-basics', 0, 0, 0),
    ('next-basics', 0, 1, 1),
    ('next-basics', 1, 0, 2),
    ('ts-fundamentals', 0, 0, 0),
    ('ts-fundamentals', 0, 1, 1),
    ('ts-fundamentals', 0, 2, 2),
    ('css-tailwind', 0, 0, 0),
    ('css-tailwind', 0, 1, 1),
    ('css-tailwind', 0, 2, 2)
) as map(course_slug, chapter_order, lesson_order, video_sort)
  on c.slug = map.course_slug
 and ch.order_index = map.chapter_order
 and vid.sort_order = map.video_sort
where ls.chapter_id = ch.id
  and ls.order_index = map.lesson_order
  and (ls.video_id is distinct from vid.id);

-- Sample objective progress for demo user
with u as (
  select id from auth.users where email = 'user@example.com'
), target_objectives as (
  select lo.id
  from public.learning_objectives lo
  join public.lessons l on l.id = lo.lesson_id
  join public.chapters ch on ch.id = l.chapter_id
  join public.courses c on c.id = ch.course_id
  where c.slug = 'next-basics'
  order by lo.created_at
  limit 1
)
insert into public.objective_progress (user_id, objective_id, completed, completed_at)
select u.id, t.id, true, now()
from u, target_objectives t
on conflict (user_id, objective_id) do update
set completed = excluded.completed,
    completed_at = excluded.completed_at;


-- Optional: enroll the normal user to one course for testing
WITH u AS (
  SELECT id FROM auth.users WHERE email = 'user@example.com'
), c AS (
  SELECT id FROM public.courses WHERE slug = 'next-basics'
)
INSERT INTO public.enrollments (user_id, course_id, status)
SELECT u.id, c.id, 'active' FROM u, c
ON CONFLICT (user_id, course_id) DO NOTHING;
