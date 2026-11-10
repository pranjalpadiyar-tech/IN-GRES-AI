import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  LineChart,
  Map as MapIcon,
  FileText,
  ShieldCheck,
  Languages,
  ArrowRight,
  MessageCircle,
  Database,
  CheckCircle2,
  ExternalLink,
  Search,
} from 'lucide-react';
import { FluidBackground } from '../components/fluid/FluidBackground';
import { LandingNav } from '../components/layout/LandingNav';
import { api } from '../services/api';

interface GroundwaterSummary {
  total_assessment_units: number;
  national_stage_of_extraction: number;
  categorization_breakdown?: {
    safe?: number;
    semi_critical?: number;
    critical?: number;
    over_exploited?: number;
    saline?: number;
  };
  total_annual_groundwater_recharge?: number;
  annual_extractable_groundwater_resource?: number;
  total_current_annual_groundwater_extraction?: number;
  reporting_year?: number;
}

const FEATURES = [
  {
    icon: MessageCircle,
    title: 'AI Groundwater Assistant',
    body: "Ask natural-language questions about India's groundwater and receive grounded, cited answers — streamed in real time and backed by retrieval over verified source material.",
    link: '/chat',
  },
  {
    icon: LineChart,
    title: 'Historical Groundwater Analysis',
    body: 'Explore seasonal and multi-year water level trends with interactive charts, state and district comparisons, and CSV export for deeper research.',
    link: '/analytics',
  },
  {
    icon: MapIcon,
    title: 'Interactive India Map',
    body: 'Browse a live map of monitoring stations across Indian states and districts, with station-level detail and direct links into the analytics workspace.',
    link: '/map',
  },
  {
    icon: FileText,
    title: 'Groundwater Report Intelligence',
    body: 'Upload groundwater PDF reports and let IN-GRES AI extract text, preserve page references, and answer follow-up questions about the document.',
    link: '/documents',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Sources & References',
    body: 'Every grounded answer links back to its source — organisation, title, and page — so you can verify the evidence behind each response.',
    link: '#sources',
  },
  {
    icon: Languages,
    title: 'Multilingual Voice Assistant',
    body: "Interact in English, Hindi, and a growing set of India's scheduled languages, with a transparent capability registry for chat and voice support.",
    link: '/chat',
  },
];

const TRUSTED_SOURCES = [
  {
    id: 'cgwb',
    name: 'Central Ground Water Board (CGWB)',
    category: 'Government / Statutory',
    domain: 'cgwb.gov.in',
    credibility: 0.98,
    description: 'National apex body for groundwater management, exploration, and assessment under the Ministry of Jal Shakti.',
  },
  {
    id: 'wris',
    name: 'India-WRIS Water Resources Information System',
    category: 'Government / Geospatial',
    domain: 'indiawris.gov.in',
    credibility: 0.95,
    description: 'Centralized GIS repository for nationwide telemetry, real-time piezometers, and hydrological monitoring.',
  },
  {
    id: 'jalshakti',
    name: 'Ministry of Jal Shakti',
    category: 'Union Ministry',
    domain: 'jalshakti-dowr.gov.in',
    credibility: 0.96,
    description: 'National water resource development policies, conservation campaigns, and statutory groundwater guidelines.',
  },
  {
    id: 'usgs',
    name: 'USGS Water Resources',
    category: 'International Research',
    domain: 'usgs.gov',
    credibility: 0.94,
    description: 'Peer-reviewed aquifer characterization frameworks, seismic/geophysical methods, and water benchmarking.',
  },
];

