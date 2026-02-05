import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Input } from '../input';

describe('Input', () => {
  it('forwards ref to the underlying input element', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} placeholder="name" />);

    const input = screen.getByPlaceholderText('name');
    expect(ref.current).toBe(input);
  });

  it('applies invalid styles when invalid prop is true', () => {
    render(<Input invalid aria-label="invalid-input" />);

    const input = screen.getByLabelText('invalid-input');
    expect(input).toHaveClass('ring-red-500/50');
  });
});
