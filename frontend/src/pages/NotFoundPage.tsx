import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, ArrowLeft } from 'lucide-react';
import { FluidBackground } from '../components/fluid/FluidBackground';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
      <FluidBackground intensity={0.5} />
      <div className="z-10 space-y-4 max-w-sm">
        <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-water/30 flex items-center justify-center text-water mx-auto">
          <Droplets className="w-7 h-7" />
        </div>
        <h1 className="text-4xl font-extrabold text-ink-primary font-mono">404</h1>
        <h2 className="text-base font-semibold text-ink-primary">Aquifer Station Not Found</h2>
        <p className="text-xs text-ink-muted">
          The requested coordinate or resource does not exist in the IN-GRES AI registry.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-xl bg-water text-background text-xs font-semibold hover:bg-water/90 inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return Home</span>
        </button>
      </div>
    </div>
  );
};
