import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Radio, RadioGroup } from '../radio';

describe('Radio', () => {
  it('allows selecting a radio option', () => {
    render(
      <RadioGroup>
        <label>
          <Radio name="plan" value="basic" defaultChecked />
          Basic
        </label>
        <label>
          <Radio name="plan" value="pro" />
          Pro
        </label>
      </RadioGroup>,
    );

    const basic = screen.getByDisplayValue('basic');
    const pro = screen.getByDisplayValue('pro');

    expect(basic).toBeChecked();
    fireEvent.click(pro);
    expect(pro).toBeChecked();
    expect(basic).not.toBeChecked();
  });

  it('forwards ref correctly', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Radio ref={ref} name="tier" value="one" aria-label="tier-radio" />);

    const radio = screen.getByLabelText('tier-radio');
    expect(ref.current).toBe(radio);
  });

  it('applies invalid styling when invalid', () => {
    render(<Radio invalid name="invalid" value="invalid" aria-label="invalid-radio" />);

    const radio = screen.getByLabelText('invalid-radio');
    expect(radio).toHaveClass('ring-2', 'ring-red-500/50');
  });
});
