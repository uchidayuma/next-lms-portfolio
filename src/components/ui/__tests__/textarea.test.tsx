import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Textarea } from '../textarea';

describe('Textarea', () => {
  it('renders with default number of rows', () => {
    render(<Textarea aria-label="comments" />);

    const textarea = screen.getByLabelText('comments');
    expect(textarea).toHaveAttribute('rows', '4');
  });

  it('forwards ref correctly', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="notes" />);

    const textarea = screen.getByLabelText('notes');
    expect(ref.current).toBe(textarea);
  });

  it('adds invalid styles when invalid prop is set', () => {
    render(<Textarea invalid aria-label="invalid-textarea" />);

    const textarea = screen.getByLabelText('invalid-textarea');
    expect(textarea).toHaveClass('ring-red-500/50');
  });
});
