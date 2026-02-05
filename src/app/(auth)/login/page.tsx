'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormRow from '@/components/ui/form-row';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const res = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    if (res?.error) {
      setError('Invalid email or password');
    } else {
      router.push('/dashboard');
      router.refresh();
    }
  }

  return (
    <section className="space-y-4 max-w-sm mx-auto mt-10">
      <h1 className="text-2xl font-bold">Login to Portfolio LMS</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormRow id="email" label="Email" required>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </FormRow>
        <FormRow id="password" label="Password" required>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </FormRow>
        <Button type="submit" className="w-full">Login</Button>
        {error && <div className="text-sm text-red-600">{error}</div>}
      </form>
      <div className="text-center text-sm">
        <p className="text-foreground/70">Don't have an account? <a href="/register" className="underline text-primary">Register</a></p>
        <p className="mt-2 text-xs text-foreground/50">Demo: admin@example.com / password123</p>
      </div>
    </section>
  );
}
