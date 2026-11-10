import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check, Volume2, Mic } from 'lucide-react';
import { INDIAN_LANGUAGES, LanguageMeta } from '../../i18n';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

interface LanguageSelectorProps {
  compact?: boolean;
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ compact = false, className = '' }) => {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const currentLang = INDIAN_LANGUAGES.find((l) => l.code === i18n.language) || INDIAN_LANGUAGES[0];

  const handleSelectLanguage = async (lang: LanguageMeta) => {
    i18n.changeLanguage(lang.code);
    setIsOpen(false);

    // Save language preference to DB if authenticated
    if (user) {
      try {
        await api.patch('/users/me', { preferred_language: lang.code });
      } catch (e) {
        console.error('Failed to save language preference', e);
      }
    }
  };

  return (
    <div className={`relative inline-block text-left ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-[#e0e0d7] transition-all text-xs font-medium shadow-sm"
        title="Select Language (22 Official Indian Languages + English)"
        aria-expanded={isOpen}
      >
        <Globe className="w-3.5 h-3.5 text-[#65d8e8]" />
        <span>{currentLang.nativeName}</span>
        {!compact && <span className="text-[#9b9b9b] hidden sm:inline">({currentLang.name})</span>}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 bottom-full mb-2 sm:bottom-auto sm:top-full sm:mt-2 w-72 max-h-80 overflow-y-auto rounded-2xl border border-white/10 bg-[#111312]/95 backdrop-blur-xl shadow-2xl p-1.5 z-50 animate-fade-in scrollbar-thin">
            <div className="px-3 py-2 border-b border-white/10 bg-white/[0.02] rounded-t-xl">
              <p className="text-xs font-serif font-bold text-[#65d8e8]">22 Official Indian Languages</p>
              <p className="text-[10px] text-[#9b9b9b]">Constitution Eighth Schedule + English</p>
            </div>
            <div className="py-1">
              {INDIAN_LANGUAGES.map((lang) => {
                const isSelected = lang.code === currentLang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleSelectLanguage(lang)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-all ${
                      isSelected
                        ? 'bg-white/[0.08] text-[#65d8e8] font-bold border-l-2 border-[#65d8e8]'
                        : 'text-[#e0e0d7] hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-[#f3f3ec]">{lang.nativeName}</span>
                      <span className="text-[10px] text-[#9b9b9b]">
                        {lang.name} • {lang.script} {lang.rtl ? '(RTL)' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {lang.speechInputSupported && (
                        <span title="Voice Input Supported"><Mic className="w-3 h-3 text-[#616162]" /></span>
                      )}
                      {lang.speechOutputSupported && (
                        <span title="Voice Output Supported"><Volume2 className="w-3 h-3 text-[#616162]" /></span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#65d8e8] ml-1" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
