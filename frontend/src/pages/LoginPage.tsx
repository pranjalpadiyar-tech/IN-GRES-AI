import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from '../components/auth/AuthShell';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from = (location.state as any)?.from?.pathname || '/chat';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your identifier and password.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password, rememberMe);
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        (typeof err?.message === 'string' ? err.message : 'Invalid credentials. Please verify your details.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in to your account"
      subtitle="Access your conversation history, saved reports, and groundwater analytics"
    >
      {error && (
        <div className="mb-5 rounded-xl border border-[#ef7777]/30 bg-[#ef7777]/10 px-4 py-3 text-xs font-medium text-[#f0a3a3] animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">
            Email address or username
          </label>
          <input
            id="email"
            type="text"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
            placeholder="admin or user@domain.gov.in"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="block text-xs font-medium text-[#9b9b9b]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#65d8e8] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 pr-11 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#616162] hover:text-[#9b9b9b] p-1"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#9b9b9b] cursor-pointer">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-white/10 text-[#65d8e8] focus:ring-[#65d8e8] accent-[#65d8e8]"
          />
          Remember my session
        </label>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e0e0d7] px-6 py-3.5 text-sm font-semibold text-[#080909] transition hover:bg-white disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Sign In</span>
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#9b9b9b]">
        Don&apos;t have an account?{' '}
        <Link to="/signup" className="font-semibold text-[#65d8e8] hover:underline">
          Create account
        </Link>
      </p>
    </AuthShell>
  );
};

export default LoginPage;
