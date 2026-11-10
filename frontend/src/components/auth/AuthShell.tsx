import React from 'react';
import { Link } from 'react-router-dom';
import { Droplets } from 'lucide-react';
import { FluidBackground } from '../fluid/FluidBackground';

interface AuthShellProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export const AuthShell: React.FC<AuthShellProps> = ({ children, title, subtitle }) => {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080909] px-4 py-10 text-[#e0e0d7]">
      {/* Background Fluid & Texture */}
      <FluidBackground intensity={0.6} />
      <div className="grain-overlay" />

      <div className="relative z-10 w-full max-w-md animate-fade-up">
        {/* Brand Link */}
        <Link to="/" className="mb-8 flex items-center justify-center gap-2 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#65d8e8]/15 text-[#65d8e8] group-hover:bg-[#65d8e8]/25 transition-colors">
            <Droplets className="h-4 w-4" />
          </span>
          <span className="font-serif text-xl font-medium tracking-tight text-[#f3f3ec]">
            IN-GRES AI
          </span>
        </Link>

        {/* Auth Glass Card */}
        <div className="rounded-3xl border border-white/10 bg-[#111312]/85 p-8 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-xl">
          <h1 className="font-serif text-2xl font-medium text-[#f3f3ec]">{title}</h1>
          <p className="mt-1.5 text-sm text-[#9b9b9b]">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>

        {/* Legal Disclaimer */}
        <p className="mt-6 text-center text-xs text-[#616162]">
          By continuing you agree to IN-GRES AI&apos;s{' '}
          <Link to="/" className="underline hover:text-[#9b9b9b]">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/" className="underline hover:text-[#9b9b9b]">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
};

export default AuthShell;
