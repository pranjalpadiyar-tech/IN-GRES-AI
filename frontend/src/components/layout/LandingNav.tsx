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
    <header className="sticky top-0 z-40 border-b border-white/5 bg-[#080909]/75 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#65d8e8]/15 text-[#65d8e8] group-hover:bg-[#65d8e8]/25 transition-colors">
            <Droplets className="h-4 w-4" />
          </span>
          <span className="font-serif text-lg font-medium tracking-tight text-[#f3f3ec]">
            IN-GRES AI
          </span>
        </Link>

        {/* Center Navigation Links */}
        <div className="hidden items-center gap-8 text-sm text-[#9b9b9b] md:flex">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className={`transition hover:text-[#e0e0d7] ${
                location.pathname === item.to ? 'text-[#65d8e8] font-medium' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* Right Action / Auth Controls */}
        <div className="hidden items-center gap-3 md:flex">
          <LanguageSelector compact />
          {!loading && user ? (
            <Link
              to="/chat"
              className="rounded-full bg-[#e0e0d7] px-5 py-2 text-sm font-semibold text-[#080909] transition hover:bg-white inline-flex items-center gap-1.5"
            >
              <span>Go to app</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-[#e0e0d7] transition hover:text-white px-3 py-1.5"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-[#e0e0d7] px-5 py-2 text-sm font-semibold text-[#080909] transition hover:bg-white"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle button */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-white/10 p-2 text-[#e0e0d7] md:hidden hover:bg-white/5 transition-colors"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {open && (
        <div className="flex flex-col gap-1 border-t border-white/5 px-6 py-4 md:hidden bg-[#080909]/95 backdrop-blur-xl">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className={`rounded-lg px-3 py-2 text-sm capitalize text-[#e0e0d7] hover:bg-white/5 transition-colors ${
                location.pathname === item.to ? 'bg-white/5 text-[#65d8e8]' : ''
              }`}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-white/5 pt-3">
            <Link
              to="/login"
              className="flex-1 rounded-lg border border-white/10 px-3 py-2 text-center text-sm text-[#e0e0d7] hover:bg-white/5"
              onClick={() => setOpen(false)}
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="flex-1 rounded-lg bg-[#e0e0d7] px-3 py-2 text-center text-sm font-semibold text-[#080909] hover:bg-white"
              onClick={() => setOpen(false)}
            >
              Create account
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default LandingNav;
