'use client';

import { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import FormRow from '@/components/ui/form-row';
import HlsPlayer from '@/components/video/hls-player';
import { AdminStatCard } from '@/components/admin/admin-stat-card';

export type AdminLessonInfo = {
  id: string;
  title: string;
  orderIndex: number;
  videoId: string | null;
};

export type AdminChapterInfo = {
  id: string;
  title: string;
  orderIndex: number;
  lessons: AdminLessonInfo[];
};

export type AdminCourseOption = {
  id: string;
  title: string;
  slug: string;
  chapters: AdminChapterInfo[];
};

export type AdminVideoSummary = {
  id: string;
  title: string;
  fileUrl: string;
  provider?: string | null;
  providerId?: string | null;
  isFree?: boolean | null;
  sortOrder?: number | null;
  createdAt?: string | null;
  courseId?: string | null;
  courseTitle?: string | null;
  courseSlug?: string | null;
};

type VideosClientProps = {
  initialCourses: AdminCourseOption[];
  initialVideos: AdminVideoSummary[];
};

function formatDate(value?: string | null) {
  if (!value) return '-';
  try {
    return new Date(value).toLocaleString('ja-JP');
  } catch {
    return value ?? '-';
  }
}

function isHls(url: string) {
  return url?.includes('.m3u8');
}

export default function VideosClient({ initialCourses, initialVideos }: VideosClientProps) {
  const [videos, setVideos] = useState<AdminVideoSummary[]>(initialVideos);
  const [courses, setCourses] = useState(initialCourses);
  const [courseId, setCourseId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [filterCourseId, setFilterCourseId] = useState('');
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoId, setVideoId] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<AdminVideoSummary | null>(null);

  const selectedCourse = useMemo(
    () => courses.find((course) => course.id === courseId) ?? null,
    [courses, courseId]
  );

  const selectedChapter = useMemo(() => {
    if (!selectedCourse) return null;
    return selectedCourse.chapters.find((chapter) => chapter.id === chapterId) ?? null;
  }, [selectedCourse, chapterId]);

  const selectedLesson = useMemo(() => {
    if (!selectedChapter) return null;
    return selectedChapter.lessons.find((lesson) => lesson.id === lessonId) ?? null;
  }, [selectedChapter, lessonId]);

  const selectedChapterIndex = useMemo(() => {
    if (!selectedCourse || !selectedChapter) return -1;
    return selectedCourse.chapters.findIndex((chapter) => chapter.id === selectedChapter.id);
  }, [selectedCourse, selectedChapter]);

  const selectedLessonIndex = useMemo(() => {
    if (!selectedChapter || !selectedLesson) return -1;
    return selectedChapter.lessons.findIndex((lesson) => lesson.id === selectedLesson.id);
  }, [selectedChapter, selectedLesson]);

  const requiresLessonSelection =
    !!selectedChapter && selectedChapter.lessons.some((lesson) => !lesson.videoId);

  useEffect(() => {
    if (!courseId) {
      setChapterId('');
      setLessonId('');
      return;
    }
    const course = courses.find((c) => c.id === courseId);
    if (!course || course.chapters.length === 0) {
      setChapterId('');
      setLessonId('');
      return;
    }
    const currentChapterValid = course.chapters.some((chapter) => chapter.id === chapterId);
    if (!currentChapterValid) {
      const preferredChapter =
        course.chapters.find((chapter) => chapter.lessons.some((lesson) => !lesson.videoId)) ??
        course.chapters[0];
      setChapterId(preferredChapter?.id ?? '');
      if (!preferredChapter) {
        setLessonId('');
        return;
      }
      const preferredLesson =
        preferredChapter.lessons.find((lesson) => !lesson.videoId) ?? null;
      setLessonId(preferredLesson?.id ?? '');
      return;
    }
    const chapter =
      course.chapters.find((existing) => existing.id === chapterId) ?? course.chapters[0];
    if (!chapter) {
      setLessonId('');
      return;
    }
    const currentLessonValid = chapter.lessons.some((lesson) => lesson.id === lessonId);
    const currentLesson =
      chapter.lessons.find((lesson) => lesson.id === lessonId) ?? null;
    if (
      !currentLessonValid ||
      (currentLesson && currentLesson.videoId) ||
      (!currentLesson && chapter.lessons.length)
    ) {
      const fallback = chapter.lessons.find((lesson) => !lesson.videoId) ?? null;
      setLessonId(fallback?.id ?? '');
    }
  }, [courseId, courses, chapterId, lessonId]);

  useEffect(() => {
    if (!selectedCourse) return;
    if (!selectedCourse.chapters.some((chapter) => chapter.id === chapterId)) {
      const preferredChapter =
        selectedCourse.chapters.find((chapter) =>
          chapter.lessons.some((lesson) => !lesson.videoId)
        ) ?? selectedCourse.chapters[0];
      setChapterId(preferredChapter?.id ?? '');
      if (!preferredChapter) {
        setLessonId('');
      }
    }
  }, [selectedCourse, chapterId]);

  useEffect(() => {
    if (!selectedChapter) {
      if (selectedCourse?.chapters.length) {
        setChapterId(selectedCourse.chapters[0].id);
      }
      return;
    }
    if (!selectedChapter.lessons.some((lesson) => lesson.id === lessonId)) {
      const preferredLesson =
        selectedChapter.lessons.find((lesson) => !lesson.videoId) ?? null;
      setLessonId(preferredLesson?.id ?? '');
    } else if (selectedLesson?.videoId) {
      const nextLesson =
        selectedChapter.lessons.find((lesson) => !lesson.videoId) ?? null;
      setLessonId(nextLesson?.id ?? '');
    }
  }, [selectedChapter, selectedCourse, selectedLesson, lessonId]);

  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      if (filterCourseId && video.courseId !== filterCourseId) return false;
      if (!search.trim()) return true;
      const keyword = search.toLowerCase();
      return [video.title, video.courseTitle, video.provider]
        .join(' ')
        .toLowerCase()
        .includes(keyword);
    });
  }, [videos, filterCourseId, search]);

  async function refreshVideos() {
    try {
      const res = await fetch('/api/courses', { cache: 'no-store' });
      if (!res.ok) throw new Error('コース情報の取得に失敗しました');
      const data = await res.json();
      const updatedCourses = courses.map((course) => {
        const matched = (data.courses || []).find((c: any) => c.id === course.id || c.slug === course.slug);
        if (!matched) return course;
        const lessonMap = new Map<string, string | null>();
        (matched.chapters || []).forEach((chapter: any) => {
          (chapter.lessons || []).forEach((lesson: any) => {
            lessonMap.set(lesson.id, lesson.video_id ?? lesson.videoId ?? null);
          });
        });
        const chapters = course.chapters.map((chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) => ({
            ...lesson,
            videoId: lessonMap.has(lesson.id) ? lessonMap.get(lesson.id)! : lesson.videoId,
          })),
        }));
        return { ...course, chapters };
      });

      const aggregated: AdminVideoSummary[] = [];
      (data.courses || []).forEach((course: any) => {
        (course.videos || []).forEach((video: any) => {
          aggregated.push({
            id: video.id,
            title: video.title,
            fileUrl: video.fileUrl ?? video.file_url,
            provider: video.provider ?? undefined,
            providerId: video.providerId ?? video.provider_id ?? null,
            isFree: video.isFree ?? video.is_free ?? false,
            sortOrder: video.sortOrder ?? video.sort_order ?? 0,
            createdAt: video.createdAt ?? video.created_at ?? null,
            courseId: course.id,
            courseSlug: course.slug,
            courseTitle: course.title,
          });
        });
      });
      aggregated.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
      setCourses(updatedCourses);
      setVideos(aggregated);
    } catch (err) {
      console.error(err);
      setMessage(err instanceof Error ? err.message : '動画一覧の更新に失敗しました。');
    }
  }

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const trimmedUrl = videoUrl.trim();
    const trimmedId = videoId.trim();
    const normalizedId =
      trimmedId && /^[a-zA-Z0-9-]+$/.test(trimmedId) && !trimmedId.toLowerCase().startsWith('http')
        ? trimmedId
        : '';
    if (!courseId || !title || !trimmedUrl) {
      setMessage('コース・タイトル・動画URLをすべて入力してください。');
      return;
    }
    if (requiresLessonSelection && !lessonId) {
      setMessage('動画を紐付けるレッスンを選択してください。');
      return;
    }
    setUploading(true);
    try {
      const attachRes = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId,
          title,
          fileUrl: trimmedUrl,
          provider: normalizedId ? 'bunny' : null,
          providerId: normalizedId || null,
          lessonId: lessonId || null,
        }),
      });
      const attachData = await attachRes.json();
      if (!attachRes.ok) {
        throw new Error(attachData.error || '動画の紐付けに失敗しました。');
      }

      setVideos((prev) => [
        {
          id: attachData.video.id,
          title: attachData.video.title,
          fileUrl: attachData.video.fileUrl,
          provider: attachData.video.provider,
          providerId: attachData.video.providerId,
          isFree: attachData.video.isFree,
          sortOrder: attachData.video.sortOrder,
          createdAt: attachData.video.createdAt,
          courseId,
          courseSlug: courses.find((course) => course.id === courseId)?.slug ?? null,
          courseTitle: courses.find((course) => course.id === courseId)?.title ?? null,
        },
        ...prev,
      ]);
      if (lessonId) {
        setCourses((prev) =>
          prev.map((course) => {
            if (course.id !== courseId) return course;
            return {
              ...course,
              chapters: course.chapters.map((chapter) => {
                if (chapter.id !== chapterId) return chapter;
                return {
                  ...chapter,
                  lessons: chapter.lessons.map((lesson) =>
                    lesson.id === lessonId
                      ? {
                          ...lesson,
                          videoId: attachData.video.id,
                        }
                      : lesson
                  ),
                };
              }),
            };
          })
        );
      }
      setTitle('');
      setVideoUrl('');
      setVideoId('');
      setMessage('動画情報を登録し、コースに紐付けました。');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '動画情報の登録に失敗しました。');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(videoId: string) {
    if (!confirm('この動画を削除しますか？')) return;
    try {
      const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '削除に失敗しました');
      }
      setVideos((prev) => prev.filter((video) => video.id !== videoId));
      setMessage('動画を削除しました。');
      setCourses((prev) =>
        prev.map((course) => ({
          ...course,
          chapters: course.chapters.map((chapter) => ({
            ...chapter,
            lessons: chapter.lessons.map((lesson) =>
              lesson.videoId === videoId ? { ...lesson, videoId: null } : lesson
            ),
          })),
        }))
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '削除に失敗しました。');
    }
  }

  const totalVideos = videos.length;
  const hlsVideos = videos.filter((video) => isHls(video.fileUrl)).length;
  const bunnyVideos = videos.filter((video) => video.provider === 'bunny').length;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title="登録済み動画" value={totalVideos} description="管理画面で確認できる動画数" />
        <AdminStatCard title="HLS 配信" value={hlsVideos} description="HLS フォーマットの動画数" />
        <AdminStatCard title="Bunny" value={bunnyVideos} description="Bunny で配信している動画数" />
        <AdminStatCard
          title="最終更新"
          value={videos[0]?.createdAt ? formatDate(videos[0].createdAt) : '-'}
          description="最新アップロード日時"
        />
      </section>

      <section className="rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">動画情報を登録</h2>
            <p className="text-xs text-foreground/60">BunnyNet にアップロード済みの動画 URL を登録してコースに紐づけます。</p>
          </div>
          <Button variant="ghost" size="sm" onClick={refreshVideos} disabled={uploading}>
            一覧を更新
          </Button>
        </div>

        <form onSubmit={handleUpload} className="mt-4 space-y-4">
          <FormRow id="upload-course" label="コース" required>
            <Select
              id="upload-course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              required
            >
              <option value="" disabled>
                コースを選択してください
              </option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} ({course.slug})
                </option>
              ))}
            </Select>
          </FormRow>
          {selectedCourse?.chapters.length ? (
            <FormRow id="upload-chapter" label="モジュール（章）" required>
              <Select
                id="upload-chapter"
                value={chapterId}
                onChange={(event) => setChapterId(event.target.value)}
              >
                {selectedCourse.chapters.map((chapter, index) => (
                  <option key={chapter.id} value={chapter.id}>
                    {index + 1}. {chapter.title}
                  </option>
                ))}
              </Select>
            </FormRow>
          ) : null}
          {selectedChapter?.lessons.length ? (
            <FormRow id="upload-lesson" label="レッスン" required={requiresLessonSelection}>
              <Select
                id="upload-lesson"
                value={lessonId}
                onChange={(event) => setLessonId(event.target.value)}
                disabled={!selectedChapter}
                required={requiresLessonSelection}
              >
                <option value="" disabled={requiresLessonSelection}>
                  {requiresLessonSelection
                    ? 'レッスンを選択してください'
                    : 'レッスンを選択しない（後で設定）'}
                </option>
                {selectedChapter.lessons.map((lesson, index) => (
                  <option key={lesson.id} value={lesson.id} disabled={!!lesson.videoId}>
                    {index + 1}. {lesson.title}
                    {lesson.videoId ? '（動画あり）' : ''}
                  </option>
                ))}
              </Select>
            </FormRow>
          ) : null}
          {selectedLesson ? (
            <div className="rounded-md border border-dashed border-foreground/10 bg-foreground/[0.03] p-3 text-xs text-foreground/70">
              <div>
                登録先: <span className="font-medium text-foreground">{selectedCourse?.title}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {selectedChapterIndex >= 0 ? (
                  <span className="rounded bg-foreground/10 px-2 py-0.5 text-[11px] text-foreground/70">
                    モジュール {selectedChapterIndex + 1}
                  </span>
                ) : null}
                <span className="text-foreground/80">
                  {selectedChapter?.title}
                  {selectedLessonIndex >= 0 ? ` → ${selectedLessonIndex + 1}.` : ' → '}
                  {selectedLesson.title}
                </span>
              </div>
            </div>
          ) : requiresLessonSelection ? (
            <div className="rounded-md border border-dashed border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700">
              このコースには動画未割当のレッスンがあります。アップロード前にレッスンを選択してください。
            </div>
          ) : null}
          <FormRow id="upload-title" label="タイトル" required>
            <Input
              id="upload-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="例: レッスン1 - 導入"
              required
            />
          </FormRow>
          <FormRow id="upload-video-url" label="動画URL" required description="BunnyNet などでホストしている動画の URL">
            <Input
              id="upload-video-url"
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
              placeholder="例: https://example.b-cdn.net/abcd1234/index.m3u8"
              required
            />
          </FormRow>
          <FormRow
            id="upload-video-id"
            label="動画ID"
            description="必要であれば動画プロバイダーの ID（例: Bunny の GUID）を入力してください。未入力でも問題ありません。"
          >
            <Input
              id="upload-video-id"
              value={videoId}
              onChange={(event) => setVideoId(event.target.value)}
              placeholder="例: Bunny の GUID"
            />
          </FormRow>
          <div>
            <Button type="submit" disabled={uploading}>
              {uploading ? '登録中...' : '登録'}
            </Button>
          </div>
          {message ? <div className="text-sm text-foreground/70">{message}</div> : null}
        </form>

        {selectedCourse ? (
          <div className="mt-6 rounded-lg border border-dashed border-foreground/20 p-4">
            <h3 className="text-sm font-semibold text-foreground/80">コース構成プレビュー</h3>
            {selectedCourse.chapters.length === 0 ? (
              <p className="mt-2 text-xs text-foreground/60">
                このコースには章・レッスンがまだ設定されていません。コース管理から先に作成してください。
              </p>
            ) : (
              <div className="mt-3 space-y-3 text-sm">
                {selectedCourse.chapters.map((chapter, chapterIndex) => (
                  <div
                    key={chapter.id}
                    className="rounded border border-foreground/10 bg-foreground/[0.015] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium">
                        {chapterIndex + 1}. {chapter.title}
                      </div>
                      {chapter.id === chapterId ? (
                        <span className="rounded bg-foreground/10 px-2 py-0.5 text-xs text-foreground/70">
                          選択中
                        </span>
                      ) : null}
                    </div>
                    <ol className="mt-2 space-y-1 pl-4 text-xs text-foreground/70">
                      {chapter.lessons.length === 0 ? (
                        <li className="list-disc">レッスンが未作成です。</li>
                      ) : (
                        chapter.lessons.map((lesson, lessonIndex) => (
                          <li
                            key={lesson.id}
                            className="list-decimal marker:text-foreground/40 flex items-center justify-between"
                          >
                            <span
                              className={lesson.id === lessonId ? 'font-medium text-foreground' : ''}
                            >
                              {lessonIndex + 1}. {lesson.title}
                            </span>
                            <span
                              className={
                                lesson.videoId
                                  ? 'ml-2 rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-600'
                                  : 'ml-2 rounded bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-600'
                              }
                            >
                              {lesson.videoId ? '動画あり' : '未割当'}
                            </span>
                          </li>
                        ))
                      )}
                    </ol>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

      </section>

      <section className="space-y-4 rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">動画一覧</h2>
            <p className="text-xs text-foreground/60">コース別に動画を確認し、必要に応じて削除できます。</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filterCourseId}
              onChange={(event) => setFilterCourseId(event.target.value)}
              className="w-48"
            >
              <option value="">すべてのコース</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </Select>
            <Input
              placeholder="タイトル・プロバイダーを検索"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-48"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded border border-token bg-[var(--color-surface)]">
          <table className="min-w-full divide-y divide-[var(--color-border)] text-sm">
            <thead className="bg-[color-mix(in_oklab,var(--color-surface)_96%,transparent)]">
              <tr className="text-left text-xs uppercase tracking-wide text-foreground/60">
                <th className="px-4 py-3">タイトル</th>
                <th className="px-4 py-3">コース</th>
                <th className="px-4 py-3">プロバイダー</th>
                <th className="px-4 py-3">作成日</th>
                <th className="px-4 py-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredVideos.map((video) => (
                <tr key={video.id}>
                  <td className="px-4 py-3 font-medium text-foreground">
                    <div>{video.title}</div>
                    <div className="text-xs text-foreground/60 break-all">{video.fileUrl}</div>
                  </td>
                  <td className="px-4 py-3 text-foreground/70">
                    {video.courseTitle ? (
                      <span>
                        {video.courseTitle}
                        {video.courseSlug ? ` / ${video.courseSlug}` : ''}
                      </span>
                    ) : (
                      <span className="text-xs text-red-400">未紐付け</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-foreground/70">
                    {video.provider ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-foreground/70">{formatDate(video.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setPreviewVideo(video)}
                      >
                        プレビュー
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:text-red-400"
                        onClick={() => handleDelete(video.id)}
                      >
                        削除
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredVideos.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-sm text-foreground/60" colSpan={5}>
                    条件に一致する動画がありません。
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {previewVideo ? (
        <section className="space-y-3 rounded-lg border border-token bg-[var(--color-surface)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold">プレビュー: {previewVideo.title}</h3>
              <p className="text-xs text-foreground/60">
                {previewVideo.courseTitle ?? '未紐付け'} / {previewVideo.provider ?? 'プロバイダー不明'}
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setPreviewVideo(null)}>
              閉じる
            </Button>
          </div>
          {isHls(previewVideo.fileUrl) ? (
            <div className="aspect-video w-full overflow-hidden rounded bg-black/80">
              <HlsPlayer src={previewVideo.fileUrl} className="h-full w-full" />
            </div>
          ) : (
            <div className="text-sm text-foreground/70">
              プレビューを利用できません。URL:{' '}
              <a className="underline" href={previewVideo.fileUrl} target="_blank" rel="noreferrer">
                {previewVideo.fileUrl}
              </a>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
