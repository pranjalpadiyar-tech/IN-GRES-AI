import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Droplets,
  ArrowRight,
  Sparkles,
  BarChart3,
  MapPin,
  FileText,
  ShieldCheck,
  Languages,
  Mic,
  Database,
  ChevronRight,
} from 'lucide-react';
import { FluidBackground } from '../components/fluid/FluidBackground';
import { LanguageSelector } from '../components/common/LanguageSelector';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const features = [
    {
      title: 'AI Groundwater Assistant',
      desc: 'Conversational scientific interface providing instant, verified answers on India’s aquifers, recharge patterns, and extraction stages.',
      icon: Sparkles,
      link: '/chat',
    },
    {
      title: 'Historical Groundwater Analytics',
      desc: 'Interactive decadal trends (2014-2024), block-level categorizations, and state-wise comparisons with instant CSV export.',
      icon: BarChart3,
      link: '/analytics',
    },
    {
      title: 'Interactive India GIS Map',
      desc: 'Dynamic spatial visualization of verified observation stations across India with pre/post-monsoon depth hydrographs.',
      icon: MapPin,
      link: '/map',
    },
    {
      title: 'Report Intelligence & Summarization',
      desc: 'Upload Ministry of Jal Shakti or state hydrogeology PDFs for automatic text extraction, chunking, and executive synthesis.',
      icon: FileText,
      link: '/documents',
    },
    {
      title: 'Verified CGWB Citations',
      desc: 'Every AI answer is grounded in official Central Ground Water Board assessment reports with direct document citations and URLs.',
      icon: ShieldCheck,
      link: '/chat',
    },
    {
      title: '22 Indian Languages & Voice',
      desc: 'Full linguistic inclusion across all Eighth Schedule constitutional languages, with speech synthesis and Urdu RTL support.',
      icon: Languages,
      link: '/chat',
    },
  ];

  return (
    <div className="relative min-h-screen bg-background text-ink-primary overflow-x-hidden selection:bg-water/20">
      <FluidBackground intensity={1.0} interactive={true} />

      {/* Navigation Header */}
      <nav className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-surface-elevated border border-water/40 flex items-center justify-center text-water shadow-[0_0_20px_rgba(101,216,232,0.25)] group-hover:scale-105 transition-all">
            <Droplets className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-base tracking-wide text-ink-primary">IN-GRES AI</span>
            <span className="text-[10px] text-water uppercase font-mono tracking-widest font-semibold">
              Groundwater Intelligence
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <LanguageSelector compact />
          {user ? (
            <button
              onClick={() => navigate('/chat')}
              className="px-4 py-2 rounded-xl bg-water text-background font-bold text-xs hover:bg-water/90 shadow-md transition-all flex items-center gap-1.5"
            >
              <span>Launch App</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/login')}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-ink-primary hover:text-water transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/signup')}
                className="px-4 py-2 rounded-xl bg-water text-background font-bold text-xs hover:bg-water/90 shadow-md transition-all flex items-center gap-1.5"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-24 text-center">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-elevated/80 border border-water/30 text-water text-[11px] font-mono tracking-widest uppercase mb-8 shadow-[0_0_15px_rgba(101,216,232,0.15)] animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-water animate-pulse" />
          <span>AI-POWERED GROUNDWATER RESEARCH</span>
        </div>

        {/* Cinematic Heading */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-ink-primary leading-[1.08] max-w-4xl mx-auto">
          Understand the <span className="text-water">Water</span> Beneath India.
        </h1>

        {/* Subtitle */}
        <p className="mt-6 text-sm sm:text-base md:text-lg text-ink-secondary max-w-2xl mx-auto leading-relaxed font-normal">
          An intelligent groundwater assistant for exploring water resources, understanding historical trends, and discovering verified scientific information.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => navigate('/analytics')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-water text-background font-bold text-sm hover:bg-water/90 shadow-[0_0_30px_rgba(101,216,232,0.35)] transition-all flex items-center justify-center gap-2 group"
          >
            <span>Explore Groundwater</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            onClick={() => navigate('/chat')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-surface border border-surface-border text-ink-primary font-semibold text-sm hover:border-water/40 hover:bg-surface-elevated transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-water" />
            <span>Talk to IN-GRES AI</span>
          </button>
        </div>

        {/* Metrics Banner */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 text-left">
          <div className="p-4 rounded-2xl bg-surface/70 border border-surface-border/80 backdrop-blur-md">
            <span className="text-[10px] text-ink-muted uppercase font-mono">National Recharge</span>
            <div className="text-xl sm:text-2xl font-extrabold text-ink-primary mt-1 font-mono">
              449.08 <span className="text-xs text-water font-normal">BCM</span>
            </div>
            <p className="text-[10px] text-ink-muted mt-0.5">Assessed across India</p>
          </div>

          <div className="p-4 rounded-2xl bg-surface/70 border border-surface-border/80 backdrop-blur-md">
            <span className="text-[10px] text-ink-muted uppercase font-mono">Annual Extraction</span>
            <div className="text-xl sm:text-2xl font-extrabold text-ink-primary mt-1 font-mono">
              241.34 <span className="text-xs text-water font-normal">BCM</span>
            </div>
            <p className="text-[10px] text-ink-muted mt-0.5">Stage: 59.26% (Safe overall)</p>
          </div>

          <div className="p-4 rounded-2xl bg-surface/70 border border-surface-border/80 backdrop-blur-md">
            <span className="text-[10px] text-ink-muted uppercase font-mono">Evaluated Units</span>
            <div className="text-xl sm:text-2xl font-extrabold text-ink-primary mt-1 font-mono">
              7,098
            </div>
            <p className="text-[10px] text-ink-muted mt-0.5">72.8% Safe category</p>
          </div>

          <div className="p-4 rounded-2xl bg-surface/70 border border-surface-border/80 backdrop-blur-md">
            <span className="text-[10px] text-ink-muted uppercase font-mono">Indian Languages</span>
            <div className="text-xl sm:text-2xl font-extrabold text-water mt-1 font-mono">
              22 + English
            </div>
            <p className="text-[10px] text-ink-muted mt-0.5">Eighth Schedule native</p>
          </div>
        </div>
      </header>

      {/* Feature Sections */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-surface-border/60">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
            Scientific Grounding Meets Fluid Intelligence
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-2">
            Engineered for hydrologists, policymakers, researchers, and citizens seeking verifiable groundwater truth.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <div
                key={i}
                onClick={() => navigate(feat.link)}
                className="p-6 rounded-3xl bg-surface/80 border border-surface-border hover:border-water/40 transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-surface-elevated border border-surface-border group-hover:border-water/40 flex items-center justify-center text-water transition-colors mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm text-ink-primary group-hover:text-water transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-ink-secondary mt-2 leading-relaxed font-normal">
                    {feat.desc}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-surface-border/50 flex items-center text-xs text-water font-semibold group-hover:translate-x-1 transition-transform">
                  <span>Explore feature</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-surface-border py-12 px-6 text-center bg-surface/40">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center justify-center gap-2">
            <Droplets className="w-4 h-4 text-water" />
            <span className="font-bold text-sm text-ink-primary">IN-GRES AI</span>
          </div>
          <p className="text-xs text-ink-muted">
            India Groundwater Resource Estimation System (IN-GRES) • Central Ground Water Board (CGWB) • Ministry of Jal Shakti
          </p>
          <div className="pt-4 flex items-center justify-center gap-6 text-xs text-ink-secondary">
            <Link to="/chat" className="hover:text-water transition-colors">Chat Assistant</Link>
            <Link to="/analytics" className="hover:text-water transition-colors">Analytics</Link>
            <Link to="/map" className="hover:text-water transition-colors">GIS Map</Link>
            <Link to="/documents" className="hover:text-water transition-colors">Documents</Link>
            <Link to="/login" className="hover:text-water transition-colors">Admin Console</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
