'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormRow from '@/components/ui/form-row';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Registration failed');
      }

      // Redirect to login (or auto-login)
      router.push('/login?registered=true');
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <section className="space-y-4 max-w-sm mx-auto mt-10">
      <h1 className="text-2xl font-bold">Create Account</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormRow id="name" label="Name">
          <Input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} />
        </FormRow>
        <FormRow id="email" label="Email" required>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </FormRow>
        <FormRow id="password" label="Password" required>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </FormRow>
        <Button type="submit" className="w-full">Register</Button>
        {error && <div className="text-sm text-red-600">{error}</div>}
      </form>
      <div className="text-center text-sm">
        <p className="text-foreground/70">Already have an account? <a href="/login" className="underline text-primary">Login</a></p>
      </div>
    </section>
  );
}
