import React, { useState } from 'react';
import { BookOpen, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { SourceCitation as CitationType } from '../../types';

interface SourceCitationProps {
  citations: CitationType[];
}

export const SourceCitation: React.FC<SourceCitationProps> = ({ citations }) => {
  const [expanded, setExpanded] = useState(false);

  if (!citations || citations.length === 0) return null;

  return (
    <div className="mt-4 pt-3 border-t border-ocean-border text-xs">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-ocean-aqua hover:text-white font-medium transition-colors py-1 focus:outline-none"
      >
        <BookOpen className="w-4 h-4 text-ocean-aqua shrink-0" />
        <span className="font-semibold">
          {citations.length} Verified Source Citation{citations.length > 1 ? 's' : ''} (CGWB Official)
        </span>
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2.5 animate-fade-in">
          {citations.map((c, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-ocean-bg/80 border border-ocean-border text-ink-primary shadow-subtle"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-semibold text-xs text-ink-primary leading-tight">
                  {c.title}
                </span>
                {c.url && (
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-ocean-aqua hover:text-white hover:underline shrink-0"
                  >
                    <span>Official Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <p className="text-[11px] text-ink-secondary mt-1">
                {c.organization} {c.page ? `• Page ${c.page}` : ''}
              </p>
              {c.excerpt && (
                <blockquote className="mt-2 pl-2.5 border-l-2 border-ocean-aqua/70 text-ink-secondary text-[11px] italic bg-ocean-surface/60 py-1.5 rounded-r">
                  "{c.excerpt}"
                </blockquote>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
