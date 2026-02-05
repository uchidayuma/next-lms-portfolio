import { render, screen, fireEvent } from '@testing-library/react';
import CtaGetStarted from '../cta-get-started';

describe('CtaGetStarted', () => {
  const originalAlert = window.alert;

  beforeEach(() => {
    window.alert = jest.fn();
  });

  afterEach(() => {
    window.alert = originalAlert;
  });

  it('renders a primary button labeled 今すぐ始める', () => {
    render(<CtaGetStarted />);
    const button = screen.getByRole('button', { name: '今すぐ始める' });
    expect(button).toBeInTheDocument();
  });

  it('calls alert when clicked', () => {
    render(<CtaGetStarted />);
    const button = screen.getByRole('button', { name: '今すぐ始める' });

    fireEvent.click(button);

    expect(window.alert).toHaveBeenCalledWith('NextLmsへようこそ！');
  });
});
