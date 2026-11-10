import React, { useState, useRef } from 'react';
import { Layers, Droplet, Sparkles, Check } from 'lucide-react';

interface Swatch {
  id: string;
  name: string;
  hex: string;
  category: string;
  threshold: string;
  chemicalMetric: string;
  desc: string;
}

const PALETTE_SWATCHES: Swatch[] = [
  {
    id: 'deep-abyss',
    name: 'Midnight Abyssal',
    hex: '#071923',
    category: 'PRIMARY BACKGROUND',
    threshold: 'Infra-Bedrock Depth',
    chemicalMetric: 'Base Level 0 mbgl',
    desc: 'Primary structural canvas echoing deep unconfined aquifer basements.',
  },
  {
    id: 'subsurface',
    name: 'Subsurface Slate',
    hex: '#0B222D',
    category: 'SECONDARY SURFACE',
    threshold: 'Confined Aquifer Layer',
    chemicalMetric: 'Perched Water Zone',
    desc: 'Secondary stratum providing tonal contrast for technical cards and data drawers.',
  },
  {
    id: 'ocean-aqua',
    name: 'Monograph Aqua',
    hex: '#36C9BD',
    category: 'PRIMARY ACCENT',
    threshold: 'Optimal Recharge Vector',
    chemicalMetric: 'TDS < 500 mg/L',
    desc: 'Pure kinetic highlight communicating artificial recharge efficiency and telemetry.',
  },
  {
    id: 'safe-emerald',
    name: 'GEC Safe Emerald',
    hex: '#10B981',
    category: 'STATUTORY CATEGORY',
    threshold: '<= 70% Extraction',
    chemicalMetric: 'Stable Decadal Trend',
    desc: 'Assessment units where annual extraction is well within natural replenishable recharge.',
  },
  {
    id: 'semi-critical',
    name: 'Semi-Critical Amber',
    hex: '#E7B66B',
    category: 'VULNERABILITY LEVEL 1',
    threshold: '70% – 90% Extraction',
    chemicalMetric: 'Pre-Monsoon Dip',
    desc: 'Transitional stress zones requiring conservation intervention and check dams.',
  },
  {
    id: 'critical-tangerine',
    name: 'Critical Depletion',
    hex: '#F2994A',
    category: 'VULNERABILITY LEVEL 2',
    threshold: '90% – 100% Extraction',
    chemicalMetric: 'Dual Season Decline',
    desc: 'Severely stressed basins experiencing compounded pre- and post-monsoon depletion.',
  },
  {
    id: 'over-exploited',
    name: 'Over-Exploited Crimson',
    hex: '#EF7777',
    category: 'CRITICAL ALERT',
    threshold: '> 100% Extraction',
    chemicalMetric: 'Aquifer Deficit Alert',
    desc: 'Negative replenishment regimes such as the Malwa Plateau and North-Western tubewell belts.',
  },
  {
    id: 'saline-violet',
    name: 'Saline Intrusion',
    hex: '#A855F7',
    category: 'MINERALIZATION',
    threshold: 'EC > 3000 µS/cm',
    chemicalMetric: 'High Mineral Salt',
    desc: 'Coastal and arid inland aquifers degraded by high electrical conductivity and brackish water.',
  },
];

