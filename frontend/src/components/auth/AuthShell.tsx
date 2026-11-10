import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

interface AuthShellProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export const AuthShell: React.FC<AuthShellProps> = ({ children, title, subtitle }) => {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="relative z-10 w-full max-w-md animate-fade-up">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-card group-hover:bg-primary-dark transition-all">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div className="flex flex-col text-left">
            <span className="font-bold text-lg tracking-tight text-primary">
              INGRES Assistant
            </span>
            <span className="text-[10px] text-ink-secondary font-medium tracking-wide">
              Ministry of Jal Shakti • CGWB
            </span>
          </div>
        </Link>

        <div className="rounded-2xl border border-surface-border bg-surface p-8 shadow-card">
          <h1 className="text-2xl font-bold text-primary tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-secondary">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Official Government Virtual Assistant. By continuing you agree to the{' '}
          <Link to="/" className="underline hover:text-primary">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/" className="underline hover:text-primary">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
};

export default AuthShell;
