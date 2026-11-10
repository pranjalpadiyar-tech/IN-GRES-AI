import React, { useState } from 'react';
import { BookOpen, ExternalLink, ChevronDown, ChevronUp, Globe, Award, Calendar, ShieldCheck } from 'lucide-react';
import { SourceCitation as CitationType } from '../../types';

interface SourceCitationProps {
  citations: CitationType[];
}

export const SourceCitation: React.FC<SourceCitationProps> = ({ citations }) => {
  const [expanded, setExpanded] = useState(false);

  if (!citations || citations.length === 0) return null;

  const getCategoryBadgeClass = (category?: string, sourceType?: string) => {
    const cat = (category || '').toLowerCase();
    const st = (sourceType || '').toLowerCase();

    if (cat.includes('government') || cat.includes('official') || cat.includes('statutory')) {
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    }
    if (cat.includes('academic') || cat.includes('peer-reviewed') || cat.includes('journal')) {
      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    }
    if (cat.includes('international')) {
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    }
    if (st.includes('live') || cat.includes('news') || cat.includes('web')) {
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    }
    return 'bg-ocean-surface text-ocean-aqua border-ocean-border';
  };

  return (
    <div className="mt-4 pt-3 border-t border-ocean-border text-xs">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-ocean-aqua hover:text-white font-medium transition-colors py-1 focus:outline-none"
        aria-expanded={expanded}
      >
        <BookOpen className="w-4 h-4 text-ocean-aqua shrink-0" />
        <span className="font-semibold">
          {citations.length} Multi-Source Research Citation{citations.length > 1 ? 's' : ''} (Verified & Grounded)
        </span>
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2.5 animate-fade-in">
          {citations.map((c, idx) => {
            const badgeClass = getCategoryBadgeClass(c.category, c.source_type);
            return (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-ocean-card/90 border border-ocean-border text-ink-primary shadow-subtle hover:border-ocean-aqua/40 transition-colors"
              >
                {/* Header row: Title and Link */}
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
                      <span>Original Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Metadata Row: Publisher / Organization & Date */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-secondary mt-1.5">
                  <span className="font-medium text-ink-primary/90">{c.organization}</span>
                  {c.page && <span>• Page/Year {c.page}</span>}
                  {c.published_date && (
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <Calendar className="w-3 h-3 text-ink-muted" />
                      {c.published_date}
                    </span>
                  )}
                </div>

                {/* Classification Badges */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {c.category && (
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${badgeClass}`}>
                      {c.category}
                    </span>
                  )}
                  {c.reliability && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-ocean-border/60 bg-ocean-surface/60 text-ocean-aqua text-[10px] font-medium">
                      <ShieldCheck className="w-3 h-3 text-ocean-aqua" />
                      {c.reliability}
                    </span>
                  )}
                  {c.source_type === 'live_search' && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-sky-950/60 text-sky-400 border border-sky-800/40">
                      <Globe className="w-2.5 h-2.5" />
                      Live Web
                    </span>
                  )}
                </div>

                {/* Grounded Excerpt */}
                {c.excerpt && (
                  <blockquote className="mt-2.5 pl-2.5 border-l-2 border-ocean-aqua/70 text-ink-secondary text-[11px] italic bg-ocean-surface/60 py-1.5 rounded-r">
                    "{c.excerpt}"
                  </blockquote>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
