import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LanguageSelector } from '../common/LanguageSelector';

export const LandingNav: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { user, loading } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-surface-border bg-surface/90 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-subtle group-hover:bg-primary-dark transition-all">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="flex flex-col">
            <span className="font-bold text-base tracking-tight text-primary">
              INGRES Assistant
            </span>
            <span className="text-[10px] text-ink-secondary font-medium tracking-wide">
              Ministry of Jal Shakti • CGWB
            </span>
          </div>
        </Link>

        <div className="hidden items-center gap-7 text-xs font-semibold text-ink-secondary md:flex">
          <Link to="/chat" className="hover:text-primary transition-colors">
            Assistant
          </Link>
          <Link to="/analytics" className="hover:text-primary transition-colors">
            Analytics
          </Link>
          <Link to="/map" className="hover:text-primary transition-colors">
            GIS Map
          </Link>
          <Link to="/documents" className="hover:text-primary transition-colors">
            Document Library
          </Link>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <LanguageSelector compact />
          {!loading && user ? (
            <Link
              to="/chat"
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark shadow-subtle"
            >
              Open Assistant
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="text-xs font-semibold text-ink-primary hover:text-primary px-2 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark shadow-subtle"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-surface-border p-2 text-ink-primary md:hidden hover:bg-surface-elevated transition-colors"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="flex flex-col gap-1 border-t border-surface-border px-6 py-4 md:hidden bg-surface shadow-floating animate-fade-in">
          {[
            { name: 'Virtual Assistant', path: '/chat' },
            { name: 'Groundwater Analytics', path: '/analytics' },
            { name: 'Interactive GIS Map', path: '/map' },
            { name: 'Document Library', path: '/documents' },
            { name: 'PDF Summarizer', path: '/summarizer' },
          ].map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-ink-primary hover:bg-surface-elevated"
              onClick={() => setOpen(false)}
            >
              {item.name}
            </Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-surface-border pt-3">
            <Link
              to="/login"
              className="flex-1 rounded-lg border border-surface-border px-3 py-2 text-center text-xs font-semibold text-ink-primary hover:bg-surface-elevated"
              onClick={() => setOpen(false)}
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="flex-1 rounded-lg bg-primary px-3 py-2 text-center text-xs font-semibold text-white shadow-subtle"
              onClick={() => setOpen(false)}
            >
              Create Account
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default LandingNav;
