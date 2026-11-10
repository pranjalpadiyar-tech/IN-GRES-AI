import React, { useState, useEffect } from 'react';
import { ShieldCheck, ExternalLink, Globe, BookOpen, Filter, Search, Award } from 'lucide-react';
import { api } from '../../services/api';
import { TrustedSource } from '../../types';

export const TrustedSourcesSection: React.FC = () => {
  const [sources, setSources] = useState<TrustedSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    fetchSources();
  }, []);

  const fetchSources = async () => {
    try {
      setLoading(true);
      const res = await api.get('/sources?limit=40');
      setSources(res.data);
    } catch (e) {
      console.error('Failed to load trusted sources', e);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { id: 'ALL', label: 'All Sources' },
    { id: 'government_india', label: 'Government of India' },
    { id: 'government_international', label: 'International Agencies' },
    { id: 'academic_journals', label: 'Academic & Journals' },
    { id: 'environmental_research', label: 'Environmental Research' },
    { id: 'state_departments', label: 'State Water Boards' },
  ];

  const filteredSources = sources.filter((s) => {
    const matchesCategory =
      selectedCategory === 'ALL' || s.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.organization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <section id="sources" className="py-24 px-6 max-w-7xl mx-auto border-t border-ocean-border relative z-10">
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-card border border-ocean-aqua/30 text-ocean-aqua text-xs font-mono uppercase tracking-widest mb-3">
            <Award className="w-3.5 h-3.5" />
            <span>Statutory & Scientific Registry</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight">
            Authoritative Trusted Sources
          </h2>
          <p className="mt-3 text-sm text-ink-secondary leading-relaxed">
            Every IN-GRES AI response is grounded strictly in peer-reviewed hydrogeological literature, official Government of India assessments, and verified international hydrological datasets.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
          <input
            type="text"
            placeholder="Search verified sources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-ocean-card border border-ocean-border text-ink-primary placeholder-ink-muted focus:outline-none focus:border-ocean-aqua/60 transition-colors"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${
              selectedCategory === cat.id
                ? 'bg-ocean-card border-ocean-aqua text-ocean-aqua shadow-aqua'
                : 'border-ocean-border bg-ocean-surface/60 text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Sources Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-48 rounded-2xl bg-ocean-card/50 border border-ocean-border animate-pulse" />
          ))}
        </div>
      ) : filteredSources.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-ocean-card/30 border border-ocean-border">
          <p className="text-sm text-ink-secondary">No sources match your filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSources.map((source) => (
            <article
              key={source.id}
              className="p-6 rounded-2xl bg-ocean-card/80 border border-ocean-border hover:border-ocean-aqua/50 transition-all flex flex-col justify-between group shadow-card hover:shadow-elevated"
            >
              <div>
                {/* Meta Row: Category & Verification */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ocean-aqua px-2 py-0.5 rounded bg-ocean-aqua/10 border border-ocean-aqua/20">
                    {source.category.replace(/_/g, ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified</span>
                  </span>
                </div>

                {/* Title & Organization */}
                <h3 className="font-display font-semibold text-base text-ink-primary group-hover:text-ocean-aqua transition-colors leading-snug">
                  {source.name}
                </h3>
                <p className="text-xs font-medium text-ink-secondary mt-1">
                  {source.organization}
                </p>

                {/* Description */}
                <p className="text-xs text-ink-secondary/80 mt-3 line-clamp-3 leading-relaxed">
                  {source.description}
                </p>
              </div>

              {/* Card Footer: Topics & Link */}
              <div className="mt-5 pt-4 border-t border-ocean-border flex items-center justify-between">
                <span className="text-[11px] font-mono text-ink-muted">
                  Tier {source.credibility_tier.replace('tier_', '')} • {source.published_year || 'Official'}
                </span>
                <a
                  href={source.base_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-aqua hover:text-white transition-colors"
                >
                  <span>Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default TrustedSourcesSection;
