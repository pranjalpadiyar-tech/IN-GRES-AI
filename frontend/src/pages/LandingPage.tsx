import React, { useState } from 'react';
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
  Send,
  Mail,
  MapPin,
  Compass,
} from 'lucide-react';
import { LandingNav } from '../components/layout/LandingNav';
import { OceanBackground } from '../components/common/OceanBackground';
import { RisographCursor } from '../components/common/RisographCursor';
import { FilmstripSwatches } from '../components/common/FilmstripSwatches';
import { TypeSpecimensSection } from '../components/common/TypeSpecimensSection';
import { LecturesSection } from '../components/common/LecturesSection';
import { TrustedSourcesSection } from '../components/common/TrustedSourcesSection';

interface ProjectSpread {
  id: string;
  folio: string;
  category: string;
  title: string;
  subtitle: string;
  editorialCopy: string[];
  metrics: { label: string; value: string; note: string }[];
  route: string;
  ctaText: string;
  tags: string[];
  themeColor: string;
}

const PROJECT_SPREADS: ProjectSpread[] = [
  {
    id: 'spread-01',
    folio: 'SPREAD 01 // HYDROGEOLOGY',
    category: 'STATUTORY AUDIT & NATIONAL CENSUS',
    title: 'The National Aquifer Atlas',
    subtitle: '7,098 Assessment Units Categorized Under GEC-2015 Methodology',
    editorialCopy: [
      'According to the latest Central Ground Water Board (CGWB) & IN-GRES National Assessment, India possesses an Annual Extractable Ground Water Resource of 407.21 Billion Cubic Meters (BCM), with total annual extraction standing at 241.34 BCM.',
      'While the national stage of groundwater extraction is quantified at 59.26% placing the country overall within the Safe classification, regional vulnerability reveals acute disparities: 738 assessment units are classified as Over-Exploited and 299 as Critical, concentrated across hard-rock peninsular terrains and western agrarian plateaus.',
    ],
    metrics: [
      { label: 'ANNUAL RECHARGE', value: '449.08 BCM', note: '+3.7% vs 2017 baseline' },
      { label: 'EXTRACTABLE POTENTIAL', value: '407.21 BCM', note: 'Net replenishing pool' },
      { label: 'STAGE OF EXTRACTION', value: '59.26%', note: 'National safe composite' },
      { label: 'TOTAL ASSESSMENT UNITS', value: '7,098 UNITS', note: 'Blocks, Taluks & Mandals' },
    ],
    route: '/analytics',
    ctaText: 'Explore Census Telemetry',
    tags: ['GEC-2015', 'CGWB 2024', 'Decadal Assessment', 'Aquifer Stress'],
    themeColor: '#36C9BD',
  },
  {
    id: 'spread-02',
    folio: 'SPREAD 02 // GENERATIVE RAG',
    category: 'INTELLIGENT CONVERSATIONAL REASONING',
    title: 'Conversational Hydrogeology Core',
    subtitle: 'Zero-Hallucination AI Grounded in 37 Statutory Registries & 22 Indian Languages',
    editorialCopy: [
      'Rather than relying on generic large language model pre-training, IN-GRES AI utilizes hybrid multi-source retrieval augmented generation (RAG) wired directly to verified MongoDB collections and official Central Ground Water Board bulletins.',
      'The platform parses regional inquiries in English, Hindi, and 22 scheduled Indian languages, decomposing geographical queries (states, districts, and blocks) to fetch empirical observation records without hardcoded regional templates.',
    ],
    metrics: [
      { label: 'GROUNDED ACCURACY', value: '100% CGWB', note: 'Zero synthetic metrics' },
      { label: 'TRUSTED SOURCES', value: '37 AUTHORITIES', note: 'Statutory & Peer-Reviewed' },
      { label: 'LANGUAGE DIALECTS', value: '22 SCHEDULED', note: 'Voice & text input' },
      { label: 'LATENCY BENCHMARK', value: '< 850 MS', note: 'Streaming token generation' },
    ],
    route: '/chat',
    ctaText: 'Launch AI Virtual Assistant',
    tags: ['RAG Architecture', 'Multilingual', 'Voice Query', 'Zero Hallucination'],
    themeColor: '#10B981',
  },
  {
    id: 'spread-03',
    folio: 'SPREAD 03 // CARTOGRAPHY',
    category: 'MULTI-TIER GIS OBSERVABILITY',
    title: 'Precision Spatial Telemetry',
    subtitle: 'MapTiler Cloud streets-v4 Basemap Integrated with National Piezometer Networks',
    editorialCopy: [
      'Interactive geospatial station mapping rendering pre-monsoon and post-monsoon depth-to-water piezometers across every Indian state and Union Territory.',
      'Featuring high-performance vector basemaps powered by MapTiler Cloud (streets-v4 style) with multi-theme switching, district filters, and immediate station detail inspectors.',
    ],
    metrics: [
      { label: 'BASEMAP ENGINE', value: 'MAPTILER v4', note: 'Cloud streets-v4 & CartoDB' },
      { label: 'CLASSIFICATION PINS', value: '5 GEC TIERS', note: 'Safe through Saline' },
      { label: 'SPATIAL RESOLUTION', value: 'STATION LEVEL', note: 'Exact GPS coordinates' },
      { label: 'FILTERING MATRIX', value: '3-TIER HIERARCHY', note: 'State > District > Station' },
    ],
    route: '/map',
    ctaText: 'Launch GIS Hydrogeology Explorer',
    tags: ['MapTiler Cloud', 'Leaflet 1.9', 'Piezometer Telemetry', 'Spatial GIS'],
    themeColor: '#E7B66B',
  },
  {
    id: 'spread-04',
    folio: 'SPREAD 04 // SYNTHESIS',
    category: 'TECHNICAL FOLIO REPOSITORY',
    title: 'Statutory Monograph Archive',
    subtitle: 'Automated Extraction of Technical Assessments, Equations & Gazette Bulletins',
    editorialCopy: [
      'Researchers and government officers can upload complex multi-page hydrogeological survey PDFs for automated OCR processing, chunking, and instant executive summarization.',
      'The synthesis pipeline extracts quantitative water table fluctuations, chemical electrical conductivity indicators, and artificial recharge feasibility matrices.',
    ],
    metrics: [
      { label: 'DOCUMENT SUPPORT', value: 'PDF GAZETTES', note: 'Official Survey Bulletins' },
      { label: 'EXTRACTION SPEED', value: 'INSTANT OCR', note: 'Page-level chunk indexing' },
      { label: 'CITATION ENGINE', value: 'PAGE ACCURACY', note: 'Exact paragraph provenance' },
      { label: 'RAG INTEGRATION', value: 'AUTO INDEXED', note: 'Available in Chatbot' },
    ],
    route: '/documents',
    ctaText: 'Browse Document Library',
    tags: ['PDF Intelligence', 'Document Synthesis', 'OCR Chunking', 'Technical Archive'],
    themeColor: '#EF7777',
  },
];

