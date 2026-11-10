import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ShieldCheck, ArrowRight, BookOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LanguageSelector } from '../common/LanguageSelector';

export const LandingNav: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { user, loading } = useAuth();
  const location = useLocation();

  const navLinks = [
    { label: 'Overview', to: '/' },
    { label: '✦ Monograph Portfolio', to: '/portfolio' },
    { label: 'AI Assistant', to: '/chat' },
    { label: 'GIS Explorer', to: '/map' },
    { label: 'Analytics', to: '/analytics' },
    { label: 'Chromatics', to: '/#swatches' },
    { label: 'Specimens', to: '/#specimens' },
    { label: 'Lectures', to: '/#talks' },
    { label: 'Trusted Sources', to: '/#sources' },
    { label: 'Contact', to: '/#contact' },
  ];

  const handleNavClick = (to: string) => {
    setOpen(false);
    if (to.startsWith('/#')) {
      const id = to.replace('/#', '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ocean-border bg-ocean-surface/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* Brand / Emblem */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ocean-card border border-ocean-aqua/40 text-ocean-aqua shadow-aqua group-hover:border-ocean-aqua transition-all">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-display font-bold text-base tracking-tight text-ink-primary group-hover:text-ocean-aqua transition-colors">
              IN-GRES AI
            </span>
            <span className="font-mono text-[10px] text-ink-secondary tracking-widest uppercase">
              Hydrogeological Intelligence
            </span>
          </div>
        </Link>

        {/* Editorial Monograph Nav Links */}
        <div className="hidden lg:flex items-center gap-7 text-xs font-medium text-ink-secondary tracking-wide">
          {navLinks.map((item) => (
            item.to.startsWith('/#') ? (
              <a
                key={item.label}
                href={item.to}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.to);
                }}
                className="hover:text-ink-primary hover:text-ocean-aqua transition-colors cursor-pointer"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className={`transition-colors hover:text-ocean-aqua ${
                  location.pathname === item.to ? 'text-ocean-aqua font-semibold' : 'hover:text-ink-primary'
                }`}
              >
                {item.label}
              </Link>
            )
          ))}
        </div>

        {/* Right CTA & Controls */}
        <div className="hidden sm:flex items-center gap-3">
          <LanguageSelector compact />
          {!loading && user ? (
            <Link
              to="/chat"
              className="inline-flex items-center gap-2 rounded-xl bg-ocean-card border border-ocean-aqua/40 hover:border-ocean-aqua px-4 py-2 text-xs font-semibold text-ink-primary hover:text-ocean-aqua transition-all shadow-subtle"
            >
              <span>Launch Assistant</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-xs font-medium text-ink-secondary hover:text-ink-primary px-3 py-1.5 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/chat"
                className="inline-flex items-center gap-1.5 rounded-xl bg-ocean-aqua text-ocean-bg px-4 py-2 text-xs font-semibold hover:bg-ocean-aqua/90 transition-all shadow-subtle"
              >
                <span>Start Exploring</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-xl border border-ocean-border p-2 text-ink-primary lg:hidden hover:bg-ocean-elevated transition-colors"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {open && (
        <div className="flex flex-col gap-1 border-t border-ocean-border px-6 py-5 lg:hidden bg-ocean-surface/98 backdrop-blur-xl shadow-floating animate-fade-in">
          {navLinks.map((item) => (
            item.to.startsWith('/#') ? (
              <a
                key={item.label}
                href={item.to}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.to);
                }}
                className="rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className="rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            )
          ))}
          <div className="mt-3 flex gap-2 border-t border-ocean-border pt-4">
            <Link
              to="/login"
              className="flex-1 rounded-xl border border-ocean-border px-3 py-2 text-center text-xs font-medium text-ink-primary hover:bg-ocean-elevated"
              onClick={() => setOpen(false)}
            >
              Sign In
            </Link>
            <Link
              to="/chat"
              className="flex-1 rounded-xl bg-ocean-aqua text-ocean-bg px-3 py-2 text-center text-xs font-semibold shadow-subtle hover:bg-ocean-aqua/90"
              onClick={() => setOpen(false)}
            >
              Start Exploring
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default LandingNav;
