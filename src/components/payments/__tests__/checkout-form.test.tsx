import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { Plan } from '@/types/payment';
import { CheckoutForm } from '../checkout-form';

describe('CheckoutForm', () => {
  const originalFetch = global.fetch;
  const originalLocation = window.location;

  beforeEach(() => {
    global.fetch = jest.fn();
    delete (window as any).location;
    (window as any).location = { href: '' };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    window.location = originalLocation;
    jest.resetAllMocks();
  });

  const basePlan: Plan = {
    id: 'plan_full_access',
    name: 'フルアクセスプラン',
    description: '全コースを受講できます。',
    priceJpy: 39800,
    status: 'published',
    defaultInstallments: 1,
    featured: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    installments: [
      {
        id: 'inst_one',
        planId: 'plan_full_access',
        installments: 1,
        surchargeJpy: 0,
        stripePriceId: 'price_full_access_1pay',
        notes: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'inst_three',
        planId: 'plan_full_access',
        installments: 3,
        surchargeJpy: 1500,
        stripePriceId: 'price_full_access_3pay',
        notes: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    courseIds: ['course_a'],
    consultationIds: [],
  };

  it('renders plan cards and summary', () => {
    render(<CheckoutForm plans={[basePlan]} />);

    expect(screen.getAllByText('フルアクセスプラン').length).toBeGreaterThan(0);
    expect(screen.getByText('全コースを受講できます。')).toBeInTheDocument();
    expect(screen.getAllByText(/39,800/).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'カード決済へ進む' })).toBeEnabled();
  });

  it('submits card payment and redirects to Stripe checkout URL', async () => {
    const checkoutUrl = 'https://stripe.example.com/session_123';
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        orderId: 'ord_123',
        paymentMethod: 'card',
        checkoutUrl,
        sessionId: 'cs_test_123',
        amountJpy: 39800,
        installments: 1,
      }),
    });

    render(<CheckoutForm plans={[basePlan]} />);

    fireEvent.change(screen.getByLabelText('氏名'), { target: { value: '田中 太郎' } });
    fireEvent.change(screen.getByLabelText('メールアドレス'), { target: { value: 'tanaka@example.com' } });
    fireEvent.change(screen.getByLabelText('パスワード'), { target: { value: 'password123' } });

    fireEvent.submit(screen.getByRole('button', { name: 'カード決済へ進む' }).closest('form')!);

    await waitFor(() => {
      expect(window.location.href).toBe(checkoutUrl);
    });

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/payment/create-session',
      expect.objectContaining({
        method: 'POST',
      }),
    );
  });

  it('handles bank transfer response and shows instructions', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        orderId: 'ord_bank_1',
        paymentMethod: 'bank_transfer',
        planName: 'フルアクセスプラン',
        amountJpy: 41300,
        instructions: '銀行名: テスト銀行',
      }),
    });

    render(<CheckoutForm plans={[basePlan]} />);

    fireEvent.change(screen.getByLabelText('氏名'), { target: { value: '山田 花子' } });
    fireEvent.change(screen.getByLabelText('メールアドレス'), { target: { value: 'yamada@example.com' } });
    fireEvent.change(screen.getByLabelText('パスワード'), { target: { value: 'password123' } });

    fireEvent.click(screen.getByRole('radio', { name: '銀行振込' }));
    fireEvent.submit(screen.getByRole('button', { name: '銀行振込の案内を表示' }).closest('form')!);

    expect(global.fetch).toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.getByText('銀行振込のご案内')).toBeInTheDocument();
    });
    expect(screen.getByText(/銀行名: テスト銀行/)).toBeInTheDocument();
  });

  it('disables submission when plan has no installments configured', () => {
    const planWithoutInstallments: Plan = {
      ...basePlan,
      installments: [],
    };

    render(<CheckoutForm plans={[planWithoutInstallments]} />);

    expect(
      screen.getByText(
        '選択したプランには分割オプションが設定されていません。管理画面から Stripe Price ID を設定してください。',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'カード決済へ進む' })).toBeDisabled();
  });
});
