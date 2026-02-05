import { render, screen } from '@testing-library/react';
import Container from '../container';

describe('Container', () => {
  it('wraps children and applies layout classes', () => {
    render(
      <Container>
        <span>content</span>
      </Container>,
    );

    const child = screen.getByText('content');
    expect(child.parentElement).toHaveClass('mx-auto', 'max-w-6xl', 'px-4');
  });

  it('merges custom class names', () => {
    render(
      <Container className="bg-red-500">
        <span>custom</span>
      </Container>,
    );

    const wrapper = screen.getByText('custom').parentElement;
    expect(wrapper).toHaveClass('bg-red-500');
  });
});
