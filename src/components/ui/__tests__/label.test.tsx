import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Label } from '../label';

describe('Label', () => {
  it('renders with default styling', () => {
    render(<Label htmlFor="field">Field</Label>);

    const label = screen.getByText('Field');
    expect(label).toHaveClass('text-sm', 'font-medium');
    expect(label).toHaveAttribute('for', 'field');
  });

  it('forwards ref to label element', () => {
    const ref = createRef<HTMLLabelElement>();
    render(
      <Label ref={ref} htmlFor="name">
        Name
      </Label>,
    );

    const label = screen.getByText('Name');
    expect(ref.current).toBe(label);
  });
});
