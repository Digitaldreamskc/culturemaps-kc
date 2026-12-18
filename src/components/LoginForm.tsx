'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { isSupabaseConfigured } from '@/lib/supabase';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const supabase = createClientComponentClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (signInError) {
      setError('Sign in failed. Check the email and password for your Supabase project.');
      return;
    }
    router.push('/admin');
    router.refresh();
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="panel p-6 sm:p-8">
        <h1 className="font-serif text-3xl">No sign-in is required</h1>
        <p className="mt-3 text-ink/75">
          The public demo stores the review queue in this browser. Sign-in appears only when Supabase keys are configured.
        </p>
        <Link href="/admin" className="btn-primary mt-6">
          Open the review queue
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="panel space-y-5 p-6 sm:p-8">
      <div>
        <h1 className="font-serif text-3xl">Reviewer sign in</h1>
        <p className="mt-2 text-sm leading-6 text-ink/70">
          Use the email and password on your Supabase project. The review page also checks that the profile role is admin.
        </p>
      </div>
      {error && <p className="rounded-2xl border border-clay/30 bg-[#fff6ee] px-4 py-3 text-sm text-ink">{error}</p>}
      <div>
        <label htmlFor="email" className="text-sm font-semibold text-ink">
          Email
        </label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="field mt-2" />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-semibold text-ink">
          Password
        </label>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="field mt-2" />
      </div>
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? 'Signing in' : 'Sign in'}
      </button>
    </form>
  );
}
