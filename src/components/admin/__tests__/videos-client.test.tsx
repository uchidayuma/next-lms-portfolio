import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import VideosClient, { AdminVideoSummary, AdminCourseOption } from '../videos-client';

// Mock HlsPlayer component
jest.mock('@/components/video/hls-player', () => () => <div data-testid="hls-player-mock">Mock HLS Player</div>);

const mockInitialCourses: AdminCourseOption[] = [
  {
    id: '1',
    title: 'Next.js 講座',
    slug: 'nextjs',
    chapters: [
      {
        id: 'c1',
        title: 'イントロダクション',
        orderIndex: 0,
        lessons: [
          { id: 'l1', title: 'はじめに', orderIndex: 0, videoId: 'v1' },
          { id: 'l2', title: 'セットアップ', orderIndex: 1, videoId: null },
          { id: 'l4', title: '応用編', orderIndex: 2, videoId: 'v3' },
        ],
      },
    ],
  },
  {
    id: '2',
    title: 'React 講座',
    slug: 'react',
    chapters: [
      {
        id: 'c2',
        title: 'Basics',
        orderIndex: 0,
        lessons: [
          { id: 'l3', title: 'React とは', orderIndex: 0, videoId: 'v2' },
        ],
      },
    ],
  },
];

const mockInitialVideos: AdminVideoSummary[] = [
  {
    id: 'v1',
    title: 'Next.js Intro',
    fileUrl: 'https://example.com/next.m3u8',
    courseId: '1',
    courseTitle: 'Next.js 講座',
    provider: 'bunny',
    createdAt: '2025-10-11T10:00:00Z',
  },
  {
    id: 'v2',
    title: 'React Intro',
    fileUrl: 'https://example.com/react.mp4',
    courseId: '2',
    courseTitle: 'React 講座',
    provider: 'local',
    createdAt: '2025-10-10T10:00:00Z',
  },
  {
    id: 'v3',
    title: 'Next.js Advanced',
    fileUrl: 'https://example.com/next-adv.m3u8',
    courseId: '1',
    courseTitle: 'Next.js 講座',
    provider: 'bunny',
    createdAt: '2025-10-12T10:00:00Z',
  },
];

global.fetch = jest.fn();
window.confirm = jest.fn();

