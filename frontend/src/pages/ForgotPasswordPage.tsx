import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Mail } from 'lucide-react';
import { AuthShell } from '../components/auth/AuthShell';
import { api } from '../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch {
      // Still show the generic success state to avoid account enumeration.
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="We'll send you a secure link to reset it."
    >
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center animate-fade-in">
          <Mail className="h-9 w-9 text-[#65d8e8]" />
          <p className="text-sm text-[#9b9b9b] leading-relaxed">
            If an account exists for <span className="text-primary font-semibold">{email}</span>, a
            password reset link has been dispatched. Check your inbox and spam folder.
          </p>
          <Link
            to="/login"
            className="mt-2 text-sm font-medium text-[#65d8e8] hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-status-error">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-surface-border bg-surface-elevated px-4 py-2.5 text-xs text-ink-primary outline-none transition placeholder:text-ink-muted focus:border-secondary focus:bg-white focus:ring-2 focus:ring-secondary/15"
              placeholder="you@domain.gov.in"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60 shadow-subtle"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Send Reset Link</span>
          </button>
          <p className="text-center text-xs text-ink-secondary">
            <Link to="/login" className="font-semibold text-secondary hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPasswordPage;
