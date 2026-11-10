import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Sparkles, ShieldCheck, HelpCircle, Compass } from 'lucide-react';
import { useChat } from '../../context/ChatContext';

export const SuggestedPrompts: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { sendMessage } = useChat();

  const promptCards = [
    {
      title: 'Groundwater conditions in Indore.',
      subtitle: 'District Hydrogeology & Vulnerability',
      description: 'Annual extraction stage, recharge volumes, and critical aquifer stress.',
      query: 'What are the groundwater conditions in Indore district?',
    },
    {
      title: 'Historical groundwater trends.',
      subtitle: 'Decadal Trajectory (2014 – 2024)',
      description: 'Long-term national water table fluctuations, draft patterns, and replenishment rates.',
      query: 'Explain historical groundwater trends in India over the past decade.',
    },
    {
      title: 'Groundwater recharge techniques.',
      subtitle: 'Artificial Recharge & Harvesting',
      description: 'Percolation tanks, check dams, recharge shafts, and rooftop rainwater harvesting.',
      query: 'What are the most effective groundwater recharge techniques according to CGWB guidelines?',
    },
    {
      title: 'Groundwater depletion in India.',
      subtitle: 'Aquifer Stress & Over-Exploited Zones',
      description: 'Severe extraction in north-western agrarian belts and hard rock peninsular terrains.',
      query: 'What is the current status and causes of groundwater depletion in India?',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-14rem)] px-4 py-8 text-center max-w-4xl mx-auto animate-fade-in relative z-10">
      {/* Editorial Emblem */}
      <div className="w-14 h-14 rounded-2xl bg-ocean-card border border-ocean-aqua/30 text-ocean-aqua flex items-center justify-center shadow-aqua mb-5 backdrop-blur-md">
        <ShieldCheck className="w-7 h-7" />
      </div>

      {/* Required Editorial Heading */}
      <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight">
        Ask deeper questions about groundwater.
      </h2>

      {/* Required Subtext */}
      <p className="text-sm sm:text-base text-ink-secondary mt-3 max-w-xl font-sans leading-relaxed">
        Explore groundwater conditions, historical trends, research findings and scientific insights.
      </p>

      {/* Suggested 4 Cards in Monograph Layout */}
      <div className="w-full mt-10">
        <div className="flex items-center justify-between mb-4 px-1 text-left">
          <span className="text-xs font-mono uppercase tracking-widest text-ocean-aqua flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Select an inquiry or write your own</span>
          </span>
          <span className="text-[11px] font-mono text-ink-muted hidden sm:flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Click to send</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
          {promptCards.map((card, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(card.query, i18n.language)}
              className="p-5 rounded-2xl border border-ocean-border bg-ocean-card hover:bg-ocean-elevated hover:border-ocean-aqua/60 backdrop-blur-md shadow-card hover:shadow-elevated transition-all group flex flex-col justify-between text-left relative overflow-hidden"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ocean-aqua px-2 py-0.5 rounded bg-ocean-aqua/10 border border-ocean-aqua/20">
                    {card.subtitle}
                  </span>
                  <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-ocean-aqua group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-display font-semibold text-sm sm:text-base text-ink-primary group-hover:text-white transition-colors">
                  {card.title}
                </h3>
              </div>
              <p className="text-xs text-ink-secondary/90 mt-2.5 font-sans leading-relaxed">
                {card.description}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SuggestedPrompts;