describe('VideosClient', () => {
  beforeEach(() => {
    (fetch as jest.Mock).mockClear();
    (window.confirm as jest.Mock).mockClear();
  });

  describe('Initial Rendering and Stats', () => {
    it('renders initial videos and stats correctly', () => {
      render(<VideosClient initialCourses={mockInitialCourses} initialVideos={mockInitialVideos} />);

      // Stats
      expect(screen.getByText('登録済み動画').nextElementSibling).toHaveTextContent('3');
      expect(screen.getByText('HLS 配信').nextElementSibling).toHaveTextContent('2');
      expect(screen.getByText('Bunny').nextElementSibling).toHaveTextContent('2');
      expect(screen.getByText('最終更新').nextElementSibling).toHaveTextContent(new Date('2025-10-11T10:00:00Z').toLocaleString('ja-JP'));

      // Video list
      expect(screen.getByText('Next.js Intro')).toBeInTheDocument();
      expect(screen.getByText('React Intro')).toBeInTheDocument();
      expect(screen.getByText('Next.js Advanced')).toBeInTheDocument();
    });
  });

  describe('Filtering and Searching', () => {
    it('filters videos by course', () => {
      render(<VideosClient initialCourses={mockInitialCourses} initialVideos={mockInitialVideos} />);
      
      const courseSelect = screen.getAllByRole('combobox')[1]; // The select for filtering
      fireEvent.change(courseSelect, { target: { value: '2' } }); // Filter by React 講座

      expect(screen.queryByText('Next.js Intro')).not.toBeInTheDocument();
      expect(screen.getByText('React Intro')).toBeInTheDocument();
      expect(screen.queryByText('Next.js Advanced')).not.toBeInTheDocument();
    });

    it('filters videos by search keyword', () => {
      render(<VideosClient initialCourses={mockInitialCourses} initialVideos={mockInitialVideos} />);

      const searchInput = screen.getByPlaceholderText('タイトル・プロバイダーを検索');
      fireEvent.change(searchInput, { target: { value: 'Advanced' } });

      expect(screen.queryByText('Next.js Intro')).not.toBeInTheDocument();
      expect(screen.queryByText('React Intro')).not.toBeInTheDocument();
      expect(screen.getByText('Next.js Advanced')).toBeInTheDocument();
    });

    it('shows a message when no videos match', () => {
      render(<VideosClient initialCourses={mockInitialCourses} initialVideos={mockInitialVideos} />);

      const searchInput = screen.getByPlaceholderText('タイトル・プロバイダーを検索');
      fireEvent.change(searchInput, { target: { value: 'NonExistentVideo' } });

      expect(screen.getByText('条件に一致する動画がありません。')).toBeInTheDocument();
    });
  });

  describe('Video registration', () => {
    it('registers an external video and adds it to the list', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          video: {
            id: 'v4',
            title: 'New Video',
            fileUrl: 'https://new.video/url.m3u8',
            provider: 'bunny',
            providerId: 'new-id',
            isFree: false,
            sortOrder: 0,
            createdAt: '2025-10-12T12:00:00Z',
          },
          lessonId: 'l2',
        }),
      });

      render(<VideosClient initialCourses={mockInitialCourses} initialVideos={mockInitialVideos} />);

      fireEvent.change(screen.getByLabelText(/コース/), { target: { value: '1' } });
      fireEvent.change(screen.getByLabelText(/レッスン/), { target: { value: 'l2' } });
      fireEvent.change(screen.getByPlaceholderText('例: レッスン1 - 導入'), { target: { value: 'New Video' } });
      fireEvent.change(screen.getByLabelText('動画URL'), {
        target: { value: 'https://new.video/url.m3u8' },
      });
      fireEvent.change(screen.getByLabelText('動画ID'), {
        target: { value: 'new-id' },
      });

      fireEvent.click(screen.getByRole('button', { name: '登録' }));

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/videos', expect.any(Object));
      });

      const attachCall = (fetch as jest.Mock).mock.calls.find(([url]) => url === '/api/videos');
      expect(attachCall).toBeTruthy();
      const attachBody = JSON.parse((attachCall?.[1] as RequestInit).body as string);
      expect(attachBody.lessonId).toBe('l2');
      expect(attachBody.fileUrl).toBe('https://new.video/url.m3u8');
      expect(attachBody.providerId).toBe('new-id');

      await waitFor(() => {
        expect(screen.getByText('動画情報を登録し、コースに紐付けました。')).toBeInTheDocument();
        expect(screen.getByText('New Video')).toBeInTheDocument();
      });
    });
  });

  describe('Video Deletion', () => {
    it('deletes a video after confirmation', async () => {
      (window.confirm as jest.Mock).mockReturnValue(true);
      (fetch as jest.Mock).mockResolvedValueOnce({ ok: true });

      render(<VideosClient initialCourses={mockInitialCourses} initialVideos={mockInitialVideos} />);

      const deleteButtons = screen.getAllByRole('button', { name: '削除' });
      fireEvent.click(deleteButtons[0]);

      expect(window.confirm).toHaveBeenCalledWith('この動画を削除しますか？');

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/videos/v1', { method: 'DELETE' });
      });

      await waitFor(() => {
        expect(screen.getByText('動画を削除しました。')).toBeInTheDocument();
        expect(screen.queryByText('Next.js Intro')).not.toBeInTheDocument();
      });
    });
  });

  describe('Video Preview', () => {
    it('shows and hides the preview section', () => {
      render(<VideosClient initialCourses={mockInitialCourses} initialVideos={mockInitialVideos} />);

      // Show preview
      const previewButtons = screen.getAllByRole('button', { name: 'プレビュー' });
      fireEvent.click(previewButtons[0]);

      expect(screen.getByText('プレビュー: Next.js Intro')).toBeInTheDocument();
      expect(screen.getByTestId('hls-player-mock')).toBeInTheDocument();

      // Hide preview
      fireEvent.click(screen.getByRole('button', { name: '閉じる' }));
      expect(screen.queryByText('プレビュー: Next.js Intro')).not.toBeInTheDocument();
    });
  });
});
