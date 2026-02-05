import { render, screen } from '@testing-library/react';
import Logo from '../logo';

describe('Logo', () => {
  it('renders the logo with the correct text and link', () => {
    render(<Logo />);

    const link = screen.getByRole('link', { name: /NextLms/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/');

    const logoText = screen.getByText('NextLms');
    expect(logoText).toBeInTheDocument();

    const initial = screen.getByText('A');
    expect(initial).toBeInTheDocument();
  });
});