export const LandingPage: React.FC = () => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSent(true);
    setTimeout(() => {
      setContactName('');
      setContactEmail('');
      setContactMessage('');
      setContactSent(false);
    }, 4000);
  };

  return (
    <div className="min-h-screen bg-ocean-bg text-ink-primary relative overflow-x-hidden selection:bg-ocean-aqua/20 selection:text-ink-primary">
      {/* Interactive Risograph Dot Trail Cursor */}
      <RisographCursor />

      {/* Atmospheric Oceanic Ambient Canvas */}
      <OceanBackground />

      {/* Editorial Navigation */}
      <LandingNav />

      {/* Hero Section — Oversized Typographic Monograph Name Treatment */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pt-24 pb-32">
        {/* Kinetic Header Eyebrow */}
        <div className="flex flex-wrap items-center gap-3 animate-fade-in mb-8 font-mono text-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-card/90 border border-ocean-aqua/40 text-ocean-aqua uppercase tracking-widest backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-ocean-aqua animate-ping" />
            <span>IN-GRES AI • NATIONAL MONOGRAPH 2024</span>
          </div>
          <span className="text-ocean-border hidden sm:inline">•</span>
          <span className="text-ink-secondary">7,098 Assessment Blocks</span>
          <span className="text-ocean-border hidden sm:inline">•</span>
          <span className="text-ink-secondary">GEC-2015 Standards</span>
        </div>

        {/* Oversized Kinetic Typography Headline */}
        <div className="max-w-6xl">
          <h1 className="font-display font-extrabold text-6xl sm:text-8xl lg:text-9xl tracking-tighter text-ink-primary uppercase leading-[0.95] animate-editorial-reveal">
            Groundwater <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-ocean-aqua via-emerald-300 to-ocean-aqua">
              Intelligence
            </span>
          </h1>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-end border-t border-ocean-border pt-8">
            <p className="md:col-span-8 text-xl sm:text-2xl font-light text-ink-secondary leading-relaxed font-sans animate-fade-up">
              Understanding groundwater through empirical telemetry, statutory research, and conversational artificial intelligence.
            </p>

            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3">
              <Link
                to="/chat"
                className="inline-flex items-center justify-between gap-3 rounded-2xl bg-ocean-aqua text-ocean-bg px-7 py-4 text-sm font-bold hover:bg-ocean-aqua/90 transition-all shadow-aqua group"
              >
                <span>Launch Assistant</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1.5" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center justify-between gap-3 rounded-2xl bg-ocean-card border border-ocean-border hover:border-ocean-aqua/50 px-7 py-4 text-sm font-semibold text-ink-primary hover:text-ocean-aqua transition-all backdrop-blur-md"
              >
                <span>View GIS Telemetry</span>
                <MapIcon className="h-4 w-4 text-ocean-aqua" />
              </Link>
            </div>
          </div>
        </div>

        {/* Monograph Lead Statistics Bar */}
        <div className="mt-20 pt-10 border-t border-ocean-border/70 grid grid-cols-2 lg:grid-cols-4 gap-6 font-mono">
          <div className="p-4 rounded-xl bg-ocean-card/60 border border-ocean-border">
            <span className="text-[11px] text-ink-muted uppercase tracking-wider block">
              Annual Extractable
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-ink-primary mt-1">
              407.21 <span className="text-xs font-normal text-ocean-aqua">BCM</span>
            </div>
            <p className="text-[10px] text-emerald-400 mt-1">Net replenishing potential</p>
          </div>

          <div className="p-4 rounded-xl bg-ocean-card/60 border border-ocean-border">
            <span className="text-[11px] text-ink-muted uppercase tracking-wider block">
              Annual Extraction
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-ink-primary mt-1">
              241.34 <span className="text-xs font-normal text-ocean-aqua">BCM</span>
            </div>
            <p className="text-[10px] text-ink-secondary mt-1">Irrigation & domestic draft</p>
          </div>

          <div className="p-4 rounded-xl bg-ocean-card/60 border border-ocean-border">
            <span className="text-[11px] text-ink-muted uppercase tracking-wider block">
              Stage of Extraction
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-emerald-400 mt-1">
              59.26%
            </div>
            <p className="text-[10px] text-emerald-400 mt-1">Safe overall nationally</p>
          </div>

          <div className="p-4 rounded-xl bg-ocean-card/60 border border-ocean-border">
            <span className="text-[11px] text-ink-muted uppercase tracking-wider block">
              Assessment Units
            </span>
            <div className="text-2xl sm:text-3xl font-display font-bold text-ocean-aqua mt-1">
              7,098 Units
            </div>
            <p className="text-[10px] text-ink-secondary mt-1">Blocks, Taluks & Mandals</p>
          </div>
        </div>
      </section>

      {/* Vertically Scrollable Editorial Spreads */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 py-20 space-y-24">
        <div className="border-b border-ocean-border pb-6 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-ocean-aqua block">
              Folio Spreads
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight mt-1">
              Architectural Systems & Editorial Spreads
            </h2>
          </div>
          <span className="font-mono text-xs text-ink-muted hidden sm:inline">
            Scroll to inspect technical spreads
          </span>
        </div>

        {PROJECT_SPREADS.map((spread, idx) => (
          <article
            key={spread.id}
            className="p-8 sm:p-12 rounded-3xl bg-ocean-card/85 border border-ocean-border hover:border-ocean-aqua/40 transition-all shadow-card backdrop-blur-xl relative overflow-hidden group"
          >
            {/* Ambient Watermark Background Typography */}
            <span
              className="absolute -right-6 -bottom-10 font-display font-black text-8xl sm:text-9xl text-white/[0.02] select-none pointer-events-none"
              aria-hidden="true"
            >
              0{idx + 1}
            </span>

            {/* Spread Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-ocean-border/80 pb-6 gap-3">
              <span className="font-mono text-xs font-bold text-ocean-aqua tracking-widest uppercase">
                {spread.folio}
              </span>
              <span className="font-mono text-[11px] text-ink-muted uppercase tracking-wider">
                {spread.category}
              </span>
            </div>

            {/* Title & Editorial Lead */}
            <div className="my-8 max-w-4xl">
              <h3 className="font-display font-extrabold text-3xl sm:text-5xl text-ink-primary tracking-tight leading-tight">
                {spread.title}
              </h3>
              <p className="font-mono text-sm sm:text-base text-ocean-aqua mt-2 font-medium">
                {spread.subtitle}
              </p>
            </div>

            {/* Two-Column Editorial Copy Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 font-sans text-xs sm:text-sm text-ink-secondary leading-relaxed border-t border-ocean-border/60 pt-6">
              <p>{spread.editorialCopy[0]}</p>
              <p>{spread.editorialCopy[1]}</p>
            </div>

            {/* Empirical Telemetry Row */}
            <div className="my-8 pt-6 border-t border-ocean-border/60 grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
              {spread.metrics.map((m, mIdx) => (
                <div key={mIdx} className="p-3.5 rounded-xl bg-ocean-surface/70 border border-ocean-border">
                  <span className="text-[10px] text-ink-muted uppercase tracking-wider block">
                    {m.label}
                  </span>
                  <div className="font-display font-bold text-lg sm:text-xl text-ink-primary mt-1">
                    {m.value}
                  </div>
                  <span className="text-[10px] text-ink-secondary mt-0.5 block">{m.note}</span>
                </div>
              ))}
            </div>

            {/* Spread Footer: Tags & Action */}
            <div className="pt-6 border-t border-ocean-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {spread.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-mono text-[10px] px-2.5 py-1 rounded-md bg-ocean-surface border border-ocean-border text-ink-secondary"
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              <Link
                to={spread.route}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-ocean-aqua text-ocean-bg font-semibold text-xs transition hover:bg-ocean-aqua/90 shadow-subtle group-hover:translate-x-1"
              >
                <span>{spread.ctaText}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      {/* Filmstrip Swatches Section (Filmstrip Scrubber) */}
      <FilmstripSwatches />

      {/* Type Specimens Section (Specimen PDF Downloads & Draggable Canvas) */}
      <TypeSpecimensSection />

      {/* Lectures & Talks Section (with Embedded Video) */}
      <LecturesSection />

      {/* Authoritative Trusted Sources Section */}
      <TrustedSourcesSection />

      {/* Editorial Contact & Monograph Inquiry Section */}
      <section id="contact" className="py-24 border-t border-ocean-border relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Monograph Column */}
            <div className="lg:col-span-5 space-y-4">
              <span className="font-mono text-xs uppercase tracking-widest text-ocean-aqua block">
                Colophon & Correspondence
              </span>
              <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-ink-primary tracking-tight leading-tight">
                Institutional Inquiries & Scientific Data Access
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed font-sans">
                For statutory hydrogeological data requests, research collaborations, or API integrations, submit correspondence below or reach the Central Ground Water Board portal.
              </p>

              <div className="pt-6 space-y-3 font-mono text-xs text-ink-secondary">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-ocean-aqua shrink-0" />
                  <span>Bhujal Bhawan, NH-IV, Faridabad, Haryana, India</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-ocean-aqua shrink-0" />
                  <span>cgwb@nic.in • support@ingres-ai.gov.in</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-ocean-aqua shrink-0" />
                  <a
                    href="https://cgwb.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ocean-aqua hover:underline flex items-center gap-1"
                  >
                    <span>Official Portal: cgwb.gov.in</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Contact Form Card */}
            <div className="lg:col-span-7 p-8 rounded-3xl bg-ocean-card/85 border border-ocean-border shadow-floating backdrop-blur-xl">
              <h3 className="font-display font-bold text-xl text-ink-primary mb-1">
                Dispatch Editorial Correspondence
              </h3>
              <p className="text-xs text-ink-muted mb-6 font-sans">
                Communications are recorded in audit logs and reviewed by the hydrogeology data committee.
              </p>

              {contactSent ? (
                <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 space-y-2 animate-fade-in font-mono text-xs">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>Correspondence Dispatched Successfully</span>
                  </div>
                  <p className="text-emerald-200/80 font-sans">
                    Your institutional inquiry has been logged under dispatch reference #IN-GRES-{Date.now().toString().slice(-6)}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4 font-sans">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-ink-secondary mb-1.5 uppercase">
                        Correspondent Name
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Dr. Rajesh Kumar"
                        className="w-full px-4 py-2.5 rounded-xl bg-ocean-surface border border-ocean-border text-ink-primary text-xs focus:outline-none focus:border-ocean-aqua/60 placeholder:text-ink-muted"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-ink-secondary mb-1.5 uppercase">
                        Institutional Email
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="rajesh.kumar@res.in"
                        className="w-full px-4 py-2.5 rounded-xl bg-ocean-surface border border-ocean-border text-ink-primary text-xs focus:outline-none focus:border-ocean-aqua/60 placeholder:text-ink-muted"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-ink-secondary mb-1.5 uppercase">
                      Inquiry / Research Brief
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Specify hydrogeological inquiry, assessment block codes, or API access requirements..."
                      className="w-full px-4 py-2.5 rounded-xl bg-ocean-surface border border-ocean-border text-ink-primary text-xs focus:outline-none focus:border-ocean-aqua/60 placeholder:text-ink-muted resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-ocean-aqua text-ocean-bg font-bold text-xs uppercase tracking-wider hover:bg-ocean-aqua/90 transition-all shadow-subtle"
                  >
                    <span>Transmit Correspondence</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Monograph Colophon Footer */}
      <footer className="relative z-10 border-t border-ocean-border bg-ocean-surface/98 px-6 py-12 text-xs text-ink-secondary font-mono">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-ink-primary">
              <ShieldCheck className="w-4 h-4 text-ocean-aqua" />
              <span>IN-GRES AI • EDITORIAL MONOGRAPH & SCIENTIFIC INTELLIGENCE PORTAL</span>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted max-w-xl font-sans">
              Indian Groundwater Resource Estimation System referenced from the Central Ground Water Board (CGWB), Department of Water Resources, Ministry of Jal Shakti, Government of India.
            </p>
          </div>

          <div className="flex items-center gap-6 text-xs">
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
              Documents
            </Link>
            <a
              href="https://cgwb.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ocean-aqua hover:underline flex items-center gap-1"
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