export const FilmstripSwatches: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(2);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const filmstripRef = useRef<HTMLDivElement | null>(null);

  const activeSwatch = PALETTE_SWATCHES[activeIndex];

  const handleCopy = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 2000);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!filmstripRef.current) return;
    const rect = filmstripRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const ratio = x / rect.width;
    const index = Math.min(
      PALETTE_SWATCHES.length - 1,
      Math.floor(ratio * PALETTE_SWATCHES.length)
    );
    setActiveIndex(index);
  };

  return (
    <section id="swatches" className="py-20 border-t border-ocean-border relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-ocean-aqua block mb-2">
              Hydrogeological Color Registry
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight">
              Chromatics & Cartographic Palette
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-md font-sans">
            Scrub horizontally across the filmstrip to inspect empirical classification standards, hexadecimal definitions, and hydrogeological significance.
          </p>
        </div>

        {/* Filmstrip Container with authentic analog perforations */}
        <div
          ref={filmstripRef}
          onMouseMove={handleMouseMove}
          className="relative rounded-2xl bg-black border border-ocean-border/80 overflow-hidden cursor-crosshair select-none shadow-floating"
        >
          {/* Top Sprocket Holes Perforation */}
          <div className="flex items-center justify-between px-3 py-2 bg-neutral-950 border-b border-white/10 gap-2 overflow-hidden">
            {Array.from({ length: 32 }).map((_, i) => (
              <span
                key={i}
                className="w-3.5 h-2 rounded-[2px] bg-neutral-800/80 shrink-0 border border-neutral-700/60"
              />
            ))}
          </div>

          {/* Filmstrip Swatch Ribbon */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-0 h-32 sm:h-40">
            {PALETTE_SWATCHES.map((swatch, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={swatch.id}
                  onClick={() => setActiveIndex(idx)}
                  className={`relative transition-all duration-300 flex flex-col justify-end p-3 cursor-pointer ${
                    isActive ? 'scale-y-105 z-10 shadow-elevated' : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                >
                  {/* Active Marker Indicator */}
                  {isActive && (
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                      <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/60 text-white backdrop-blur-sm border border-white/20">
                        ACTV
                      </span>
                      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    </div>
                  )}

                  <div className="bg-black/60 backdrop-blur-md p-1.5 rounded-lg border border-white/10 text-white">
                    <span className="font-mono text-[10px] block font-bold truncate">
                      {swatch.hex}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Sprocket Holes Perforation */}
          <div className="flex items-center justify-between px-3 py-2 bg-neutral-950 border-t border-white/10 gap-2 overflow-hidden">
            {Array.from({ length: 32 }).map((_, i) => (
              <span
                key={i}
                className="w-3.5 h-2 rounded-[2px] bg-neutral-800/80 shrink-0 border border-neutral-700/60"
              />
            ))}
          </div>
        </div>

        {/* Active Swatch Editorial Specimen Display */}
        {activeSwatch && (
          <div className="mt-6 p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border backdrop-blur-md grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-card">
            <div className="md:col-span-4 flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-2xl shrink-0 shadow-elevated border border-white/20"
                style={{ backgroundColor: activeSwatch.hex }}
              />
              <div>
                <span className="font-mono text-[10px] text-ocean-aqua uppercase tracking-widest block">
                  {activeSwatch.category}
                </span>
                <h3 className="font-display font-bold text-xl text-ink-primary">
                  {activeSwatch.name}
                </h3>
                <button
                  onClick={() => handleCopy(activeSwatch.hex)}
                  className="font-mono text-xs text-ink-secondary hover:text-ocean-aqua flex items-center gap-1.5 mt-1 transition-colors"
                >
                  <span>{activeSwatch.hex}</span>
                  {copiedHex === activeSwatch.hex ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <span className="text-[10px] text-ink-muted">(Click to copy)</span>
                  )}
                </button>
              </div>
            </div>

            <div className="md:col-span-5 border-t md:border-t-0 md:border-l border-ocean-border md:pl-6 space-y-1">
              <span className="font-mono text-[10px] text-ink-muted uppercase tracking-wider block">
                Hydrogeological Implication
              </span>
              <p className="text-xs sm:text-sm text-ink-secondary font-sans leading-relaxed">
                {activeSwatch.desc}
              </p>
            </div>

            <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-ocean-border md:pl-6 flex flex-col justify-center space-y-2 font-mono text-xs">
              <div>
                <span className="text-[10px] text-ink-muted uppercase block">Threshold Range</span>
                <span className="font-bold text-ink-primary">{activeSwatch.threshold}</span>
              </div>
              <div>
                <span className="text-[10px] text-ink-muted uppercase block">Metric Correlation</span>
                <span className="text-ocean-aqua">{activeSwatch.chemicalMetric}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default FilmstripSwatches;
