'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import FormRow from '@/components/ui/form-row';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface Course { id: string; slug: string; title: string }

export default function AdminEnrollmentsPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [list, setList] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const res = await fetch('/api/courses', { cache: 'no-store' });
      const data = await res.json();
      const crs: Course[] = (data.courses || []).map((c: any) => ({ id: c.id, slug: c.slug, title: c.title }));
      setCourses(crs);
    })();
  }, []);

  const courseOptions = useMemo(() => courses.map(c => ({ value: c.id, label: `${c.title} (${c.slug})` })), [courses]);

  const refresh = useCallback(async () => {
    setList([]);
    if (!courseId) return;
    const res = await fetch(`/api/enrollments?courseId=${encodeURIComponent(courseId)}`, { cache: 'no-store' });
    const data = await res.json();
    setList(data.enrollments || []);
  }, [courseId]);

  useEffect(() => { refresh(); }, [refresh]);

  async function addEnrollment(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!courseId || !userEmail) { setMessage('コースを選択し、ユーザーのメールアドレスを入力してください。'); return; }
    const res = await fetch('/api/enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId, userEmail }),
    });
    const data = await res.json();
    if (!res.ok) { setMessage(data.error || '追加に失敗しました。'); return; }
    setUserEmail('');
    await refresh();
    setMessage('受講登録を追加しました。');
  }

  async function removeEnrollment(uid: string) {
    if (!confirm('受講登録を削除しますか？')) return;
    await fetch(`/api/enrollments/${encodeURIComponent(courseId)}/${encodeURIComponent(uid)}`, { method: 'DELETE' });
    await refresh();
  }

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold">受講登録</h1>

      <FormRow id="course" label="コース" required>
        <Select id="course" value={courseId} onChange={(e)=> setCourseId(e.target.value)} required>
          <option value="" disabled>コースを選択してください</option>
          {courseOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </Select>
      </FormRow>

      <form onSubmit={addEnrollment} className="space-y-3 max-w-xl">
        <FormRow id="email" label="ユーザーのメールアドレス" required>
          <Input id="email" type="email" value={userEmail} onChange={(e)=> setUserEmail(e.target.value)} />
        </FormRow>
        <Button type="submit">受講登録を追加</Button>
        {message && <div className="text-sm text-foreground/80">{message}</div>}
      </form>

      <div className="rounded border border-token divide-y divide-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="px-3 py-2 text-xs text-foreground/60 grid grid-cols-[1fr_120px_200px] gap-3">
          <div>メールアドレス</div><div>ステータス</div><div>追加日時</div>
        </div>
        {list.length === 0 && <div className="p-4 text-sm text-foreground/70">受講登録がありません。</div>}
        {list.map((e: any) => (
          <div key={e.user_id} className="p-3 grid grid-cols-[1fr_120px_200px] items-center gap-3">
            <div className="min-w-0 truncate">
              <div className="font-medium">{e.user?.email || e.user_id}</div>
              <div className="text-xs text-foreground/60">{e.status} • {new Date(e.created_at).toLocaleString()}</div>
            </div>
            <div className="text-right"><Button variant="ghost" onClick={()=> removeEnrollment(e.user_id)}>削除</Button></div>
          </div>
        ))}
      </div>
    </section>
  );
}
