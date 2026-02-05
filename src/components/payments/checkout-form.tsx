'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Plan } from '@/types/payment';
import { Button } from '../ui/button';
import FormRow from '../ui/form-row';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { cn } from '@/lib/utils';

type CheckoutFormProps = {
  plans: Plan[];
};

type BankTransferResult = {
  orderId: string;
  planName: string;
  amountJpy: number;
  instructions: string;
};

const currencyFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0,
});

export function CheckoutForm({ plans }: CheckoutFormProps) {
  const [selectedPlanId, setSelectedPlanId] = useState(() => plans[0]?.id ?? '');
  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === selectedPlanId),
    [plans, selectedPlanId],
  );

  const [selectedInstallments, setSelectedInstallments] = useState<number>(
    selectedPlan?.defaultInstallments ?? selectedPlan?.installments?.[0]?.installments ?? 1,
  );
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bank_transfer'>('card');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bankResult, setBankResult] = useState<BankTransferResult | null>(null);

  useEffect(() => {
    if (!selectedPlan) return;
    const preferred =
      selectedPlan.installments?.find((opt) => opt.installments === selectedPlan.defaultInstallments)?.installments ??
      selectedPlan.installments?.[0]?.installments ??
      1;
    setSelectedInstallments(preferred);
  }, [selectedPlan]);

  if (plans.length === 0) {
    return (
      <div className="rounded border border-dashed border-token p-6 text-center text-sm text-foreground/60">
        現在購入可能なプランがありません。公開設定済みのプランが表示されます。
      </div>
    );
  }

  const installmentOptions = selectedPlan?.installments ?? [];
  const hasInstallments = installmentOptions.length > 0;
  const selectedInstallmentOption = installmentOptions.find((opt) => opt.installments === selectedInstallments);
  const payableAmount =
    (selectedPlan?.priceJpy ?? 0) + (selectedInstallmentOption?.surchargeJpy ?? 0);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPlan) return;
    setSubmitting(true);
    setError(null);
    setBankResult(null);

    try {
      const response = await fetch('/api/payment/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlan.id,
          installments: selectedInstallments,
          paymentMethod,
          customer: {
            name,
            email,
            password,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || '決済の開始に失敗しました。');
      }

      if (paymentMethod === 'card') {
        window.location.href = data.checkoutUrl;
        return;
      }

      setBankResult({
        orderId: data.orderId,
        planName: data.planName,
        amountJpy: data.amountJpy,
        instructions: data.instructions,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '決済の開始に失敗しました。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
      <section className="space-y-6">
        <h2 className="text-xl font-semibold">プランを選択</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => {
            const defaultInstallment =
              plan.installments?.find((opt) => opt.installments === plan.defaultInstallments) ??
              plan.installments?.[0];
            const price =
              (plan.priceJpy ?? 0) + (defaultInstallment?.surchargeJpy ?? 0);
            const isSelected = plan.id === selectedPlanId;
            return (
              <label
                key={plan.id}
                className={cn(
                  'cursor-pointer rounded-lg border border-token p-4 transition',
                  isSelected ? 'border-[var(--color-accent)] shadow-sm' : 'hover:border-foreground/40',
                )}
              >
                <input
                  type="radio"
                  name="plan"
                  value={plan.id}
                  checked={isSelected}
                  onChange={() => setSelectedPlanId(plan.id)}
                  className="sr-only"
                />
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold">{plan.name}</div>
                      {plan.featured ? (
                        <span className="inline-flex items-center rounded bg-[var(--color-accent)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--color-accent)]">
                          おすすめ
                        </span>
                      ) : null}
                    </div>
                    <div className="text-right text-sm font-medium">
                      {currencyFormatter.format(price)}
                      {defaultInstallment && defaultInstallment.installments > 1 ? (
                        <div className="text-[11px] text-foreground/60">
                          {defaultInstallment.installments} 回払い
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {plan.description ? (
                    <p className="text-sm text-foreground/70 whitespace-pre-wrap">{plan.description}</p>
                  ) : null}
                </div>
              </label>
            );
          })}
        </div>

        <div className="rounded-lg border border-token p-6">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <FormRow id="customer-name" label="氏名" required>
                <Input
                  id="customer-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="山田 太郎"
                  required
                />
              </FormRow>
              <FormRow id="customer-email" label="メールアドレス" required>
                <Input
                  id="customer-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </FormRow>
              <FormRow
                id="customer-password"
                label="パスワード"
                required
                description="既存会員の場合はログインパスワードを入力してください。"
              >
                <Input
                  id="customer-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="8文字以上"
                  required
                  minLength={8}
                />
              </FormRow>
              <FormRow id="installments" label="支払い回数">
                <Select
                  id="installments"
                  value={hasInstallments ? String(selectedInstallments) : ''}
                  onChange={(event) => setSelectedInstallments(Number(event.target.value))}
                  disabled={!hasInstallments}
                >
                  {hasInstallments ? (
                    installmentOptions.map((opt) => (
                      <option key={opt.id} value={opt.installments}>
                        {opt.installments} 回払い
                        {opt.surchargeJpy ? `（手数料 +${currencyFormatter.format(opt.surchargeJpy)}）` : ''}
                      </option>
                    ))
                  ) : (
                    <option value="">設定が必要です</option>
                  )}
                </Select>
              </FormRow>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">お支払い方法</legend>
              <div className="flex flex-wrap gap-4">
                <label className={cn(
                  'flex items-center gap-2 rounded border border-token px-4 py-2 text-sm',
                  paymentMethod === 'card' ? 'border-[var(--color-accent)]' : 'hover:border-foreground/40'
                )}>
                  <input
                    type="radio"
                    name="payment-method"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                  />
                  クレジットカード（Stripe）
                </label>
                <label className={cn(
                  'flex items-center gap-2 rounded border border-token px-4 py-2 text-sm',
                  paymentMethod === 'bank_transfer' ? 'border-[var(--color-accent)]' : 'hover:border-foreground/40'
                )}>
                  <input
                    type="radio"
                    name="payment-method"
                    value="bank_transfer"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={() => setPaymentMethod('bank_transfer')}
                  />
                  銀行振込
                </label>
              </div>
            </fieldset>

            <div className="space-y-2 rounded border border-dashed border-token p-3 text-sm text-foreground/70">
              <div>ご請求金額</div>
              <div className="text-xl font-semibold">
                {currencyFormatter.format(payableAmount)}
              </div>
              {selectedInstallmentOption && selectedInstallmentOption.installments > 1 ? (
                <div className="text-xs">
                  分割 {selectedInstallmentOption.installments} 回払い ／ 手数料{' '}
                  {selectedInstallmentOption.surchargeJpy
                    ? currencyFormatter.format(selectedInstallmentOption.surchargeJpy)
                    : 'なし'}
                </div>
              ) : null}
            </div>

            {error ? (
              <div className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            {!hasInstallments ? (
              <div className="rounded border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
                選択したプランには分割オプションが設定されていません。管理画面から Stripe Price ID を設定してください。
              </div>
            ) : null}

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={submitting || !hasInstallments}>
                {submitting ? '処理中…' : paymentMethod === 'card' ? 'カード決済へ進む' : '銀行振込の案内を表示'}
              </Button>
              <p className="text-xs text-foreground/60">
                ご入力いただいたメールアドレスに領収書とご案内をお送りします。
              </p>
            </div>
          </form>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="rounded border border-token p-4">
          <h3 className="text-sm font-semibold">プラン概要</h3>
          {selectedPlan ? (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span>プラン名</span>
                <span className="font-medium">{selectedPlan.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>基本価格</span>
                <span>{currencyFormatter.format(selectedPlan.priceJpy)}</span>
              </div>
              {selectedInstallmentOption && selectedInstallmentOption.surchargeJpy ? (
                <div className="flex items-center justify-between text-foreground/70">
                  <span>分割手数料</span>
                  <span>{currencyFormatter.format(selectedInstallmentOption.surchargeJpy)}</span>
                </div>
              ) : null}
              <div className="border-t border-dashed border-token pt-2 text-sm font-semibold">
                合計 {currencyFormatter.format(payableAmount)}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-foreground/60">プランを選択すると詳細が表示されます。</p>
          )}
        </div>

        {bankResult ? (
          <div className="space-y-3 rounded border border-amber-400 bg-amber-50 p-4 text-sm text-amber-800">
            <h3 className="text-sm font-semibold text-amber-900">銀行振込のご案内</h3>
            <p>
              オーダーID: <span className="font-mono">{bankResult.orderId}</span>
            </p>
            <p>
              プラン: {bankResult.planName}
              <br />
              お支払い金額: {currencyFormatter.format(bankResult.amountJpy)}
            </p>
            <pre className="whitespace-pre-wrap rounded border border-amber-200 bg-white/60 px-3 py-2 text-xs">
              {bankResult.instructions}
            </pre>
            <p className="text-xs">
              ※ 振込完了後、確認にお時間をいただく場合があります。ご不明点はお問い合わせください。
            </p>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
