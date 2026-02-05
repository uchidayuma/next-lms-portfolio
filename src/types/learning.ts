export type Chapter = {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  lessons?: Lesson[];
};

export type LessonAttachment = {
  id: string;
  lessonId: string;
  fileName: string;
  url: string;
  createdAt: string;
};

export type Lesson = {
  id:string;
  chapterId: string;
  title: string;
  description?: string | null;
  contentType: 'video' | 'text' | 'quiz' | 'document';
  contentUrl?: string | null;
  duration?: number | null;
  orderIndex: number;
  isFree?: boolean;
  videoId?: string | null;
  progress?: LessonProgress;
  objectives?: LearningObjective[];
  attachments?: LessonAttachment[];
};

export type LearningObjective = {
  id: string;
  lessonId: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  completed?: boolean;
};

export type LessonProgress = {
  status: 'not_started' | 'in_progress' | 'completed';
  lastPosition: number;
  completedAt?: string | null;
  updatedAt?: string | null;
};
