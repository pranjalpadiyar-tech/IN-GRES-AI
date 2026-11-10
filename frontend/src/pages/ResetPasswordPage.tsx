import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '../components/auth/AuthShell';
import { api } from '../services/api';

const STRENGTH_LABELS = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'];
const STRENGTH_COLORS = ['#ef7777', '#ef7777', '#e7b66b', '#e7b66b', '#69c99a', '#65d8e8'];

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getScore = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (pass.length >= 12) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return Math.min(5, score);
  };

  const strength = getScore(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError('This reset link is missing a token. Please request a new one.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, new_password: password });
      setDone(true);
    } catch (err: any) {
      const message =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'This reset link is invalid or has expired.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Set a secure password for your account.">
      {done ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center animate-fade-in">
          <CheckCircle2 className="h-9 w-9 text-[#69c99a]" />
          <p className="text-sm text-[#9b9b9b]">
            Your password has been reset successfully. All existing sessions have been signed out
            for security.
          </p>
          <Link
            to="/login"
            className="mt-3 rounded-xl bg-primary px-6 py-2 text-xs font-semibold text-white hover:bg-primary-dark shadow-subtle transition-colors"
          >
            Sign In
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
            <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">New password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-elevated px-4 py-2.5 pr-10 text-xs text-ink-primary outline-none transition placeholder:text-ink-muted focus:border-secondary focus:bg-white focus:ring-2 focus:ring-secondary/15"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary p-1"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              Confirm new password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-xl border border-surface-border bg-surface-elevated px-4 py-2.5 text-xs text-ink-primary outline-none transition placeholder:text-ink-muted focus:border-secondary focus:bg-white focus:ring-2 focus:ring-secondary/15"
              placeholder="••••••••"
            />
          </div>

          {password && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-ink-secondary">
                <span>Password strength</span>
                <span style={{ color: STRENGTH_COLORS[strength] }}>
                  {STRENGTH_LABELS[strength]}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${((strength + 1) / 6) * 100}%`,
                    backgroundColor: STRENGTH_COLORS[strength],
                  }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60 shadow-subtle"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Reset Password</span>
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPasswordPage;
