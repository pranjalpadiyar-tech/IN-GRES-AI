import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Droplets, Compass } from 'lucide-react';
import { useChat } from '../../context/ChatContext';

export const SuggestedPrompts: React.FC = () => {
  const { i18n } = useTranslation();
  const { sendMessage } = useChat();

  const promptCards = [
    {
      title: 'Groundwater conditions in Indore',
      subtitle: 'District Hydrogeology',
      description: 'Annual extraction stage, recharge volumes, and critical aquifer stress.',
      query: 'What are the groundwater conditions in Indore district?',
    },
    {
      title: 'Historical groundwater trends',
      subtitle: 'Decadal Trajectory (2014 – 2024)',
      description: 'Long-term national water table fluctuations, draft patterns, and replenishment rates.',
      query: 'Explain historical groundwater trends in India over the past decade.',
    },
    {
      title: 'Groundwater recharge techniques',
      subtitle: 'Artificial Recharge & Harvesting',
      description: 'Percolation tanks, check dams, recharge shafts, and rooftop rainwater harvesting.',
      query: 'What are the most effective groundwater recharge techniques according to CGWB guidelines?',
    },
    {
      title: 'Groundwater depletion in India',
      subtitle: 'Aquifer Stress & Over-Exploited Zones',
      description: 'Severe extraction in north-western agrarian belts and hard rock peninsular terrains.',
      query: 'What is the current status and causes of groundwater depletion in India?',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-14rem)] px-4 py-8 text-center max-w-4xl mx-auto animate-fade-up relative z-10">
      {/* Droplets Circular Badge */}
      <div className="w-14 h-14 rounded-full bg-[#65d8e8]/15 text-[#65d8e8] flex items-center justify-center border border-[#65d8e8]/30 shadow-[0_0_25px_rgba(101,216,232,0.25)] mb-6 backdrop-blur">
        <Droplets className="w-7 h-7" />
      </div>

      {/* Serif Heading */}
      <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#f3f3ec] tracking-tight">
        Understand the Water <br />
        <span className="italic text-[#65d8e8]">Beneath India.</span>
      </h2>

      {/* Subtext */}
      <p className="text-sm sm:text-base text-[#9b9b9b] mt-4 max-w-xl leading-relaxed">
        Explore groundwater conditions, historical trends, research findings and scientific insights with verified data.
      </p>

      {/* Suggested 4 Cards */}
      <div className="w-full mt-10">
        <div className="flex items-center justify-between mb-4 px-1 text-left">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#65d8e8] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Select an inquiry or write your own</span>
          </span>
          <span className="text-[11px] text-[#616162] hidden sm:block">
            Click any card to start streaming
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
          {promptCards.map((card, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(card.query, i18n.language)}
              className="p-5 rounded-2xl border border-white/[0.08] bg-[#111312]/60 hover:bg-[#111312]/90 hover:border-white/20 shadow-[0_2px_8px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.06)] active:scale-[0.99] backdrop-blur-xl transition-all duration-200 group flex flex-col justify-between text-left cursor-pointer select-none"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#65d8e8] bg-[#65d8e8]/10 border border-[#65d8e8]/20 px-2 py-0.5 rounded-full">
                    {card.subtitle}
                  </span>
                  <span className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.03] border border-white/[0.08] group-hover:bg-[#65d8e8]/15 group-hover:border-[#65d8e8]/30 group-hover:text-[#65d8e8] text-[#9b9b9b] transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
                <h3 className="text-[15px] font-medium text-[#f3f3ec] group-hover:text-white transition-colors">
                  {card.title}
                </h3>
              </div>
              <p className="text-xs text-[#9b9b9b] mt-2.5 leading-relaxed">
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
