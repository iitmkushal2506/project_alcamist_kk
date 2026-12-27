'use client';

import { useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { Lock } from 'lucide-react';

export function LoginForm({
  isConfigured,
  supabaseUrl,
  supabaseAnonKey,
  reason,
}: {
  isConfigured: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  reason?: string;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    reason === 'unauthorized'
      ? 'This account does not have a verified admin role in public.user_roles.'
      : null,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured) return;
    setError(null);
    setLoading(true);

    try {
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) {
        setError(authErr.message);
        setLoading(false);
        return;
      }
      // Hard navigation ensures cookies are sent cleanly to Server Components
      window.location.assign('/');
    } catch {
      setError('Unable to sign in. Check your network and try again.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-border-warm bg-surface p-8 shadow-sm">
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-cream">
        <Lock className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-espresso">ALUMIST Admin</h1>
      <p className="mt-1.5 text-sm text-espresso/70">
        Sign in with the manually created Supabase Auth admin account.
      </p>

      {!isConfigured && (
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
          <strong>Supabase not configured yet.</strong> Copy{' '}
          <code>apps/admin/.env.example</code> to <code>apps/admin/.env.local</code>, add your
          Supabase URL, anon key, and service-role key, then create an admin user in Supabase
          Dashboard and grant <code>role = &apos;admin&apos;</code> in <code>public.user_roles</code>.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-terracotta/40 bg-terracotta/10 px-4 py-3 text-xs text-espresso"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="font-medium text-espresso">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            disabled={!isConfigured}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="contactalumist@gmail.com"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border-warm bg-cream px-3.5 py-2.5 text-base text-espresso focus:border-terracotta focus:outline-none disabled:opacity-60"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-espresso">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            disabled={!isConfigured}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border-warm bg-cream px-3.5 py-2.5 text-base text-espresso focus:border-terracotta focus:outline-none disabled:opacity-60"
          />
        </label>

        <button
          type="submit"
          disabled={!isConfigured || loading}
          className="min-h-[48px] w-full rounded-full bg-espresso px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-terracotta disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <p className="mt-4 text-center text-[11px] text-espresso/55">
        Protected &amp; non-indexed (`noindex, nofollow`). Admin role verified server-side on every
        page and mutation.
      </p>
    </div>
  );
}
