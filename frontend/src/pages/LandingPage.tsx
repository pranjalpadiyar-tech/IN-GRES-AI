import React from 'react';
import { Link } from 'react-router-dom';
import {
  MessageCircle,
  LineChart,
  Map as MapIcon,
  FileText,
  ShieldCheck,
  Languages,
  ArrowRight,
  Database,
  CheckCircle2,
  ExternalLink,
  Waves,
  Activity,
  Layers,
  Sparkles,
} from 'lucide-react';
import { LandingNav } from '../components/layout/LandingNav';
import { OceanBackground } from '../components/common/OceanBackground';
import { TrustedSourcesSection } from '../components/common/TrustedSourcesSection';

const CORE_MODULES = [
  {
    code: 'MOD-01',
    icon: MessageCircle,
    title: 'AI Hydrogeological Assistant',
    subtitle: 'Conversational RAG Engine',
    description:
      'Grounded natural-language inquiry interface synthesizing 6,500+ assessment units, aquifer characteristics, and recharge methodologies.',
    link: '/chat',
    actionLabel: 'Launch Assistant',
  },
  {
    code: 'MOD-02',
    icon: LineChart,
    title: 'Decadal Trend Analytics',
    subtitle: 'Empirical Telemetry & Metrics',
    description:
      'Multi-year time-series analysis comparing pre-monsoon and post-monsoon water table trajectories with GEC-2015 computation.',
    link: '/analytics',
    actionLabel: 'Explore Analytics',
  },
  {
    code: 'MOD-03',
    icon: MapIcon,
    title: 'GIS Hydrogeological Explorer',
    subtitle: 'National Spatial Mapping',
    description:
      'Interactive geospatial station mapping categorized into Safe, Semi-Critical, Critical, Over-Exploited, and Saline assessment units.',
    link: '/map',
    actionLabel: 'Open GIS Map',
  },
  {
    code: 'MOD-04',
    icon: FileText,
    title: 'Scientific PDF Intelligence',
    subtitle: 'Automated Document Synthesis',
    description:
      'Upload statutory CGWB bulletins, hydrogeological reports, and water resource surveys for instant contextual summarization and extraction.',
    link: '/documents',
    actionLabel: 'View Documents',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-ocean-bg text-ink-primary relative overflow-x-hidden selection:bg-ocean-aqua/20 selection:text-ink-primary">
      {/* Oceanic Background Atmosphere */}
      <OceanBackground />

      {/* Editorial Navigation */}
      <LandingNav />

      {/* Hero Section — Editorial Monograph Style */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pt-20 pb-28">
        {/* Scientific Metadata Pill */}
        <div className="flex flex-wrap items-center gap-3 animate-fade-in mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-card/90 border border-ocean-aqua/30 text-ocean-aqua font-mono text-[11px] tracking-wider uppercase backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-ocean-aqua animate-ping" />
            <span>CGWB Assessment 2024</span>
          </div>
          <span className="text-ocean-border hidden sm:inline">•</span>
          <span className="font-mono text-xs text-ink-secondary">
            7,098 Units Covered
          </span>
          <span className="text-ocean-border hidden sm:inline">•</span>
          <span className="font-mono text-xs text-ink-secondary">
            GEC-2015 Methodology
          </span>
          <span className="text-ocean-border hidden sm:inline">•</span>
          <span className="font-mono text-xs text-ink-secondary">
            Multi-Source Research
          </span>
        </div>

        {/* Oversized Editorial Monograph Headline */}
        <div className="max-w-5xl">
          <h1 className="font-display font-extrabold text-5xl sm:text-7xl lg:text-8xl tracking-tight text-ink-primary leading-[1.02] uppercase animate-editorial-reveal">
            Groundwater <br />
            <span className="text-ocean-aqua">Intelligence</span>
          </h1>

          <p className="mt-8 max-w-2xl text-lg sm:text-xl font-light text-ink-secondary leading-relaxed font-sans animate-fade-up">
            Understanding groundwater through data, research and artificial intelligence.
          </p>

          {/* Action CTAs */}
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              to="/chat"
              className="inline-flex items-center gap-2.5 rounded-xl bg-ocean-aqua text-ocean-bg px-7 py-3.5 text-sm font-semibold hover:bg-ocean-aqua/90 transition-all shadow-aqua group"
            >
              <span>Start Exploring</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-2 rounded-xl bg-ocean-card border border-ocean-border hover:border-ocean-aqua/50 px-6 py-3.5 text-sm font-medium text-ink-primary hover:text-ocean-aqua transition-all backdrop-blur-md shadow-subtle"
            >
              <LineChart className="h-4 w-4 text-ocean-aqua" />
              <span>Explore Research</span>
            </Link>
          </div>
        </div>

        {/* Monograph Fast Facts Grid */}
        <div className="mt-20 pt-10 border-t border-ocean-border/80 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 font-mono">
          <div>
            <span className="text-xs text-ink-muted uppercase tracking-wider block">
              Extractable Resource
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-ink-primary mt-1">
              449.08 <span className="text-xs font-normal text-ocean-aqua">BCM</span>
            </div>
            <p className="text-[11px] text-ink-secondary mt-1">
              National annual potential
            </p>
          </div>

          <div>
            <span className="text-xs text-ink-muted uppercase tracking-wider block">
              Annual Extraction
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-ink-primary mt-1">
              241.34 <span className="text-xs font-normal text-ocean-aqua">BCM</span>
            </div>
            <p className="text-[11px] text-ink-secondary mt-1">
              Agricultural & domestic draft
            </p>
          </div>

          <div>
            <span className="text-xs text-ink-muted uppercase tracking-wider block">
              Stage of Extraction
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-emerald-400 mt-1">
              59.23%
            </div>
            <p className="text-[11px] text-ink-secondary mt-1">
              Categorized Safe nationally
            </p>
          </div>

          <div>
            <span className="text-xs text-ink-muted uppercase tracking-wider block">
              Scheduled Languages
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-ocean-aqua mt-1">
              22 Languages
            </div>
            <p className="text-[11px] text-ink-secondary mt-1">
              Voice and multilingual dialogue
            </p>
          </div>
        </div>
      </section>

      {/* Core Architectural Modules */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 py-20 border-t border-ocean-border">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-ocean-aqua block mb-2">
              System Modules
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight">
              Integrated Groundwater Architecture
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-md">
            Purpose-built components powering research, resource classification, predictive modeling, and civic accessibility.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CORE_MODULES.map((mod) => (
            <Link
              key={mod.code}
              to={mod.link}
              className="p-8 rounded-2xl bg-ocean-card/70 border border-ocean-border hover:border-ocean-aqua/60 transition-all flex flex-col justify-between group shadow-card hover:shadow-elevated backdrop-blur-md"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="font-mono text-xs text-ocean-aqua tracking-widest">
                    {mod.code}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-ocean-surface border border-ocean-aqua/30 text-ocean-aqua flex items-center justify-center group-hover:scale-105 transition-transform shadow-aqua">
                    <mod.icon className="w-5 h-5" />
                  </div>
                </div>

                <span className="text-xs font-mono text-ink-muted uppercase tracking-wider block">
                  {mod.subtitle}
                </span>
                <h3 className="font-display text-xl font-bold text-ink-primary mt-1 group-hover:text-ocean-aqua transition-colors">
                  {mod.title}
                </h3>
                <p className="mt-3 text-xs sm:text-sm text-ink-secondary leading-relaxed font-sans">
                  {mod.description}
                </p>
              </div>

              <div className="mt-8 pt-4 border-t border-ocean-border flex items-center justify-between text-xs font-semibold text-ocean-aqua">
                <span>{mod.actionLabel}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trusted Sources Section */}
      <TrustedSourcesSection />

      {/* About & Institutional Mandate Section */}
      <section id="about" className="relative z-10 mx-auto max-w-7xl px-6 py-24 border-t border-ocean-border">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <span className="text-xs font-mono uppercase tracking-widest text-ocean-aqua block mb-2">
              National Mandate
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight leading-tight">
              Bridging Official Hydrogeology with Generative Intelligence
            </h2>
            <p className="mt-4 text-xs sm:text-sm text-ink-secondary leading-relaxed font-sans">
              IN-GRES AI was developed as an intelligent research platform in collaboration with the guidelines of the Central Ground Water Board (CGWB), Department of Water Resources, River Development and Ganga Rejuvenation, Ministry of Jal Shakti.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 text-xs text-ink-secondary">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Zero fabricated metrics — dynamic MongoDB queries only</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Strict statutory provenance and citation metadata</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Real-time multi-source web cross-verification</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-ocean-card/60 border border-ocean-border p-6 sm:p-8 backdrop-blur-md">
            <div className="font-mono text-xs text-ocean-aqua uppercase tracking-wider mb-4">
              GEC-2015 Categorization Standard
            </div>
            <div className="space-y-3">
              {[
                { cat: 'Safe', range: '<= 70% Extraction', color: 'text-emerald-400', desc: 'No significant long-term water level decline.' },
                { cat: 'Semi-Critical', range: '70% – 90% Extraction', color: 'text-amber-400', desc: 'Pre- or post-monsoon significant water level decline.' },
                { cat: 'Critical', range: '90% – 100% Extraction', color: 'text-orange-400', desc: 'Both pre- and post-monsoon water level decline.' },
                { cat: 'Over-Exploited', range: '> 100% Extraction', color: 'text-red-400', desc: 'Extraction exceeds annual replenishable recharge.' },
                { cat: 'Saline', range: 'Poor Quality Aquifers', color: 'text-purple-400', desc: 'High mineralization or electrical conductivity.' },
              ].map((item) => (
                <div key={item.cat} className="flex items-center justify-between p-3 rounded-xl bg-ocean-surface/60 border border-ocean-border text-xs">
                  <div>
                    <span className={`font-bold ${item.color}`}>{item.cat}</span>
                    <span className="text-ink-muted ml-2 text-[11px] font-mono">({item.range})</span>
                    <p className="text-[11px] text-ink-secondary mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="relative z-10 border-t border-ocean-border bg-ocean-surface/95 px-6 py-12 text-xs text-ink-secondary">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-ink-primary">
              <ShieldCheck className="w-4 h-4 text-ocean-aqua" />
              <span>IN-GRES AI • Indian Groundwater Resource Estimation System</span>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted max-w-lg">
              Official hydrological assessments referenced from the Central Ground Water Board (CGWB), Ministry of Jal Shakti, Government of India.
            </p>
          </div>

          <div className="flex items-center gap-6 font-mono text-xs">
            <Link to="/chat" className="hover:text-ocean-aqua transition-colors">
              Assistant
            </Link>
            <Link to="/analytics" className="hover:text-ocean-aqua transition-colors">
              Analytics
            </Link>
            <Link to="/map" className="hover:text-ocean-aqua transition-colors">
              GIS Explorer
            </Link>
            <Link to="/documents" className="hover:text-ocean-aqua transition-colors">
              Reports
            </Link>
            <a
              href="https://cgwb.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-ocean-aqua hover:underline"
            >
              <span>cgwb.gov.in</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
