export const dynamic = 'force-dynamic';

import { CourseList } from '@/components/course/course-list';

export default function CatalogPage() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">コース一覧</h1>
      <CourseList emptyMessage="まだ公開されているコースがありません。" />
    </section>
  );
}
