import React from 'react';
import { render, screen } from '@testing-library/react';
import { Link } from '../link';

jest.mock('next/link', () => {
  return React.forwardRef(({ children, href, ...props }: any, ref) => (
    <a ref={ref} href={typeof href === 'string' ? href : href?.pathname ?? ''} {...props}>
      {children}
    </a>
  ));
});

describe('Link', () => {
  it('renders an anchor element with underline by default', () => {
    render(<Link href="/privacy">Privacy</Link>);

    const link = screen.getByRole('link', { name: 'Privacy' });
    expect(link).toHaveAttribute('href', '/privacy');
    expect(link).toHaveClass('underline');
  });

  it('can disable underline styling', () => {
    render(
      <Link href="/terms" underline={false}>
        Terms
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'Terms' });
    expect(link).toHaveAttribute('href', '/terms');
    expect(link).not.toHaveClass('underline');
  });
});