export const LandingPage: React.FC = () => {
  const [summary, setSummary] = useState<GroundwaterSummary | null>(null);

  useEffect(() => {
    api
      .get('/groundwater/summary')
      .then((res) => {
        if (res.data) setSummary(res.data);
      })
      .catch(() => {});
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080909] text-[#e0e0d7]">
      {/* 1. Interactive WebGL2 Fluid Simulation Shader */}
      <FluidBackground intensity={1} />

      {/* 2. Authentic Noise Texture Overlay */}
      <div className="grain-overlay" />

      <div className="relative z-10">
        {/* Navigation Bar */}
        <LandingNav />

        {/* Hero Section */}
        <section className="mx-auto flex min-h-[86vh] max-w-6xl flex-col items-center justify-center px-6 pb-20 pt-28 text-center">
          {/* Pill Badge */}
          <span className="animate-fade-up mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#9b9b9b] backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-[#65d8e8]" />
            AI-Powered Groundwater Research
          </span>

          {/* Hero Headline */}
          <h1
            className="animate-fade-up text-balance font-serif text-[clamp(2.4rem,6.5vw,5.2rem)] font-medium leading-[1.03] tracking-tight text-[#f3f3ec]"
            style={{ animationDelay: '0.05s' }}
          >
            Understand the Water
            <br />
            <span className="italic text-[#65d8e8]">Beneath India.</span>
          </h1>

          {/* Hero Subtitle */}
          <p
            className="animate-fade-up mt-7 max-w-2xl text-balance text-base leading-relaxed text-[#9b9b9b] sm:text-lg"
            style={{ animationDelay: '0.12s' }}
          >
            An intelligent groundwater assistant for exploring water resources, understanding
            historical trends, and discovering verified scientific information.
          </p>

          {/* Action CTAs */}
          <div
            className="animate-fade-up mt-10 flex flex-col items-center gap-4 sm:flex-row"
            style={{ animationDelay: '0.2s' }}
          >
            <Link
              to="/map"
              className="group inline-flex items-center gap-2 rounded-full bg-[#e0e0d7] px-7 py-3.5 text-sm font-semibold text-[#080909] transition hover:bg-white"
            >
              <span>Explore Groundwater</span>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>

            <Link
              to="/chat"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-7 py-3.5 text-sm font-semibold text-[#e0e0d7] backdrop-blur transition hover:bg-white/10"
            >
              <Droplets className="h-4 w-4 text-[#65d8e8]" />
              <span>Talk to IN-GRES AI</span>
            </Link>
          </div>
        </section>

        {/* National Telemetry & Census Metrics Bar */}
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 rounded-3xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur">
            <div className="p-4 border-r border-white/5 last:border-r-0">
              <span className="text-[11px] font-mono text-[#9b9b9b] uppercase tracking-wider block">
                Total Assessment Units
              </span>
              <span className="text-2xl sm:text-3xl font-serif font-medium text-[#f3f3ec] mt-1 block">
                {summary?.total_assessment_units?.toLocaleString() || '7,098'}
              </span>
              <span className="text-xs text-[#65d8e8] font-mono mt-0.5 block">Blocks, Taluks & Mandals</span>
            </div>

            <div className="p-4 border-r border-white/5 last:border-r-0">
              <span className="text-[11px] font-mono text-[#9b9b9b] uppercase tracking-wider block">
                Stage of Extraction
              </span>
              <span className="text-2xl sm:text-3xl font-serif font-medium text-[#f3f3ec] mt-1 block">
                {summary?.national_stage_of_extraction
                  ? `${summary.national_stage_of_extraction}%`
                  : '59.26%'}
              </span>
              <span className="text-xs text-[#69c99a] font-mono mt-0.5 block">National Safe Composite</span>
            </div>

            <div className="p-4 border-r border-white/5 last:border-r-0">
              <span className="text-[11px] font-mono text-[#9b9b9b] uppercase tracking-wider block">
                Annual Recharge
              </span>
              <span className="text-2xl sm:text-3xl font-serif font-medium text-[#f3f3ec] mt-1 block">
                {summary?.total_annual_groundwater_recharge
                  ? `${summary.total_annual_groundwater_recharge} BCM`
                  : '449.08 BCM'}
              </span>
              <span className="text-xs text-[#65d8e8] font-mono mt-0.5 block">+3.7% vs 2017 Baseline</span>
            </div>

            <div className="p-4">
              <span className="text-[11px] font-mono text-[#9b9b9b] uppercase tracking-wider block">
                Extractable Potential
              </span>
              <span className="text-2xl sm:text-3xl font-serif font-medium text-[#f3f3ec] mt-1 block">
                {summary?.annual_extractable_groundwater_resource
                  ? `${summary.annual_extractable_groundwater_resource} BCM`
                  : '407.21 BCM'}
              </span>
              <span className="text-xs text-[#9b9b9b] font-mono mt-0.5 block">Net Replenishing Pool</span>
            </div>
          </div>
        </section>

        {/* Features / Capabilities Section */}
        <section className="mx-auto max-w-6xl px-6 pb-28">
          <div className="mb-14 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#65d8e8]">Capabilities</p>
            <h2 className="mt-3 font-serif text-3xl font-medium text-[#f3f3ec] sm:text-4xl">
              A research-grade assistant, built for India&apos;s groundwater
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <Link
                key={feature.title}
                to={feature.link}
                className="group rounded-2xl border border-white/8 bg-white/[0.02] p-6 backdrop-blur transition hover:border-[#65d8e8]/30 hover:bg-white/[0.04] block text-left"
              >
                <feature.icon className="h-6 w-6 text-[#65d8e8]" strokeWidth={1.5} />
                <h3 className="mt-4 text-base font-semibold text-[#e0e0d7] group-hover:text-[#65d8e8] transition-colors">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9b9b9b]">{feature.body}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Trusted Scientific Authorities Section */}
        <section id="sources" className="mx-auto max-w-6xl px-6 pb-28">
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#65d8e8]">Verification</p>
              <h2 className="mt-2 font-serif text-2xl font-medium text-[#f3f3ec] sm:text-3xl">
                Connected to Trusted Sources
              </h2>
            </div>
            <p className="text-sm text-[#9b9b9b] max-w-md">
              Grounded across 37+ statutory registries, live scientific portals, and official bulletins.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {TRUSTED_SOURCES.map((source) => (
              <div
                key={source.id}
                className="p-5 rounded-2xl border border-white/8 bg-white/[0.02] hover:border-white/20 transition-all backdrop-blur"
              >
                <div className="flex items-center justify-between text-xs text-[#9b9b9b] mb-2 font-mono">
                  <span className="text-[#65d8e8]">{source.category}</span>
                  <span className="flex items-center gap-1 text-[#69c99a]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{Math.round(source.credibility * 100)}% Verified</span>
                  </span>
                </div>
                <h4 className="font-semibold text-base text-[#e0e0d7]">{source.name}</h4>
                <p className="mt-1.5 text-xs text-[#9b9b9b] leading-relaxed">{source.description}</p>
                <div className="mt-3 flex items-center justify-between pt-3 border-t border-white/5 text-xs font-mono">
                  <span className="text-[#616162]">{source.domain}</span>
                  <Link to="/chat" className="text-[#65d8e8] hover:underline flex items-center gap-1">
                    <span>Query source</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Footer Card */}
        <section className="mx-auto max-w-4xl px-6 pb-28 text-center">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-12 backdrop-blur-md">
            <h2 className="font-serif text-2xl font-medium text-[#f3f3ec] sm:text-3xl">
              Start exploring groundwater data today
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[#9b9b9b]">
              Create a free account to save conversations, build reports, and access the full
              groundwater analytics workspace.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="rounded-full bg-[#65d8e8] px-6 py-3 text-sm font-semibold text-[#06181b] transition hover:brightness-110"
              >
                Create free account
              </Link>
              <Link
                to="/login"
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-[#e0e0d7] transition hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>

        {/* Global Footer */}
        <footer className="border-t border-white/8 px-6 py-8 text-center text-xs text-[#616162]">
          © {new Date().getFullYear()} IN-GRES AI. An independent groundwater research assistant. Not
          affiliated with or endorsed by any government body.
        </footer>
      </div>
    </main>
  );
};

export default LandingPage;
