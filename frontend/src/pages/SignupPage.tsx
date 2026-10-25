import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Droplets, Eye, EyeOff, Lock, Mail, User, Building, AlertCircle, ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FluidBackground } from '../components/fluid/FluidBackground';
import { INDIAN_LANGUAGES } from '../i18n';
import { LanguageSelector } from '../components/common/LanguageSelector';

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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Password strength calculator
  const getPasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const strength = getPasswordStrength(password);
  const strengthLabels = ['Weak', 'Moderate', 'Good', 'Strong'];
  const strengthColors = ['bg-status-error', 'bg-status-warning', 'bg-water', 'bg-status-success'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (!agreeTerms) {
      setError('Please agree to the Terms of Service & Privacy Guidelines.');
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
      navigate('/chat');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-4 sm:p-6 bg-background selection:bg-water/20">
      <FluidBackground intensity={0.7} />

      <header className="flex items-center justify-between max-w-5xl mx-auto w-full z-10">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-surface-elevated border border-water/30 flex items-center justify-center text-water shadow-[0_0_15px_rgba(101,216,232,0.2)]">
            <Droplets className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-wide text-ink-primary">IN-GRES AI</span>
        </Link>
        <LanguageSelector />
      </header>

      <div className="w-full max-w-md mx-auto my-6 z-10 animate-fade-in">
        <div className="bg-surface/90 backdrop-blur-xl border border-surface-border rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="text-center mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-ink-primary tracking-tight">
              Create Account
            </h2>
            <p className="text-xs text-ink-muted mt-1.5">
              Join India's AI-Powered Groundwater Intelligence Platform
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-status-error/15 border border-status-error/30 text-status-error text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Ramesh Kumar"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu.in"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink-primary mb-1">
                  Preferred Language
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs text-ink-primary focus:outline-none focus:border-water/50"
                >
                  {INDIAN_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-primary mb-1">
                  Institution (Optional)
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. IIT / CGWB"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full pl-9 pr-10 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-ink-muted hover:text-ink-primary"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {password && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1 h-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`flex-1 rounded-full ${
                          strength >= level ? strengthColors[strength - 1] : 'bg-surface-border'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-ink-muted block text-right font-mono">
                    Strength: {strengthLabels[strength - 1] || 'Weak'}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/50"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                id="terms"
                required
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 accent-water rounded mt-0.5 shrink-0"
              />
              <label htmlFor="terms" className="text-[11px] text-ink-secondary cursor-pointer leading-tight">
                I agree to the scientific research terms and acknowledge that public registration receives standard USER access.
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-water text-background font-bold text-xs hover:bg-water/90 disabled:opacity-50 transition-all shadow-md flex items-center justify-center gap-2 mt-2"
            >
              <span>{loading ? 'Registering Account...' : 'Create Account'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <p className="text-center text-xs text-ink-muted mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-water hover:underline font-semibold">
              Sign In
            </Link>
          </p>
        </div>
      </div>

      <footer className="text-center text-[10px] text-ink-muted z-10">
        IN-GRES AI • Official Indian Groundwater Information Assistant
      </footer>
    </div>
  );
};
