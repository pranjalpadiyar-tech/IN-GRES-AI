import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplets, Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { FluidBackground } from '../components/fluid/FluidBackground';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
    } catch {
      // Intentionally silent for security to prevent user enumeration
    } finally {
      setSubmitted(true);
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-6 bg-background">
      <FluidBackground intensity={0.7} />

      <header className="max-w-5xl mx-auto w-full z-10">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-surface-elevated border border-water/30 flex items-center justify-center text-water">
            <Droplets className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-wide text-ink-primary">IN-GRES AI</span>
        </Link>
      </header>

      <div className="w-full max-w-sm mx-auto my-auto z-10">
        <div className="bg-surface/90 backdrop-blur-xl border border-surface-border rounded-3xl p-6 sm:p-8 shadow-2xl animate-fade-in">
          {submitted ? (
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-status-success/15 text-status-success flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-ink-primary">Check Your Email</h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                If an account with <strong>{email}</strong> exists, instructions to securely reset your password have been dispatched.
              </p>
              <div className="pt-4">
                <Link
                  to="/login"
                  className="text-xs text-water hover:underline font-semibold block"
                >
                  Return to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-ink-primary">Reset Password</h2>
                <p className="text-xs text-ink-muted mt-1.5">
                  Enter your registered email address to receive password reset instructions.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-water text-background font-bold text-xs hover:bg-water/90 disabled:opacity-50 transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>

              <p className="text-center text-xs text-ink-muted mt-6">
                Remember your password?{' '}
                <Link to="/login" className="text-water hover:underline font-semibold">
                  Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>

      <footer className="text-center text-[10px] text-ink-muted z-10">
        IN-GRES AI • Secure Groundwater Research Infrastructure
      </footer>
    </div>
  );
};
