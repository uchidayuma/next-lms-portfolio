import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CoursesClient, { AdminCourseSummary } from '../courses-client';

const mockInitialCourses: AdminCourseSummary[] = [
  {
    id: '1',
    slug: 'nextjs-practice',
    title: 'Next.js 実践講座',
    description: 'Next.js を使った実践的なウェブアプリケーション開発',
    videoCount: 10,
    updatedAt: '2025-10-11T10:00:00Z',
  },
  {
    id: '2',
    slug: 'react-basics',
    title: 'React 基礎',
    description: 'React の基本的な使い方を学ぶ',
    videoCount: 5,
    updatedAt: '2025-10-10T10:00:00Z',
  },
];

// Mocking fetch
global.fetch = jest.fn();

describe('CoursesClient', () => {
  beforeEach(() => {
    (fetch as jest.Mock).mockClear();
  });

  describe('Initial Rendering', () => {
    it('renders initial courses and stats correctly', () => {
      render(<CoursesClient initialCourses={mockInitialCourses} />);

      // Stats
      expect(screen.getByText('登録済みコース').nextElementSibling).toHaveTextContent('2');
      expect(screen.getByText('検索結果').nextElementSibling).toHaveTextContent('2');
      expect(screen.getByText('合計動画数').nextElementSibling).toHaveTextContent('15');
      expect(screen.getByText('最終更新').nextElementSibling).toHaveTextContent('2025/10/11');

      // Course list
      expect(screen.getByText('Next.js 実践講座')).toBeInTheDocument();
      expect(screen.getByText('React 基礎')).toBeInTheDocument();
    });
  });

  describe('Search functionality', () => {
    it('filters courses based on search keyword', () => {
      render(<CoursesClient initialCourses={mockInitialCourses} />);

      const searchInput = screen.getByPlaceholderText('コース名・スラッグで検索');
      fireEvent.change(searchInput, { target: { value: 'Next.js' } });

      expect(screen.getByText('Next.js 実践講座')).toBeInTheDocument();
      expect(screen.queryByText('React 基礎')).not.toBeInTheDocument();

      // Stats should update
      expect(screen.getByText('検索結果').nextElementSibling).toHaveTextContent('1');
    });

    it('shows a message when no courses match the search', () => {
      render(<CoursesClient initialCourses={mockInitialCourses} />);

      const searchInput = screen.getByPlaceholderText('コース名・スラッグで検索');
      fireEvent.change(searchInput, { target: { value: 'NonExistentCourse' } });

      expect(screen.getByText('該当するコースが見つかりませんでした。')).toBeInTheDocument();
    });
  });

  describe('Course Creation', () => {
    it('allows typing in the form and submits the data', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({ 
        ok: true, 
        json: async () => ({ course: { id: '3', title: 'New Course', slug: 'new-course', description: 'A new course' } })
      });

      render(<CoursesClient initialCourses={mockInitialCourses} />);

      fireEvent.change(screen.getByPlaceholderText('例: Next.js 実践講座'), { target: { value: 'New Course' } });
      fireEvent.change(screen.getByPlaceholderText('nextjs-practice'), { target: { value: 'new-course' } });
      fireEvent.change(screen.getByPlaceholderText('コースの概要を入力してください'), { target: { value: 'A new course' } });

      fireEvent.click(screen.getByRole('button', { name: 'コースを作成' }));

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'New Course', slug: 'new-course', description: 'A new course' })
        });
      });

      await waitFor(() => {
        expect(screen.getByText('New Course')).toBeInTheDocument();
      });

      // Form should be reset
      expect(screen.getByPlaceholderText('例: Next.js 実践講座')).toHaveValue('');
    });

    it('shows an error message on creation failure', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({ 
        ok: false, 
        json: async () => ({ error: 'Creation failed' })
      });

      render(<CoursesClient initialCourses={mockInitialCourses} />);

      fireEvent.change(screen.getByPlaceholderText('例: Next.js 実践講座'), { target: { value: 'Test' } });
      fireEvent.change(screen.getByPlaceholderText('nextjs-practice'), { target: { value: 'test' } });

      fireEvent.click(screen.getByRole('button', { name: 'コースを作成' }));

      await waitFor(() => {
        expect(screen.getByText('Creation failed')).toBeInTheDocument();
      });
    });
  });

  describe('Refresh functionality', () => {
    it('refreshes the course list when the refresh button is clicked', async () => {
      const refreshedCourses: AdminCourseSummary[] = [
        { id: '3', slug: 'refreshed', title: 'Refreshed Course', videoCount: 1, updatedAt: '2025-10-12T10:00:00Z' },
      ];
      (fetch as jest.Mock).mockResolvedValueOnce({ 
        ok: true, 
        json: async () => ({ courses: refreshedCourses })
      });

      render(<CoursesClient initialCourses={mockInitialCourses} />);

      // Ensure initial state
      expect(screen.getByText('Next.js 実践講座')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '再読み込み' }));

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/courses', { cache: 'no-store' });
      });

      await waitFor(() => {
        expect(screen.getByText('Refreshed Course')).toBeInTheDocument();
        expect(screen.queryByText('Next.js 実践講座')).not.toBeInTheDocument();
      });
    });
  });
});
