import React from 'react';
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
} from 'lucide-react';
import { FluidBackground } from '../components/fluid/FluidBackground';
import { LandingNav } from '../components/layout/LandingNav';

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
    link: '/chat',
  },
  {
    icon: Languages,
    title: 'Multilingual Voice Assistant',
    body: "Interact in English, Hindi, and a growing set of India's scheduled languages, with a transparent capability registry for chat and voice support.",
    link: '/chat',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080909]">
      <FluidBackground intensity={1} />
      <div className="relative z-10">
        <LandingNav />

        {/* Hero Section */}
        <section className="mx-auto flex min-h-[86vh] max-w-6xl flex-col items-center justify-center px-6 pb-20 pt-24 text-center">
          <span className="animate-fade-up mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#9b9b9b] backdrop-blur shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#65d8e8] animate-pulse" />
            AI-Powered Groundwater Research
          </span>

          <h1
            className="animate-fade-up text-balance font-serif text-[clamp(2.5rem,6.8vw,5.4rem)] font-medium leading-[1.03] tracking-tight text-[#f3f3ec]"
            style={{ animationDelay: '0.05s' }}
          >
            Understand the Water
            <br />
            <span className="italic text-[#65d8e8]">Beneath India.</span>
          </h1>

          <p
            className="animate-fade-up mt-7 max-w-2xl text-balance text-base leading-relaxed text-[#9b9b9b] sm:text-lg"
            style={{ animationDelay: '0.12s' }}
          >
            An intelligent groundwater assistant for exploring water resources, understanding
            historical trends, and discovering verified scientific information.
          </p>

          <div
            className="animate-fade-up mt-10 flex flex-col items-center gap-4 sm:flex-row"
            style={{ animationDelay: '0.2s' }}
          >
            <Link
              to="/map"
              className="group inline-flex items-center gap-2 rounded-full bg-[#e0e0d7] px-7 py-3.5 text-sm font-semibold text-[#080909] transition hover:bg-white shadow-lg"
            >
              <span>Explore Groundwater</span>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/chat"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-7 py-3.5 text-sm font-semibold text-[#e0e0d7] backdrop-blur transition hover:bg-white/10 shadow-sm"
            >
              <Droplets className="h-4 w-4 text-[#65d8e8]" />
              <span>Talk to IN-GRES AI</span>
            </Link>
          </div>
        </section>

        {/* Capabilities / Features Grid */}
        <section className="mx-auto max-w-6xl px-6 pb-28">
          <div className="mb-14 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#65d8e8]">
              Capabilities
            </p>
            <h2 className="mt-3 font-serif text-3xl font-medium text-[#f3f3ec] sm:text-4xl">
              A research-grade assistant, built for India&apos;s groundwater
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <Link
                key={feature.title}
                to={feature.link}
                className="group rounded-2xl border border-white/8 bg-white/[0.02] p-6 backdrop-blur transition hover:border-[#65d8e8]/30 hover:bg-white/[0.04] flex flex-col justify-between"
              >
                <div>
                  <feature.icon className="h-6 w-6 text-[#65d8e8]" strokeWidth={1.5} />
                  <h3 className="mt-4 text-base font-semibold text-[#e0e0d7] group-hover:text-white transition-colors">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9b9b9b]">{feature.body}</p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs text-[#65d8e8] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Explore capability</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* CTA Footer Card */}
        <section className="mx-auto max-w-4xl px-6 pb-28 text-center">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-10 sm:p-14 backdrop-blur shadow-2xl">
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
                className="rounded-full bg-[#65d8e8] px-6 py-3 text-sm font-semibold text-[#06181b] transition hover:brightness-110 shadow-md"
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

        <footer className="border-t border-white/8 px-6 py-8 text-center text-xs text-[#616162]">
          © {new Date().getFullYear()} IN-GRES AI. An independent groundwater research assistant. Not
          affiliated with or endorsed by any government body.
        </footer>
      </div>
    </main>
  );
};

export default LandingPage;
