import React, { useState } from 'react';
import { BookOpen, ExternalLink, ChevronDown, ChevronUp, Calendar, ShieldCheck } from 'lucide-react';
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
      return 'bg-[#69c99a]/15 text-[#69c99a] border-[#69c99a]/30';
    }
    if (cat.includes('academic') || cat.includes('peer-reviewed') || cat.includes('journal')) {
      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    }
    if (cat.includes('international')) {
      return 'bg-[#65d8e8]/15 text-[#65d8e8] border-[#65d8e8]/30';
    }
    if (st.includes('live') || cat.includes('news') || cat.includes('web')) {
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    }
    return 'bg-white/5 text-[#65d8e8] border-white/10';
  };

  return (
    <div className="mt-4 pt-3 border-t border-white/5 text-xs font-sans">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-[#65d8e8] hover:text-white font-medium transition-colors py-1 focus:outline-none"
        aria-expanded={expanded}
      >
        <BookOpen className="w-4 h-4 text-[#65d8e8] shrink-0" />
        <span className="font-semibold">
          {citations.length} Grounded Source Citation{citations.length > 1 ? 's' : ''} (Verified)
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
                className="p-3.5 rounded-2xl bg-black/40 border border-white/10 text-[#e0e0d7] shadow-card hover:border-[#65d8e8]/40 transition-colors"
              >
                {/* Header row: Title and Link */}
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-xs text-[#f3f3ec] leading-tight">
                    {c.title}
                  </span>
                  {c.url && (
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#65d8e8] hover:text-white hover:underline shrink-0"
                    >
                      <span>Original Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Metadata Row: Publisher / Organization & Date */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9b9b9b] mt-1.5 font-mono">
                  <span className="font-medium text-[#e0e0d7]">{c.organization}</span>
                  {c.page && <span>• Page/Year {c.page}</span>}
                  {c.published_date && (
                    <span className="inline-flex items-center gap-1 text-[#616162]">
                      <Calendar className="w-3 h-3 text-[#616162]" />
                      {c.published_date}
                    </span>
                  )}
                </div>

                {/* Classification Badges */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {c.category && (
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${badgeClass}`}>
                      {c.category}
                    </span>
                  )}
                  {c.reliability && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-white/10 bg-white/5 text-[#65d8e8] text-[10px] font-medium">
                      <ShieldCheck className="w-3 h-3 text-[#65d8e8]" />
                      {c.reliability}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SourceCitation;
