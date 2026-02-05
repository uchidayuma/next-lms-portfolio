'use client';

import { useCallback, useEffect, useState, use } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import FormRow from '@/components/ui/form-row';
import { Course } from '@/types/course';
import { Chapter, Lesson } from '@/types/learning';

import { ObjectiveEditor } from '@/components/admin/objective-editor';

// A component to manage a single lesson
function LessonEditor({ lesson, onSave, onDelete, onAttachmentUpload, onObjectiveAdd, onObjectiveDelete }: {
  lesson: Lesson,
  onSave: (data: Partial<Lesson>) => void,
  onDelete: () => void,
  onAttachmentUpload: (lessonId: string, file: File) => void,
  onObjectiveAdd: (lessonId: string, title: string, description: string) => Promise<void>,
  onObjectiveDelete: (lessonId: string, objectiveId: string) => Promise<void>
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ title: lesson.title, description: lesson.description || '', isFree: lesson.isFree ?? false });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setForm({ title: lesson.title, description: lesson.description || '', isFree: lesson.isFree ?? false });
  }, [lesson]);

  const handleSave = () => {
    onSave({ title: form.title, description: form.description, isFree: form.isFree });
    setIsEditing(false);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploading(true);
      try {
        await onAttachmentUpload(lesson.id, file);
      } finally {
        setUploading(false);
      }
    }
  };

  if (isEditing) {
    return (
      <div className="p-3 border rounded-md bg-gray-50/50">
        <Input
          value={form.title}
          onChange={(e) => setForm(s => ({ ...s, title: e.target.value }))}
          className="mb-2 font-semibold"
        />
        <Textarea
          value={form.description}
          onChange={(e) => setForm(s => ({ ...s, description: e.target.value }))}
          placeholder="レッスンの説明"
          rows={3}
          className="mb-2"
        />
        <div className="flex gap-2">
          <Button size="sm" onClick={handleSave}>保存</Button>
          <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)}>キャンセル</Button>
        </div>
        <div className="flex items-center gap-2 text-sm text-foreground/80 pt-2">
          <input
            id={`lesson-free-${lesson.id}`}
            type="checkbox"
            checked={form.isFree}
            onChange={(e) => setForm((s) => ({ ...s, isFree: e.target.checked }))}
            className="h-4 w-4"
          />
          <label htmlFor={`lesson-free-${lesson.id}`} className="cursor-pointer select-none">
            無料公開レッスンとして設定
          </label>
        </div>
        <div className="mt-4">
          <h5 className="text-sm font-semibold mb-2">添付ファイル</h5>
          <Input type="file" onChange={handleFileChange} disabled={uploading} accept="image/*,.pdf" />
          {uploading && <p className="text-xs text-foreground/60 mt-1">アップロード中...</p>}
          <ul className="mt-2 space-y-1">
            {lesson.attachments?.map((attachment) => (
              <li key={attachment.id} className="text-sm flex items-center justify-between">
                <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                  {attachment.fileName}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <ObjectiveEditor
          lessonId={lesson.id}
          objectives={lesson.objectives || []}
          onAdd={onObjectiveAdd}
          onDelete={onObjectiveDelete}
        />
      </div>
    );
  }

  return (
    <div className="p-3 flex items-center justify-between gap-3">
      <div className="min-w-0 max-w-3xl">
        <div className="font-medium truncate">{lesson.title}</div>
        <div className="mt-1 text-xs text-foreground/70 font-medium">
          {lesson.isFree ? '無料公開' : '有料のみ'}
        </div>
        {lesson.description && (
          <p className="text-xs text-foreground/60 line-clamp-2 whitespace-pre-line">
            {lesson.description}
          </p>
        )}
        {lesson.attachments && lesson.attachments.length > 0 && (
          <div className="mt-2 text-xs">
            添付ファイル: {lesson.attachments.length}件
          </div>
        )}
        {lesson.objectives && lesson.objectives.length > 0 && (
          <div className="mt-1 text-xs text-foreground/60">
            学習目標: {lesson.objectives.length}件
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>編集</Button>
        <Button variant="ghost" size="sm" onClick={onDelete}>削除</Button>
      </div>
    </div>
  );
}

// A component to manage a single chapter, including its lessons
function ChapterEditor({
  chapter,
  courseId,
  onUpdate,
  onDelete,
  onLessonCreate,
  onLessonUpdate,
  onLessonDelete,
  onAttachmentUpload,
  onObjectiveAdd,
  onObjectiveDelete
}: {
  chapter: Chapter,
  courseId: string,
  onUpdate: (data: Partial<Chapter>) => void,
  onDelete: () => void,
  onLessonCreate: (chapterId: string, courseId: string, data: any, file?: File) => void,
  onLessonUpdate: (chapterId: string, data: any) => void,
  onLessonDelete: (chapterId: string, data: any) => void,
  onAttachmentUpload: (lessonId: string, file: File) => void,
  onObjectiveAdd: (lessonId: string, title: string, description: string) => Promise<void>,
  onObjectiveDelete: (lessonId: string, objectiveId: string) => Promise<void>
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ title: chapter.title, description: chapter.description || '' });
  const [newLessonForm, setNewLessonForm] = useState({ title: '', description: '', is_free: false, videoUrl: '', videoId: '' });
  const [newLessonFile, setNewLessonFile] = useState<File | null>(null);

  const handleUpdate = () => {
    onUpdate({ title: form.title, description: form.description });
    setIsEditing(false);
  };

  const handleCreateLesson = (e: React.FormEvent) => {
    e.preventDefault();
    onLessonCreate(chapter.id, courseId, { ...newLessonForm }, newLessonFile ?? undefined);
    setNewLessonForm({ title: '', description: '', is_free: false, videoUrl: '', videoId: '' });
    setNewLessonFile(null);
  };

  return (
    <div className="p-4 border rounded-lg bg-[color-mix(in_oklab,var(--color-surface)_96%,transparent)] space-y-4">
      {isEditing ? (
        <div className="space-y-2">
          <Input
            value={form.title}
            onChange={(e) => setForm(s => ({ ...s, title: e.target.value }))}
            className="text-lg font-bold"
          />
          <Textarea
            value={form.description}
            onChange={(e) => setForm(s => ({ ...s, description: e.target.value }))}
            placeholder="チャプターの説明"
            rows={3}
          />
          <div className="flex gap-2">
            <Button onClick={handleUpdate}>保存</Button>
            <Button variant="ghost" onClick={() => setIsEditing(false)}>キャンセル</Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <div className="max-w-4xl">
            <h3 className="text-lg font-bold">{chapter.title}</h3>
            {chapter.description && (
              <p className="mt-1 text-sm text-foreground/70 line-clamp-3 whitespace-pre-line">
                {chapter.description}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>チャプターを編集</Button>
            <Button variant="ghost" size="sm" onClick={onDelete}>チャプターを削除</Button>
          </div>
        </div>
      )}

      <div className="border-t border-dashed pt-4 space-y-2">
        <h4 className="font-semibold text-sm">レッスン</h4>
        <div className="pl-4 border-l-2 space-y-2">
          {(chapter.lessons || []).map(lesson => (
            <LessonEditor
              key={lesson.id}
              lesson={lesson}
              onSave={(data) => onLessonUpdate(chapter.id, { lessonId: lesson.id, ...data })}
              onDelete={() => onLessonDelete(chapter.id, { lessonId: lesson.id })}
              onAttachmentUpload={onAttachmentUpload}
              onObjectiveAdd={onObjectiveAdd}
              onObjectiveDelete={onObjectiveDelete}
            />
          ))}
          {chapter.lessons?.length === 0 && <p className="text-xs text-foreground/60 p-3">まだレッスンがありません。</p>}
        </div>
        <form onSubmit={handleCreateLesson} className="pl-4 pt-4 border-l-2 space-y-4">
          <h5 className="font-semibold text-xs">新しいレッスンを追加</h5>
          <FormRow id={`new-lesson-title-${chapter.id}`} label="タイトル" required>
            <Input
              id={`new-lesson-title-${chapter.id}`}
              value={newLessonForm.title}
              onChange={(e) => setNewLessonForm(s => ({ ...s, title: e.target.value }))}
              placeholder="新しいレッスンのタイトル"
              required
            />
          </FormRow>
          <FormRow id={`new-lesson-desc-${chapter.id}`} label="説明">
            <Textarea
              id={`new-lesson-desc-${chapter.id}`}
              value={newLessonForm.description}
              onChange={(e) => setNewLessonForm(s => ({ ...s, description: e.target.value }))}
              placeholder="レッスンの概要"
              rows={3}
            />
          </FormRow>
          <FormRow
            id={`new-lesson-video-id-${chapter.id}`}
            label="動画ID"
            description="必要であれば動画プロバイダーの ID（例: Bunny の GUID）を入力してください。未入力でも問題ありません。"
          >
            <Input
              id={`new-lesson-video-id-${chapter.id}`}
              value={newLessonForm.videoId}
              onChange={(e) => setNewLessonForm((s) => ({ ...s, videoId: e.target.value }))}
              placeholder="例: Bunny の GUID"
            />
          </FormRow>
          <FormRow
            id={`new-lesson-video-url-${chapter.id}`}
            label="動画URL"
            description="BunnyNet などで公開済みの動画の URL を入力してください（任意）"
          >
            <Input
              id={`new-lesson-video-url-${chapter.id}`}
              value={newLessonForm.videoUrl}
              onChange={(e) => setNewLessonForm((s) => ({ ...s, videoUrl: e.target.value }))}
              placeholder="例: https://example.b-cdn.net/abcd1234/index.m3u8"
            />
          </FormRow>
          <FormRow id={`new-lesson-free-${chapter.id}`} label="無料公開">
            <div className="flex items-center h-full">
              <input
                id={`new-lesson-free-${chapter.id}`}
                type="checkbox"
                checked={newLessonForm.is_free}
                onChange={(e) => setNewLessonForm(s => ({ ...s, is_free: e.target.checked }))}
                className="w-4 h-4"
              />
            </div>
          </FormRow>
          <FormRow
            id={`new-lesson-file-${chapter.id}`}
            label="添付ファイル"
            description="レッスンに添付するファイルを選択してください（任意）"
          >
            <Input
              id={`new-lesson-file-${chapter.id}`}
              type="file"
              onChange={(e) => setNewLessonFile(e.target.files?.[0] ?? null)}
              accept="image/*,.pdf"
            />
            {newLessonFile && (
              <p className="text-xs text-foreground/60 mt-1">
                選択済み: {newLessonFile.name}
              </p>
            )}
          </FormRow>
          <Button type="submit" size="sm">レッスンを追加</Button>
        </form>
      </div>
    </div>
  );
}



export default function AdminCourseContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [course, setCourse] = useState<Course | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [newChapterForm, setNewChapterForm] = useState({ title: '', description: '' });

  const loadCourse = useCallback(async () => {
    try {
      const res = await fetch(`/api/courses/${id}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('コースの読み込みに失敗しました。');
      const data = await res.json();
      const sortedChapters = (data.course.chapters || []).sort((a: Chapter, b: Chapter) => a.orderIndex - b.orderIndex);
      sortedChapters.forEach((chap: Chapter) => {
        if (chap.lessons) {
          chap.lessons.sort((a: Lesson, b: Lesson) => a.orderIndex - b.orderIndex);
          // Sort objectives if present
          chap.lessons.forEach((lesson: Lesson) => {
            if (lesson.objectives) {
              lesson.objectives.sort((a, b) => a.orderIndex - b.orderIndex);
            }
          });
        }
      });
      data.course.chapters = sortedChapters;
      setCourse(data.course);
    } catch (err: any) {
      setMessage(err.message);
    }
  }, [id]);

  useEffect(() => { loadCourse(); }, [loadCourse]);

  const handleChapterCrud = async (action: 'create' | 'update' | 'delete', data: any) => {
    setMessage(null);
    try {
      let res: Response;
      if (action === 'create') {
        res = await fetch('/api/chapters', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...data, course_id: course!.id }),
        });
      } else if (action === 'update') {
        res = await fetch(`/api/chapters/${data.chapterId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      } else if (action === 'delete') {
        if (!confirm('このチャプターを削除しますか？元に戻せません。')) return;
        res = await fetch(`/api/chapters/${data.chapterId}`, { method: 'DELETE' });
      } else {
        throw new Error(`Unknown action: ${action}`);
      }
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'チャプターの操作に失敗しました。');
      }
      setMessage(`チャプターを${action === 'create' ? '作成' : action === 'update' ? '更新' : '削除'}しました。`);
      await loadCourse();
    } catch (err: any) {
      setMessage(err.message);
    }
  };

  const handleLessonUpdateOrDelete = async (chapterId: string, action: 'update' | 'delete', data: any) => {
    setMessage(null);
    try {
      let res: Response;
      if (action === 'update') {
        const { lessonId, ...rest } = data;
        if (!lessonId) throw new Error('レッスン情報が見つかりません。');
        const payload: Record<string, any> = { ...rest };
        if (payload.isFree !== undefined) {
          payload.is_free = payload.isFree;
          delete payload.isFree;
        }
        res = await fetch(`/api/lessons/${lessonId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else if (action === 'delete') {
        if (!confirm('このレッスンを削除しますか？元に戻せません。')) return;
        res = await fetch(`/api/lessons/${data.lessonId}`, { method: 'DELETE' });
      } else {
        throw new Error(`Unknown action: ${action}`);
      }
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'レッスンの操作に失敗しました。');
      }
      setMessage(`レッスンを${action === 'update' ? '更新' : '削除'}しました。`);
      await loadCourse();
    } catch (err: any) {
      setMessage(err.message);
    }
  };

  const handleAttachmentUpload = async (lessonId: string, file: File) => {
    setMessage('添付ファイルをアップロード中...');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`/api/lessons/${lessonId}/attachments`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || '添付ファイルのアップロードに失敗しました。');
      }

      setMessage('添付ファイルが正常にアップロードされました。');
      // No need to reload the whole course, just update the state locally for a better UX
      const { attachment } = await res.json();
      setCourse(currentCourse => {
        if (!currentCourse) return null;
        const newChapters = currentCourse.chapters?.map(chapter => ({
          ...chapter,
          lessons: chapter.lessons?.map(lesson => {
            if (lesson.id === lessonId) {
              return {
                ...lesson,
                attachments: [...(lesson.attachments || []), attachment],
              };
            }
            return lesson;
          }),
        }));
        return { ...currentCourse, chapters: newChapters };
      });
    } catch (err: any) {
      setMessage(err.message);
    }
  };

  const handleObjectiveAdd = async (lessonId: string, title: string, description: string) => {
    try {
      const res = await fetch('/api/objectives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, title, description }),
      });
      if (!res.ok) throw new Error('目標の追加に失敗しました。');
      await loadCourse();
    } catch (err: any) {
      setMessage(err.message);
    }
  };

  const handleObjectiveDelete = async (lessonId: string, objectiveId: string) => {
    try {
      const res = await fetch(`/api/objectives/${objectiveId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('目標の削除に失敗しました。');
      await loadCourse();
    } catch (err: any) {
      setMessage(err.message);
    }
  };

  const handleLessonCreate = async (
    chapterId: string,
    courseId: string,
    data: { title: string; description: string; is_free: boolean; videoUrl?: string; videoId?: string; orderIndex?: number },
    file?: File
  ) => {
    setMessage('レッスンを作成中...');
    try {
      // Step 1: Create lesson metadata
      const lessonPayload: Record<string, any> = {
        chapter_id: chapterId,
        title: data.title,
        description: data.description,
        is_free: data.is_free,
      };
      if (typeof data.orderIndex === 'number' && Number.isFinite(data.orderIndex)) {
        lessonPayload.order_index = data.orderIndex;
      }

      const lessonRes = await fetch('/api/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lessonPayload),
      });
      if (!lessonRes.ok) {
        const errorData = await lessonRes.json();
        throw new Error(`レッスンメタデータの作成に失敗: ${errorData.error}`);
      }
      const { lesson } = await lessonRes.json();
      const videoUrl = data.videoUrl?.trim();
      const rawVideoId = data.videoId?.trim();
      const videoId =
        rawVideoId && /^[a-zA-Z0-9-]+$/.test(rawVideoId) && !rawVideoId.toLowerCase().startsWith('http')
          ? rawVideoId
          : null;
      if (videoUrl && videoUrl.length > 0) {
        setMessage('レッスンメタデータを作成しました。動画情報を紐付け中...');
        const videoRes = await fetch('/api/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId: courseId,
            title: data.title, // Use lesson title for video title
            fileUrl: videoUrl,
            provider: videoId ? 'bunny' : null,
            providerId: videoId || null,
            lessonId: lesson.id,
            isFree: data.is_free,
          }),
        });
        if (!videoRes.ok) {
          const errorData = await videoRes.json();
          throw new Error(`ビデオレコードの作成に失敗: ${errorData.error}`);
        }
      }
      // Step 3: Upload attachment if file was provided
      if (file) {
        setMessage('レッスンを作成しました。添付ファイルをアップロード中...');
        await handleAttachmentUpload(lesson.id, file);
      }
      setMessage('レッスンが正常に作成されました。');
      await loadCourse();
    } catch (err: any) {
      setMessage(err.message);
    }
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterForm.title) return;
    await handleChapterCrud('create', newChapterForm);
    setNewChapterForm({ title: '', description: '' });
  };

  if (!course) return <div>ロード中…</div>;

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{course.title}</h1>
          {course.slug && (
            <div className="mt-2 mb-2">
              <Link
                href={`/catalog/${course.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-500 hover:underline"
              >
                公開ページを表示
              </Link>
            </div>
          )}
          <p className="text-foreground/60 line-clamp-3 whitespace-pre-line max-w-prose">{course.description}</p>
        </div>
        <Button onClick={() => loadCourse()}>再読み込み</Button>
      </div>

      {message && <div className="rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">{message}</div>}

      <div className="space-y-6">
        {course.chapters?.map(chapter => (
          <ChapterEditor
            key={chapter.id}
            chapter={chapter}
            courseId={course.id}
            onUpdate={(data) => handleChapterCrud('update', { chapterId: chapter.id, ...data })}
            onDelete={() => handleChapterCrud('delete', { chapterId: chapter.id })}
            onLessonCreate={handleLessonCreate}
            onLessonUpdate={(chapterId, data) => handleLessonUpdateOrDelete(chapterId, 'update', data)}
            onLessonDelete={(chapterId, data) => handleLessonUpdateOrDelete(chapterId, 'delete', data)}
            onAttachmentUpload={handleAttachmentUpload}
            onObjectiveAdd={handleObjectiveAdd}
            onObjectiveDelete={handleObjectiveDelete}
          />
        ))}
      </div>

      <div className="mt-8 pt-6 border-t">
        <h2 className="text-xl font-semibold mb-4">新しいチャプターを追加</h2>
        <form onSubmit={handleCreateChapter} className="p-4 border rounded-lg space-y-4 max-w-2xl">
          <FormRow id="new-chapter-title" label="チャプタータイトル" required>
            <Input
              id="new-chapter-title"
              value={newChapterForm.title}
              onChange={(e) => setNewChapterForm(s => ({ ...s, title: e.target.value }))}
              placeholder="例: セクション1 - はじめに"
              required
            />
          </FormRow>
          <FormRow id="new-chapter-desc" label="チャプターの説明">
            <Textarea
              id="new-chapter-desc"
              value={newChapterForm.description}
              onChange={(e) => setNewChapterForm(s => ({ ...s, description: e.target.value }))}
              placeholder="このチャプターで学ぶ内容の概要"
              rows={3}
            />
          </FormRow>
          <Button type="submit">チャプターを追加</Button>
        </form>
      </div>
    </section>
  );
}
