import { render } from '@testing-library/react';
import { Skeleton } from '../skeleton';

describe('Skeleton', () => {
  it('renders with base classes and custom class names', () => {
    const { container } = render(<Skeleton className="h-4 w-32" />);

    const element = container.firstElementChild;
    expect(element).toHaveClass('animate-pulse');
    expect(element).toHaveClass('h-4', 'w-32');
  });
});
