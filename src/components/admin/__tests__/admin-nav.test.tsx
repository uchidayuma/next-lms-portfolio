import { render, screen } from '@testing-library/react';
import AdminNav from '../admin-nav';

// Mocking next/navigation
jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
}));

import { usePathname } from 'next/navigation';

describe('AdminNav', () => {
  const mockUsePathname = usePathname as jest.Mock;

  it('renders all navigation links', () => {
    mockUsePathname.mockImplementation(() => '/admin');
    render(<AdminNav />);

    expect(screen.getByRole('link', { name: 'ダッシュボード' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'コース' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '受講管理' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ユーザー' })).toBeInTheDocument();
  });

  it('applies active styles to the link matching the current pathname', () => {
    mockUsePathname.mockImplementation(() => '/admin/courses');
    render(<AdminNav />);

    const activeLink = screen.getByRole('link', { name: 'コース' });
    const anotherActiveLink = screen.getByRole('link', { name: 'ダッシュボード' }); // This is also active
    const inactiveLink = screen.getByRole('link', { name: 'ユーザー' }); // This should be inactive

    expect(activeLink).toHaveClass('bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] text-foreground');
    expect(anotherActiveLink).toHaveClass('bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] text-foreground');
    expect(inactiveLink).toHaveClass('text-foreground/70 hover:bg-white/5 hover:text-foreground');
  });
});
