import React from 'react';
import { render, screen } from '@testing-library/react';
import Footer from '../footer';

jest.mock('next/link', () => {
  return React.forwardRef(({ children, href, ...props }: any, ref) => (
    <a ref={ref} href={typeof href === 'string' ? href : href?.pathname ?? ''} {...props}>
      {children}
    </a>
  ));
});

describe('Footer', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2024-04-01T00:00:00Z'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('renders copyright text with current year', () => {
    render(<Footer />);
    expect(screen.getByText('© 2024 NextLms. すべての権利を保有しています。')).toBeInTheDocument();
  });

  it('renders navigation links', () => {
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'プライバシー' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: '利用規約' })).toHaveAttribute('href', '/terms');
  });
});
