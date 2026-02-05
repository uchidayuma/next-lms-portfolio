'use client';

import { useMemo, useState } from 'react';
import FormRow from '@/components/ui/form-row';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

export type AdminPlanInstallmentOption = {
  id?: string;
  installments: number;
  surchargeJpy: number;
  stripePriceId: string;
  notes?: string;
};

export type AdminPlan = {
  id: string;
  name: string;
  description: string;
  priceJpy: number;
  status: 'draft' | 'published' | 'archived';
  defaultInstallments: number;
  featured: boolean;
  courseIds: string[];
  consultationIds: string[];
  installments: AdminPlanInstallmentOption[];
  updatedAt: string;
};

type CourseOption = {
  id: string;
  title: string;
  slug: string;
};

type PlansClientProps = {
  initialPlans: AdminPlan[];
  courses: CourseOption[];
};

type PlanFormState = {
  id?: string;
  name: string;
  description: string;
  priceJpy: number;
  status: 'draft' | 'published' | 'archived';
  defaultInstallments: number;
  featured: boolean;
  courseIds: string[];
  consultationIdsText: string;
  installments: AdminPlanInstallmentOption[];
};

const DEFAULT_FORM: PlanFormState = {
  id: undefined,
  name: '',
  description: '',
  priceJpy: 0,
  status: 'draft',
  defaultInstallments: 1,
  featured: false,
  courseIds: [],
  consultationIdsText: '',
  installments: [],
};

function toConsultationIds(text: string) {
  return text
    .split(/[,\n]/)
    .map((token) => token.trim())
    .filter(Boolean);
}

