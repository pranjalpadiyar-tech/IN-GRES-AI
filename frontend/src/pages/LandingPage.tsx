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
} from 'lucide-react';
import { LandingNav } from '../components/layout/LandingNav';

const FEATURES = [
  {
    icon: MessageCircle,
    title: 'INGRES AI Virtual Assistant',
    body: "Natural-language groundwater inquiries backed by verified CGWB assessments, state hydrogeological bulletins, and real-time streaming RAG.",
    link: '/chat',
  },
  {
    icon: LineChart,
    title: 'Historical Decadal Analytics',
    body: 'Explore seasonal, pre-monsoon, and post-monsoon water level trajectories across Indian states and assessment units with CSV export.',
    link: '/analytics',
  },
  {
    icon: MapIcon,
    title: 'Interactive GIS Hydrogeology Map',
    body: 'Categorized assessment units (Safe, Semi-Critical, Critical, Over-Exploited, Saline) mapped nationwide with district filtering.',
    link: '/map',
  },
  {
    icon: FileText,
    title: 'Groundwater PDF Report Intelligence',
    body: 'Upload official groundwater assessments and CGWB survey reports for automatic synthesis, key takeaways, and question-answering.',
    link: '/documents',
  },
  {
    icon: ShieldCheck,
    title: 'Statutory Verified Sources',
    body: 'Every finding cites specific statutory documents, publication year, and official portal references for trustworthy institutional decisions.',
    link: '/chat',
  },
  {
    icon: Languages,
    title: '22 Official Indian Languages',
    body: 'Full conversational and voice input support in Hindi, English, and all scheduled regional languages across India.',
    link: '/chat',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <main className="min-h-screen bg-background">
      <LandingNav />

      {/* Hero Section */}
      <section className="mx-auto flex max-w-6xl flex-col items-center justify-center px-6 pb-20 pt-16 text-center">
        <span className="animate-fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-secondary">
          <Database className="h-3.5 w-3.5" />
          Central Ground Water Board (CGWB) • IN-GRES Intelligence
        </span>

        <h1
          className="animate-fade-up text-balance text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-primary leading-[1.15]"
          style={{ animationDelay: '0.05s' }}
        >
          Groundwater Intelligence for India,
          <br />
          <span className="text-secondary">Powered by IN-GRES AI.</span>
        </h1>

        <p
          className="animate-fade-up mt-6 max-w-2xl text-balance text-sm sm:text-base leading-relaxed text-ink-secondary"
          style={{ animationDelay: '0.12s' }}
        >
          An enterprise virtual assistant designed for researchers, government authorities, and citizens to explore verified hydrogeological resources, historical trends, and scientific groundwater assessments.
        </p>

        <div
          className="animate-fade-up mt-8 flex flex-col items-center gap-3.5 sm:flex-row"
          style={{ animationDelay: '0.2s' }}
        >
          <Link
            to="/chat"
            className="group inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark shadow-card"
          >
            <span>Start Conversation</span>
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
          <Link
            to="/map"
            className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-6 py-3 text-sm font-semibold text-ink-primary hover:bg-surface-elevated transition shadow-subtle"
          >
            <MapIcon className="h-4 w-4 text-secondary" />
            <span>View GIS Map</span>
          </Link>
        </div>

        {/* Feature Badges */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-xs text-ink-secondary font-medium">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-status-success" />
            6,500+ Assessment Units
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-status-success" />
            22 Indian Languages
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-status-success" />
            Grounded RAG with Citations
          </span>
        </div>
      </section>

      {/* Capabilities Section */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-12 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">
            Capabilities
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">
            Enterprise-Grade Groundwater Analytics & Assistance
          </h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Link
              key={feature.title}
              to={feature.link}
              className="group rounded-2xl border border-surface-border bg-surface p-6 shadow-card transition hover:border-secondary hover:shadow-elevated flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-secondary flex items-center justify-center">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-ink-primary group-hover:text-primary transition-colors">
                  {feature.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-ink-secondary">
                  {feature.body}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs text-secondary font-semibold group-hover:translate-x-1 transition-transform">
                <span>Explore tool</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Institutional Banner */}
      <section className="mx-auto max-w-4xl px-6 pb-24 text-center">
        <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-8 sm:p-12 shadow-card">
          <h2 className="text-2xl font-bold text-primary">
            Ready to explore verified groundwater intelligence?
          </h2>
          <p className="mx-auto mt-2.5 max-w-lg text-xs sm:text-sm text-ink-secondary leading-relaxed">
            Access real-time RAG consultations, download state assessments, and run interactive unit analyses.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/chat"
              className="rounded-xl bg-primary px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:bg-primary-dark shadow-subtle"
            >
              Launch Virtual Assistant
            </Link>
            <Link
              to="/analytics"
              className="rounded-xl border border-surface-border bg-surface px-6 py-2.5 text-xs sm:text-sm font-semibold text-ink-primary transition hover:bg-surface-elevated"
            >
              Browse Analytics
            </Link>
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer className="border-t border-surface-border bg-surface px-6 py-8 text-center text-xs text-ink-secondary">
        <p className="font-medium text-ink-primary">
          INGRES Virtual Assistant • Indian Groundwater Resource Estimation System
        </p>
        <p className="mt-1 text-ink-muted">
          Groundwater assessment data provided in accordance with the Central Ground Water Board (CGWB), Ministry of Jal Shakti, Government of India.
        </p>
      </footer>
    </main>
  );
};

export default LandingPage;
