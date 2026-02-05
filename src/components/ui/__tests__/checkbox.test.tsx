import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Checkbox } from '../checkbox';

describe('Checkbox', () => {
  it('toggles checked state when clicked', () => {
    render(<Checkbox aria-label="accept" defaultChecked={false} />);

    const checkbox = screen.getByLabelText('accept');
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });

  it('forwards ref to input element', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Checkbox ref={ref} aria-label="ref-checkbox" />);

    const checkbox = screen.getByLabelText('ref-checkbox');
    expect(ref.current).toBe(checkbox);
  });

  it('applies invalid styling when invalid', () => {
    render(<Checkbox invalid aria-label="invalid-checkbox" />);

    const checkbox = screen.getByLabelText('invalid-checkbox');
    expect(checkbox).toHaveClass('ring-2', 'ring-red-500/50');
  });
});
