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
    <div className="mt-3 pt-3 border-t border-surface-border text-xs">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-water hover:text-water/80 font-medium transition-colors"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>
          {citations.length} Verified Source Citation{citations.length > 1 ? 's' : ''} (CGWB)
        </span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {expanded && (
        <div className="mt-2.5 space-y-2">
          {citations.map((c, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-surface border border-surface-border text-ink-primary"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-ink-primary">{c.title}</span>
                {c.url && (
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-water hover:underline flex items-center gap-1 shrink-0 text-[11px]"
                  >
                    <span>Official Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <p className="text-[11px] text-ink-muted mt-0.5">
                {c.organization} {c.page ? `• Page ${c.page}` : ''}
              </p>
              <blockquote className="mt-1.5 pl-2 border-l-2 border-water/40 italic text-ink-secondary text-[11px]">
                "{c.excerpt}"
              </blockquote>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
