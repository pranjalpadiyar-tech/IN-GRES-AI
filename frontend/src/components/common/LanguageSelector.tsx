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

    // Persist to MongoDB if user logged in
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
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-surface-border bg-surface hover:bg-surface-elevated text-ink-primary hover:border-water/40 transition-all text-xs font-medium"
        title="Select Language (22 Indian Languages + English)"
        aria-expanded={isOpen}
      >
        <Globe className="w-3.5 h-3.5 text-water" />
        <span className="font-semibold">{currentLang.nativeName}</span>
        {!compact && <span className="text-ink-muted hidden sm:inline">({currentLang.name})</span>}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 bottom-full mb-2 sm:bottom-auto sm:top-full sm:mt-2 w-72 max-h-80 overflow-y-auto rounded-xl border border-surface-border bg-surface-elevated shadow-2xl p-1 z-50 animate-fade-in backdrop-blur-md">
            <div className="px-3 py-2 border-b border-surface-border">
              <p className="text-xs font-semibold text-ink-primary">22 Official Indian Languages</p>
              <p className="text-[10px] text-ink-muted">Eighth Schedule of Indian Constitution + English</p>
            </div>
            <div className="py-1">
              {INDIAN_LANGUAGES.map((lang) => {
                const isSelected = lang.code === currentLang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleSelectLanguage(lang)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                      isSelected ? 'bg-water/10 text-water font-medium' : 'text-ink-primary hover:bg-surface-hover'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="font-semibold text-ink-primary">{lang.nativeName}</span>
                      <span className="text-[10px] text-ink-muted">
                        {lang.name} • {lang.script} {lang.rtl ? '(RTL)' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {lang.speechInputSupported && (
                        <span title="Voice Input Supported"><Mic className="w-3 h-3 text-ink-muted" /></span>
                      )}
                      {lang.speechOutputSupported && (
                        <span title="Voice Output Supported"><Volume2 className="w-3 h-3 text-ink-muted" /></span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5 text-water ml-1" />}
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