export default function PlansClient({ initialPlans, courses }: PlansClientProps) {
  const [plans, setPlans] = useState<AdminPlan[]>(initialPlans);
  const [form, setForm] = useState<PlanFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [installmentDraft, setInstallmentDraft] = useState({
    installments: 1,
    surchargeJpy: 0,
    stripePriceId: '',
    notes: '',
  });

  const formTitle = form.id ? 'プランを編集' : '新しいプランを作成';

  function startCreate() {
    setForm(DEFAULT_FORM);
    setMessage(null);
  }

  function startEdit(plan: AdminPlan) {
    setForm({
      id: plan.id,
      name: plan.name,
      description: plan.description ?? '',
      priceJpy: plan.priceJpy,
      status: plan.status,
      defaultInstallments: plan.defaultInstallments,
      featured: plan.featured ?? false,
      courseIds: plan.courseIds ?? [],
      consultationIdsText: (plan.consultationIds ?? []).join(','),
      installments: plan.installments ?? [],
    });
    setMessage(null);
  }

  function updateForm<K extends keyof PlanFormState>(key: K, value: PlanFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        priceJpy: Number(form.priceJpy) || 0,
        status: form.status,
        defaultInstallments: form.defaultInstallments,
        featured: form.featured,
        courseIds: form.courseIds,
        consultationIds: toConsultationIds(form.consultationIdsText),
        installments: form.installments.map((opt) => ({
          id: opt.id,
          installments: opt.installments,
          surchargeJpy: opt.surchargeJpy,
          stripePriceId: opt.stripePriceId,
          notes: opt.notes ?? '',
        })),
      };
      const method = form.id ? 'PUT' : 'POST';
      const endpoint = form.id ? `/api/plans/${encodeURIComponent(form.id)}` : '/api/plans';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'プランの保存に失敗しました。');
      }
      const saved: AdminPlan = {
        id: data.plan.id,
        name: data.plan.name,
        description: data.plan.description ?? '',
        priceJpy: data.plan.priceJpy ?? data.plan.price_jpy ?? payload.priceJpy,
        status: data.plan.status,
        defaultInstallments: data.plan.defaultInstallments ?? data.plan.default_installments ?? payload.defaultInstallments,
        featured: data.plan.featured ?? false,
        courseIds: data.plan.courseIds ?? payload.courseIds,
        consultationIds: data.plan.consultationIds ?? payload.consultationIds,
        installments:
          data.plan.installments?.map((opt: any) => ({
            id: opt.id,
            installments: opt.installments,
            surchargeJpy: opt.surchargeJpy ?? opt.surcharge_jpy ?? 0,
            stripePriceId: opt.stripePriceId ?? opt.stripe_price_id,
            notes: opt.notes ?? '',
          })) ?? payload.installments,
        updatedAt: data.plan.updatedAt ?? data.plan.updated_at ?? new Date().toISOString(),
      };
      setPlans((prev) => {
        const index = prev.findIndex((plan) => plan.id === saved.id);
        if (index === -1) {
          return [saved, ...prev];
        }
        const next = [...prev];
        next[index] = saved;
        return next;
      });
      setForm({
        id: saved.id,
        name: saved.name,
        description: saved.description ?? '',
        priceJpy: saved.priceJpy,
        status: saved.status,
        defaultInstallments: saved.defaultInstallments,
        featured: saved.featured ?? false,
        courseIds: saved.courseIds ?? [],
        consultationIdsText: (saved.consultationIds ?? []).join(','),
        installments: saved.installments ?? [],
      });
      setMessage('プランを保存しました。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'プランの保存に失敗しました。');
    } finally {
      setSaving(false);
    }
  }

  function addInstallment() {
    if (!installmentDraft.stripePriceId) return;
    setForm((prev) => ({
      ...prev,
      installments: [
        ...prev.installments,
        {
          id: undefined,
          installments: Number(installmentDraft.installments) || 1,
          surchargeJpy: Number(installmentDraft.surchargeJpy) || 0,
          stripePriceId: installmentDraft.stripePriceId,
          notes: installmentDraft.notes,
        },
      ],
    }));
    setInstallmentDraft({
      installments: 1,
      surchargeJpy: 0,
      stripePriceId: '',
      notes: '',
    });
  }

  function removeInstallment(idx: number) {
    setForm((prev) => ({
      ...prev,
      installments: prev.installments.filter((_, index) => index !== idx),
    }));
  }

  async function changePublishStatus(plan: { id?: string }, status: 'draft' | 'published' | 'archived') {
    if (!plan.id) return;
    try {
      const res = await fetch(`/api/plans/${encodeURIComponent(plan.id)}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ステータスの更新に失敗しました。');
      }
      setPlans((prev) =>
        prev.map((item) => (item.id === plan.id ? { ...item, status } : item)),
      );
      if (form.id === plan.id) {
        setForm((prev) => ({ ...prev, status }));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'ステータスの更新に失敗しました。');
    }
  }

  const selectedPlanCourses = useMemo(() => new Set(form.courseIds), [form.courseIds]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
      <div className="space-y-6 rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_94%,transparent)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{formTitle}</h2>
            <p className="text-xs text-foreground/60">
              プラン名・価格・分割オプション・含めるコースを設定します。
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={startCreate}>
            新規作成
          </Button>
        </div>

        <form onSubmit={submitForm} className="space-y-4">
          <FormRow id="plan-name" label="プラン名" required>
            <Input
              id="plan-name"
              value={form.name}
              onChange={(event) => updateForm('name', event.target.value)}
              placeholder="例: 全コース見放題プラス"
              required
            />
          </FormRow>

          <FormRow id="plan-description" label="説明">
            <Textarea
              id="plan-description"
              value={form.description}
              onChange={(event) => updateForm('description', event.target.value)}
              rows={3}
              placeholder="プランの特徴や含まれる特典を記入してください。"
            />
          </FormRow>

          <div className="grid gap-4 md:grid-cols-3">
            <FormRow id="plan-price" label="価格（税込）" required>
              <Input
                id="plan-price"
                type="number"
                min={0}
                value={form.priceJpy}
                onChange={(event) => updateForm('priceJpy', Number(event.target.value))}
              />
            </FormRow>
            <FormRow id="plan-default-installments" label="標準分割回数">
              <Input
                id="plan-default-installments"
                type="number"
                min={1}
                value={form.defaultInstallments}
                onChange={(event) =>
                  updateForm('defaultInstallments', Math.max(1, Number(event.target.value) || 1))
                }
              />
            </FormRow>
            <FormRow id="plan-status" label="ステータス">
              <Select
                id="plan-status"
                value={form.status}
                onChange={(event) => updateForm('status', event.target.value as PlanFormState['status'])}
              >
                <option value="draft">下書き</option>
                <option value="published">公開</option>
                <option value="archived">アーカイブ</option>
              </Select>
            </FormRow>
          </div>

          <FormRow id="plan-featured" label="おすすめ表示">
            <label className="flex items-center gap-2 text-sm">
              <input
                id="plan-featured"
                type="checkbox"
                checked={form.featured}
                onChange={(event) => updateForm('featured', event.target.checked)}
              />
              <span>おすすめプランとして表示する</span>
            </label>
          </FormRow>

          <FormRow id="plan-courses" label="含めるコース" description="Ctrl / Cmd + クリックで複数選択できます。">
            <select
              id="plan-courses"
              multiple
              value={form.courseIds}
              onChange={(event) => {
                const selected = Array.from(event.target.selectedOptions).map((option) => option.value);
                updateForm('courseIds', selected);
              }}
              className="min-h-[120px] w-full rounded border border-token bg-[var(--color-surface)] px-2 py-2 text-sm"
            >
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} ({course.slug})
                </option>
              ))}
            </select>
          </FormRow>

          <FormRow
            id="plan-consultations"
            label="コンサルID"
            description="カンマまたは改行区切りで入力してください。"
          >
            <Textarea
              id="plan-consultations"
              rows={2}
              value={form.consultationIdsText}
              onChange={(event) => updateForm('consultationIdsText', event.target.value)}
            />
          </FormRow>

          <section className="space-y-3 rounded border border-token bg-[var(--color-surface)] p-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">分割オプション</h3>
              <p className="text-xs text-foreground/60">
                Stripe の Price ID と分割回数を登録します。標準回数と一致するオプションを必ず含めてください。
              </p>
            </div>

            {form.installments.length > 0 ? (
              <div className="divide-y divide-[var(--color-border)] rounded border border-token">
                {form.installments.map((opt, index) => (
                  <div key={index} className="grid gap-2 px-3 py-2 text-sm md:grid-cols-[1fr_auto_auto] md:items-center">
                    <div>
                      <div className="font-medium">
                        {opt.installments} 回払い
                        {opt.installments === form.defaultInstallments ? (
                          <span className="ml-2 rounded bg-[var(--color-accent)]/15 px-2 py-0.5 text-[10px] text-[var(--color-accent)]">
                            標準
                          </span>
                        ) : null}
                      </div>
                      <div className="text-xs text-foreground/60">
                        Price ID: {opt.stripePriceId}
                        {opt.surchargeJpy ? ` ／ 手数料: ¥${opt.surchargeJpy}` : ''}
                      </div>
                      {opt.notes ? (
                        <div className="text-xs text-foreground/60">メモ: {opt.notes}</div>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="justify-self-end"
                      onClick={() => removeInstallment(index)}
                    >
                      削除
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded border border-dashed border-token px-3 py-4 text-sm text-foreground/60">
                まだ分割オプションが登録されていません。
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-4 md:items-end">
              <FormRow id="inst-count" label="回数">
                <Input
                  id="inst-count"
                  type="number"
                  min={1}
                  value={installmentDraft.installments}
                  onChange={(event) =>
                    setInstallmentDraft((prev) => ({
                      ...prev,
                      installments: Math.max(1, Number(event.target.value) || 1),
                    }))
                  }
                />
              </FormRow>
              <FormRow id="inst-surcharge" label="手数料（円）">
                <Input
                  id="inst-surcharge"
                  type="number"
                  min={0}
                  value={installmentDraft.surchargeJpy}
                  onChange={(event) =>
                    setInstallmentDraft((prev) => ({
                      ...prev,
                      surchargeJpy: Number(event.target.value) || 0,
                    }))
                  }
                />
              </FormRow>
              <FormRow id="inst-form" label="Stripe Price ID" required>
                <Input
                  id="inst-form"
                  value={installmentDraft.stripePriceId}
                  onChange={(event) =>
                    setInstallmentDraft((prev) => ({ ...prev, stripePriceId: event.target.value }))
                  }
                  placeholder="例: price_XXXXXXXXXXXXXX"
                />
              </FormRow>
              <FormRow id="inst-notes" label="メモ">
                <Input
                  id="inst-notes"
                  value={installmentDraft.notes}
                  onChange={(event) =>
                    setInstallmentDraft((prev) => ({ ...prev, notes: event.target.value }))
                  }
                />
              </FormRow>
            </div>
            <Button type="button" size="sm" onClick={addInstallment}>
              分割オプションを追加
            </Button>
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? '保存中…' : 'プランを保存'}
            </Button>
            {form.id ? (
              <>
                <Button type="button" variant="secondary" onClick={() => changePublishStatus(form, 'published')}>
                  公開に設定
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => changePublishStatus(form, 'draft')}
                >
                  下書きに戻す
                </Button>
              </>
            ) : null}
            {message ? <div className="text-sm text-foreground/70">{message}</div> : null}
          </div>
        </form>
      </div>

      <aside className="space-y-4">
        <section className="space-y-2 rounded-lg border border-token bg-[var(--color-surface)] p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">登録済みプラン</h2>
            <span className="text-xs text-foreground/60">{plans.length} 件</span>
          </div>
          <div className="space-y-3">
            {plans.map((plan) => (
              <article key={plan.id} className="space-y-2 rounded border border-token px-3 py-3 text-sm">
                <header className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-foreground">{plan.name}</div>
                    <div className="text-xs text-foreground/60">
                      ¥{plan.priceJpy.toLocaleString()} ／{plan.status}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => startEdit(plan)}>
                    編集
                  </Button>
                </header>
                {plan.description ? (
                  <p className="text-xs text-foreground/70 whitespace-pre-wrap">{plan.description}</p>
                ) : null}
                <div className="text-xs text-foreground/60">
                  コース: {plan.courseIds.length} 件／分割: {plan.installments.length} 件
                </div>
                <div className="text-[10px] text-foreground/50">
                  更新日: {new Date(plan.updatedAt).toLocaleString('ja-JP')}
                </div>
              </article>
            ))}
            {plans.length === 0 ? (
              <div className="rounded border border-dashed border-token p-4 text-sm text-foreground/60">
                まだプランが登録されていません。
              </div>
            ) : null}
          </div>
        </section>

        <section className="space-y-2 rounded-lg border border-token bg-[var(--color-surface)] p-4 text-xs text-foreground/60">
          <h2 className="text-sm font-semibold text-foreground">選択中のコース</h2>
          {form.courseIds.length > 0 ? (
            <ul className="space-y-1">
              {courses
                .filter((course) => selectedPlanCourses.has(course.id))
                .map((course) => (
                  <li key={course.id} className="rounded bg-black/5 px-2 py-1 dark:bg-white/10">
                    {course.title} <span className="text-[10px] text-foreground/50">/{course.slug}</span>
                  </li>
                ))}
            </ul>
          ) : (
            <p>コースが選択されていません。</p>
          )}
        </section>
      </aside>
    </div>
  );
}
