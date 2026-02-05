'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import FormRow from '@/components/ui/form-row';
import { Button } from '@/components/ui/button';
import { AdminStatCard } from '@/components/admin/admin-stat-card';

export type AdminCourseSummary = {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  videoCount: number;
};

type CoursesClientProps = {
  initialCourses: AdminCourseSummary[];
};

export default function CoursesClient({ initialCourses }: CoursesClientProps) {
  const [courses, setCourses] = useState<AdminCourseSummary[]>(initialCourses);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', slug: '', description: '' });

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return courses;
    return courses.filter((course) =>
      [course.title, course.slug, course.description]
        .join(' ')
        .toLowerCase()
        .includes(keyword),
    );
  }, [courses, search]);

  async function refreshCourses() {
    try {
      const res = await fetch('/api/courses', { cache: 'no-store' });
      if (!res.ok) throw new Error('コース一覧の取得に失敗しました');
      const data = await res.json();
      const mapped: AdminCourseSummary[] = (data.courses || []).map((course: any) => ({
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description ?? null,
        createdAt: course.createdAt ?? course.created_at ?? null,
        updatedAt: course.updatedAt ?? course.updated_at ?? null,
        videoCount: Array.isArray(course.videos) ? course.videos.length : course.videosCount ?? 0,
      }));
      setCourses(mapped);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : '一覧の更新に失敗しました');
    }
  }

  async function createCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'コースの作成に失敗しました');
      }
      const newCourse: AdminCourseSummary = {
        id: data.course.id,
        slug: data.course.slug,
        title: data.course.title,
        description: data.course.description ?? null,
        createdAt: data.course.createdAt ?? null,
        updatedAt: data.course.updatedAt ?? null,
        videoCount: 0,
      };
      setCourses((prev) => [newCourse, ...prev]);
      setForm({ title: '', slug: '', description: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'コースの作成に失敗しました');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          title="登録済みコース"
          value={courses.length}
          description="現在システムに登録されているコース数"
          testId="stat-total-courses"
        />
        <AdminStatCard
          title="検索結果"
          value={filtered.length}
          description={search ? 'フィルタ後の件数' : 'すべてのコースを表示しています'}
          testId="stat-filtered-courses"
        />
        <AdminStatCard
          title="合計動画数"
          value={courses.reduce((sum, course) => sum + (course.videoCount ?? 0), 0)}
          description="すべてのコースに含まれる動画数"
          testId="stat-total-videos"
        />
        <AdminStatCard
          title="最終更新"
          value={
            courses[0]?.updatedAt ? new Date(courses[0].updatedAt).toLocaleDateString('ja-JP') : '-'
          }
          description="最新のコース更新日"
          testId="stat-last-updated"
        />
      </section>

      <section className="rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">新しいコースを作成</h2>
            <p className="text-xs text-foreground/60">タイトル・スラッグ・説明を入力してコースを追加します。</p>
          </div>
          <Button variant="ghost" size="sm" onClick={refreshCourses} disabled={creating}>
            再読み込み
          </Button>
        </div>
        <form onSubmit={createCourse} className="mt-4 grid gap-4 md:grid-cols-2">
          <FormRow id="title" label="タイトル" required>
            <Input
              id="title"
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="例: Next.js 実践講座"
              required
            />
          </FormRow>
          <FormRow id="slug" label="スラッグ" required description="URL に使用する一意な ID">
            <Input
              id="slug"
              value={form.slug}
              onChange={(event) => setForm((prev) => ({ ...prev, slug: event.target.value }))}
              placeholder="nextjs-practice"
              required
            />
          </FormRow>
          <FormRow id="description" label="説明" className="md:col-span-2">
            <Textarea
              id="description"
              rows={3}
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              placeholder="コースの概要を入力してください"
            />
          </FormRow>
          {error ? (
            <div className="md:col-span-2 text-sm text-red-500">{error}</div>
          ) : null}
          <div className="md:col-span-2">
            <Button type="submit" disabled={creating}>
              {creating ? '作成中...' : 'コースを作成'}
            </Button>
          </div>
        </form>
      </section>

      <section className="space-y-4 rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">コース一覧</h2>
            <p className="text-xs text-foreground/60">検索して編集したいコースを探してください。</p>
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder="コース名・スラッグで検索"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-60"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded border border-token bg-[var(--color-surface)]">
          <table className="min-w-full divide-y divide-[var(--color-border)] text-sm">
            <thead className="bg-[color-mix(in_oklab,var(--color-surface)_96%,transparent)]">
              <tr className="text-left text-xs uppercase tracking-wide text-foreground/60">
                <th className="px-4 py-3">タイトル</th>
                <th className="px-4 py-3">スラッグ</th>
                <th className="px-4 py-3">動画数</th>
                <th className="px-4 py-3">更新日</th>
                <th className="w-[280px] px-4 py-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filtered.map((course) => (
                <tr key={course.id}>
                  <td className="px-4 py-3 font-medium text-foreground">
                    <div>{course.title}</div>
                    {course.description ? (
                      <p className="mt-1 line-clamp-2 text-xs text-foreground/60">{course.description}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-foreground/70">{course.slug}</td>
                  <td className="px-4 py-3 text-foreground/70">{course.videoCount}</td>
                  <td className="px-4 py-3 text-foreground/70">
                    {course.updatedAt ? new Date(course.updatedAt).toLocaleDateString('ja-JP') : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/catalog/${course.slug}`}>公開ページ</Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/courses/${course.slug}`}>学習ページ</Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/courses/${course.id}`}>コンテンツ管理</Link>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-sm text-foreground/60" colSpan={5}>
                    該当するコースが見つかりませんでした。
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
