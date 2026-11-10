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
            If an account exists for <span className="text-[#f3f3ec] font-semibold">{email}</span>, a
            password reset link has been dispatched. Check your inbox and spam folder.
          </p>
          <Link
            to="/login"
            className="mt-3 text-sm font-medium text-[#65d8e8] hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-[#ef7777]/30 bg-[#ef7777]/10 px-4 py-3 text-xs font-medium text-[#f0a3a3]">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
              placeholder="you@domain.gov.in"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e0e0d7] px-6 py-3.5 text-sm font-semibold text-[#080909] transition hover:bg-white disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Send reset link</span>
          </button>
          <p className="text-center text-xs text-[#9b9b9b]">
            <Link to="/login" className="font-medium text-[#65d8e8] hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPasswordPage;
