import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from '../components/auth/AuthShell';
import { INDIAN_LANGUAGES } from '../i18n';

const STRENGTH_LABELS = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'];
const STRENGTH_COLORS = ['#ef7777', '#ef7777', '#e7b66b', '#e7b66b', '#69c99a', '#65d8e8'];

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [organization, setOrganization] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('You must agree to the Terms of Service and Privacy Policy.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        preferred_language: preferredLanguage,
        organization: organization.trim() || undefined,
      });
      setSuccess(true);
      setTimeout(() => navigate('/chat'), 1200);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          'Unable to create your account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = () => {
    window.location.href = `/api/v1/auth/google?redirect=/chat`;
  };

  if (success) {
    return (
      <AuthShell title="Account created" subtitle="Welcome to IN-GRES AI">
        <div className="flex flex-col items-center gap-3 py-6 text-center animate-fade-in">
          <CheckCircle2 className="h-10 w-10 text-[#69c99a]" />
          <h3 className="font-serif text-lg font-medium text-[#f3f3ec]">Registration Successful</h3>
          <p className="text-sm text-[#9b9b9b]">Redirecting you to the chat workspace…</p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start exploring groundwater data and AI-assisted hydrogeology"
    >
      {error && (
        <div className="mb-5 rounded-xl border border-[#ef7777]/30 bg-[#ef7777]/10 px-4 py-3 text-sm text-[#f0a3a3] animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Full name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
            placeholder="Dr. Rajesh Verma"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
            placeholder="you@example.com"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 pr-10 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#616162] hover:text-[#9b9b9b] p-1"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">
              Confirm password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
              placeholder="••••••••"
            />
          </div>
        </div>

        {password && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#9b9b9b]">
              <span>Password strength</span>
              <span style={{ color: STRENGTH_COLORS[strength] }}>{STRENGTH_LABELS[strength]}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">
              Preferred language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50"
            >
              {INDIAN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-[#111312] text-[#e0e0d7]">
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">
              Organization <span className="text-[#616162]">(opt.)</span>
            </label>
            <input
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none transition placeholder:text-[#616162] focus:border-[#65d8e8]/50"
              placeholder="CGWB / University"
            />
          </div>
        </div>

        <label className="flex items-start gap-2 text-xs text-[#9b9b9b] cursor-pointer">
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-[#65d8e8]"
          />
          <span>
            I agree to the{' '}
            <Link to="/" className="text-[#65d8e8] underline">
              Terms of Service
            </Link>{' '}
            and acknowledge the{' '}
            <Link to="/" className="text-[#65d8e8] underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e0e0d7] px-4 py-3 text-sm font-semibold text-[#080909] transition hover:bg-white disabled:opacity-60 shadow-md"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Create account</span>
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs uppercase tracking-wider text-[#616162]">OR</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <button
        type="button"
        onClick={handleGoogleClick}
        className="flex w-full items-center justify-center gap-3 rounded-full border border-white/15 bg-white/[0.03] px-4 py-3 text-sm font-medium text-[#e0e0d7] transition hover:bg-white/10"
      >
        <svg className="h-4 w-4" viewBox="0 0 48 48">
          <path
            fill="#FFC107"
            d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z"
          />
          <path
            fill="#FF3D00"
            d="M6.3 14.7l6.6 4.8C14.7 15.9 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4c-7.4 0-13.8 4.1-17.1 10.1z"
          />
          <path
            fill="#4CAF50"
            d="M24 44c5.5 0 10.4-1.9 14.1-5.1l-6.5-5.5C29.6 35 26.9 36 24 36c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.1 39.9 16 44 24 44z"
          />
          <path
            fill="#1976D2"
            d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.4l6.5 5.5C40.5 36.5 44 30.9 44 24c0-1.3-.1-2.7-.4-3.5z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>

      <p className="mt-7 text-center text-sm text-[#9b9b9b]">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[#65d8e8] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};

export default SignupPage;
