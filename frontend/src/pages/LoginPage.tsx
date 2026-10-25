import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Droplets, Eye, EyeOff, Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FluidBackground } from '../components/fluid/FluidBackground';
import { LanguageSelector } from '../components/common/LanguageSelector';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, googleLogin } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get('expired') ? 'Your session has expired. Please sign in again.' : null
  );
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password, rememberMe);
      const redirect = searchParams.get('redirect') || '/chat';
      navigate(redirect);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = () => {
    alert(
      'Google OAuth 2.0 / OpenID Connect is integrated in backend/app/api/v1/auth.py.\n\nTo enable Google Sign-In with real Google accounts, set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.'
    );
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-4 sm:p-6 bg-background selection:bg-water/20">
      <FluidBackground intensity={0.7} />

      {/* Top Bar with Language */}
      <header className="flex items-center justify-between max-w-5xl mx-auto w-full z-10">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-surface-elevated border border-water/30 flex items-center justify-center text-water shadow-[0_0_15px_rgba(101,216,232,0.2)]">
            <Droplets className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-wide text-ink-primary">IN-GRES AI</span>
        </Link>
        <LanguageSelector />
      </header>

      {/* Centered Login Card */}
      <div className="w-full max-w-sm mx-auto my-auto z-10 animate-fade-in">
        <div className="bg-surface/90 backdrop-blur-xl border border-surface-border rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="text-center mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-ink-primary tracking-tight">
              Welcome Back
            </h2>
            <p className="text-xs text-ink-muted mt-1.5">
              Access the IN-GRES AI Groundwater Assistant
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-status-error/15 border border-status-error/30 text-status-error text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1">
                Email / Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin or name@example.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50 transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-ink-primary">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-[11px] text-water hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-ink-muted hover:text-ink-primary"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 accent-water rounded"
                />
                <span>Remember me for 14 days</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-water text-background font-bold text-xs hover:bg-water/90 disabled:opacity-50 transition-all shadow-md flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-surface-border" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-mono">
              <span className="bg-surface px-2 text-ink-muted">OR</span>
            </div>
          </div>

          {/* Google Sign-in */}
          <button
            type="button"
            onClick={handleGoogleClick}
            className="w-full py-2.5 px-4 rounded-xl bg-surface-elevated border border-surface-border hover:border-water/40 text-ink-primary font-medium text-xs transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Footer link to Signup */}
          <p className="text-center text-xs text-ink-muted mt-6">
            Don't have an account?{' '}
            <Link to="/signup" className="text-water hover:underline font-semibold">
              Create Account
            </Link>
          </p>
        </div>
      </div>

      <footer className="text-center text-[10px] text-ink-muted z-10">
        IN-GRES AI • India Groundwater Resource Estimation System • Ministry of Jal Shakti
      </footer>
    </div>
  );
};
