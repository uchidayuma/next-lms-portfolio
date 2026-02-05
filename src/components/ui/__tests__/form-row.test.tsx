import { render, screen } from '@testing-library/react';
import FormRow from '../form-row';

describe('FormRow', () => {
  it('renders label, children, and description', () => {
    render(
      <FormRow id="email" label="Email" description="We will not spam you.">
        <input id="email" />
      </FormRow>,
    );

    expect(screen.getByText('Email')).toHaveAttribute('for', 'email');
    expect(screen.getByText('We will not spam you.')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('shows required indicator when required flag is set', () => {
    render(
      <FormRow id="name" label="Name" required>
        <input id="name" />
      </FormRow>,
    );

    expect(screen.getByText('*')).toHaveClass('text-red-600');
  });

  it('prioritizes error message over description', () => {
    render(
      <FormRow id="name" label="Name" description="Helpful text" error="Error text">
        <input id="name" />
      </FormRow>,
    );

    expect(screen.getByText('Error text')).toBeInTheDocument();
    expect(screen.queryByText('Helpful text')).not.toBeInTheDocument();
  });
});
