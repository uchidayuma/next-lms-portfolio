import type { Chapter } from './learning';

export type Video = {
  id: string;
  title: string;
  fileUrl: string; // HLS/iframe/mp4 URL
  provider?: 'bunny' | 'supabase' | 'local' | 'mock';
  providerId?: string | null; // e.g., Bunny GUID
  sortOrder?: number;
  isFree?: boolean;
  lessonId?: string | null;
  lessonDescription?: string | null;
  objectivesTotal?: number;
  objectivesCompleted?: number;
  createdAt: string;
};

export type Course = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  sortOrder?: number;
  createdAt: string;
  updatedAt: string;
  videos: Video[];
  chapters?: Chapter[];
  objectiveStats?: {
    total: number;
    completed: number;
  };
};
