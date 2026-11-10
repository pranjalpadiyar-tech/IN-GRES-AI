import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Droplets, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LanguageSelector } from '../common/LanguageSelector';

export const LandingNav: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { user, loading } = useAuth();
  const location = useLocation();

  const navLinks = [
    { label: 'Chat', to: '/chat' },
    { label: 'Analytics', to: '/analytics' },
    { label: 'Map', to: '/map' },
    { label: 'Documents', to: '/documents' },
  ];

  return (
    <header className="sticky top-4 inset-x-0 z-40 mx-auto max-w-5xl px-4 sm:px-6">
      <nav className="relative flex items-center justify-between rounded-full border border-white/[0.08] bg-[#0c0d0d]/85 px-4 py-2 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-2.5 group select-none pl-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#65d8e8]/15 border border-[#65d8e8]/30 text-[#65d8e8] shadow-[0_1px_4px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.1)] group-hover:scale-105 transition-all">
            <Droplets className="h-4 w-4" />
          </span>
          <span className="font-serif text-[17px] font-medium tracking-tight text-[#f3f3ec] group-hover:text-white transition-colors">
            IN-GRES AI
          </span>
        </Link>

        {/* Center Segmented Navigation Dock */}
        <div className="hidden md:flex items-center gap-0.5 rounded-full bg-white/[0.02] border border-white/[0.06] p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]">
          {navLinks.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`nav-pill ${isActive ? 'nav-pill-active' : ''}`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Right Action / Auth Controls */}
        <div className="hidden md:flex items-center gap-2.5">
          <LanguageSelector compact />
          {!loading && user ? (
            <Link
              to="/chat"
              className="btn-tactile-primary px-4 py-1.5 rounded-full text-[13px]"
            >
              <span>Go to app</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="btn-tactile-secondary px-3.5 py-1.5 rounded-full text-[13px]"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="btn-tactile-primary px-4 py-1.5 rounded-full text-[13px]"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle button */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="btn-tactile-icon h-8 w-8 rounded-full md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {open && (
        <div className="mt-2 flex flex-col gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0c0d0d]/95 p-4 backdrop-blur-xl shadow-2xl md:hidden animate-fade-in">
          {navLinks.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-white/[0.08] text-[#65d8e8] font-semibold border-l-2 border-[#65d8e8]'
                    : 'text-[#a1a1aa] hover:bg-white/[0.04] hover:text-[#f3f3ec]'
                }`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="mt-2 flex flex-col gap-2 border-t border-white/5 pt-3">
            <div className="flex justify-between items-center py-1">
              <span className="text-xs text-[#9b9b9b]">Select language</span>
              <LanguageSelector compact />
            </div>
            {!loading && user ? (
              <Link
                to="/chat"
                className="btn-tactile-primary w-full py-2.5 rounded-full text-xs text-center"
                onClick={() => setOpen(false)}
              >
                Go to app
              </Link>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  className="btn-tactile-secondary flex-1 py-2 rounded-full text-xs text-center"
                  onClick={() => setOpen(false)}
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="btn-tactile-primary flex-1 py-2 rounded-full text-xs text-center"
                  onClick={() => setOpen(false)}
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default LandingNav;
