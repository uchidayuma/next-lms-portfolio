import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../button';

describe('Button', () => {
  it('renders with default styles and responds to clicks', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);

    const button = screen.getByRole('button', { name: 'Click me' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('inline-flex', 'items-center', 'justify-center');
    expect(button).toHaveClass('h-10', 'px-4', 'text-sm');

    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('applies variant and size specific classes', () => {
    render(
      <Button variant="ghost" size="sm">
        Ghost
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Ghost' });
    expect(button).toHaveClass('bg-transparent');
    expect(button).toHaveClass('h-8', 'px-3', 'text-xs');
  });

  it('renders child element when using asChild', () => {
    render(
      <Button asChild>
        <a href="/next">Next link</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'Next link' });
    expect(link).toHaveAttribute('href', '/next');
    expect(link).toHaveClass('inline-flex', 'items-center', 'justify-center');
  });
});
