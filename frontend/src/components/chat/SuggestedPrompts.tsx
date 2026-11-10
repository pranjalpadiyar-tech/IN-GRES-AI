import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, ArrowRight, Compass, HelpCircle, Waves } from 'lucide-react';
import { useChat } from '../../context/ChatContext';

export const SuggestedPrompts: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { sendMessage } = useChat();

  const suggestedQuestions = [
    {
      title: 'Madhya Pradesh Assessment',
      query: 'What is the groundwater situation in Madhya Pradesh?',
      category: 'State Hydrogeology',
      desc: 'Annual extractable resource, extraction stage, and categorization',
    },
    {
      title: 'Decadal National Trends',
      query: 'Explain groundwater trends in India from 2014 to 2024.',
      category: 'National Overview',
      desc: '10-year historical trajectory of extraction and recharge',
    },
    {
      title: 'North-Western Depletion',
      query: 'Why are Punjab and Rajasthan groundwater aquifers severely over-exploited?',
      category: 'Vulnerability Analysis',
      desc: 'Intensive irrigation, tubewells, and semi-arid stress factors',
    },
    {
      title: 'Groundwater Recharge in Hindi',
      query: 'Explain groundwater recharge in simple Hindi.',
      category: 'भूजल पुनर्भरण',
      desc: 'कृत्रिम पुनर्भरण तकनीक एवं वर्षा जल संचयन विधि',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-14rem)] px-4 py-8 text-center max-w-3xl mx-auto animate-fade-in relative z-10">
      {/* Institutional Emblem with Soft Turquoise Glow */}
      <div className="w-16 h-16 rounded-2xl bg-ocean-surface/90 border border-ocean-aqua/40 text-ocean-aqua flex items-center justify-center shadow-aqua mb-5 backdrop-blur-md">
        <ShieldCheck className="w-9 h-9" />
      </div>

      {/* Primary Greeting */}
      <h2 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight font-sans">
        Groundwater Intelligence, Simplified.
      </h2>
      <p className="text-sm text-ink-secondary mt-2.5 max-w-lg leading-relaxed">
        Grounded in official Central Ground Water Board (CGWB) & IN-GRES national assessments. Ask any question regarding aquifer metrics, decadal trends, or regional sustainability.
      </p>

      {/* Suggested Inquiries Section */}
      <div className="w-full mt-10">
        <div className="flex items-center justify-between mb-3 px-1 text-left">
          <span className="text-xs font-semibold text-ocean-aqua uppercase tracking-wider flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-ocean-aqua" />
            {t('chat.suggested_title')}
          </span>
          <span className="text-[11px] text-ink-muted flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" />
            Click any query to ask
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {suggestedQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(q.query, i18n.language)}
              className="p-4 rounded-xl border border-ocean-border bg-ocean-surface/75 hover:bg-ocean-elevated hover:border-ocean-aqua/60 backdrop-blur-md shadow-card hover:shadow-aqua transition-all group flex flex-col justify-between text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-[10px] font-semibold text-ocean-aqua uppercase tracking-wider font-mono">
                    {q.category}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-ocean-aqua group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-xs sm:text-sm font-semibold text-ink-primary group-hover:text-white transition-colors">
                  {q.query}
                </p>
              </div>
              <p className="text-[11px] text-ink-secondary mt-2">
                {q.desc}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
