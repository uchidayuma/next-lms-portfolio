'use client';

import { useState } from 'react';
import FormRow from '@/components/ui/form-row';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { compose, required, minLength, email, validate } from '@/lib/validation';

export default function ExampleFormPage() {
  const [values, setValues] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [submitted, setSubmitted] = useState<string | null>(null);

  const schema = {
    name: compose(required(), minLength(2)),
    email: compose(required(), email()),
    message: minLength(8),
  } as const;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate(values, schema);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setSubmitted(JSON.stringify(values, null, 2));
    } else {
      setSubmitted(null);
    }
  }

  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">フォーム例</h1>
      <form onSubmit={onSubmit} className="space-y-4 max-w-xl">
        <FormRow id="name" label="名前" required error={errors.name}>
          <Input
            id="name"
            value={values.name}
            onChange={(e) => setValues((s) => ({ ...s, name: e.target.value }))}
            invalid={!!errors.name}
            placeholder="お名前"
          />
        </FormRow>

        <FormRow id="email" label="メールアドレス" required error={errors.email}>
          <Input
            id="email"
            type="email"
            value={values.email}
            onChange={(e) => setValues((s) => ({ ...s, email: e.target.value }))}
            invalid={!!errors.email}
            placeholder="taro@example.com"
          />
        </FormRow>

        <FormRow id="message" label="メッセージ" description="8文字以上で入力してください" error={errors.message}>
          <Textarea
            id="message"
            value={values.message}
            onChange={(e) => setValues((s) => ({ ...s, message: e.target.value }))}
            invalid={!!errors.message}
            placeholder="お問い合わせの内容をご記入ください"
            rows={5}
          />
        </FormRow>

        <div className="flex items-center gap-3">
          <Button type="submit">送信</Button>
          {submitted && <span className="text-sm text-foreground/70">送信しました！</span>}
        </div>
      </form>

      {submitted && (
        <pre className="bg-black/5 dark:bg-white/10 p-3 rounded text-sm overflow-auto">{submitted}</pre>
      )}
    </section>
  );
}
