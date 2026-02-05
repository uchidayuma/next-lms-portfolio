import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Select } from '../select';

describe('Select', () => {
  it('renders provided options', () => {
    render(
      <Select aria-label="plan">
        <option value="basic">Basic</option>
        <option value="pro">Pro</option>
      </Select>,
    );

    const select = screen.getByLabelText('plan');
    expect(select).toBeInTheDocument();
    expect(select).toHaveDisplayValue('Basic');
  });

  it('forwards ref to select element', () => {
    const ref = createRef<HTMLSelectElement>();
    render(
      <Select ref={ref} aria-label="tier">
        <option value="one">One</option>
      </Select>,
    );

    const select = screen.getByLabelText('tier');
    expect(ref.current).toBe(select);
  });

  it('applies invalid styling when invalid is true', () => {
    render(
      <Select invalid aria-label="invalid-select">
        <option value="one">One</option>
      </Select>,
    );

    const select = screen.getByLabelText('invalid-select');
    expect(select).toHaveClass('ring-red-500/50');
  });
});
