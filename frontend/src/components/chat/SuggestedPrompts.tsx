import React from 'react';
import { useTranslation } from 'react-i18next';
import { Droplets, Sparkles, ArrowRight, Compass } from 'lucide-react';
import { useChat } from '../../context/ChatContext';

export const SuggestedPrompts: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { sendMessage } = useChat();

  const suggestedQuestions = [
    {
      title: 'Madhya Pradesh Assessment',
      query: 'What is the groundwater situation in Madhya Pradesh?',
      category: 'State Hydrogeology',
    },
    {
      title: 'Decadal Trends in India',
      query: 'Explain groundwater trends in India from 2014 to 2024.',
      category: 'National Overview',
    },
    {
      title: 'North-Western Depletion',
      query: 'Why are Punjab and Rajasthan groundwater aquifers severely over-exploited?',
      category: 'Vulnerability Analysis',
    },
    {
      title: 'Groundwater Recharge in Hindi',
      query: 'Explain groundwater recharge in simple Hindi.',
      category: 'भूजल पुनर्भरण',
    },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto animate-fade-in">
      <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-water/30 flex items-center justify-center text-water shadow-[0_0_30px_rgba(101,216,232,0.2)] mb-5">
        <Droplets className="w-7 h-7" />
      </div>

      <h2 className="text-xl sm:text-2xl font-bold text-ink-primary tracking-tight">
        {t('chat.welcome_title')}
      </h2>
      <p className="text-xs sm:text-sm text-ink-secondary mt-1.5 max-w-md">
        {t('chat.welcome_subtitle')}
      </p>

      <div className="w-full mt-8">
        <div className="flex items-center justify-between mb-3 px-1 text-left">
          <span className="text-[11px] font-semibold text-water uppercase tracking-wider flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            {t('chat.suggested_title')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
          {suggestedQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(q.query, i18n.language)}
              className="p-3.5 rounded-xl border border-surface-border bg-surface hover:bg-surface-elevated hover:border-water/40 transition-all group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] text-water font-mono uppercase">{q.category}</span>
                <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-water group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-xs font-medium text-ink-primary mt-1.5 group-hover:text-water transition-colors">
                {q.query}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
