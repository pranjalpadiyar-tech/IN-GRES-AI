import React, { useState } from 'react';
import { Download, FileText, Move, ZoomIn, ZoomOut, Check, ExternalLink, ShieldCheck } from 'lucide-react';

interface Specimen {
  id: string;
  code: string;
  title: string;
  fontCategory: string;
  dimensions: string;
  edition: string;
  equations: string[];
  sampleText: string;
  downloadUrl: string;
}

const SPECIMENS: Specimen[] = [
  {
    id: 'spec-01',
    code: 'SPEC-GEC-15',
    title: 'GEC-2015 Hydrogeological Formulation Specimen',
    fontCategory: 'Space Grotesk Bold × JetBrains Mono',
    dimensions: 'A4 Folio • 300 DPI Monochrome',
    edition: 'Official Statutory Edition 2024',
    equations: [
      'Total Recharge (R) = R_rf + R_gw + R_wc + R_tk',
      'Stage of Extraction (SOE) = (Annual Draft / Net Extractable) × 100%',
      'Net Extractable = Total Recharge - Natural Environmental Discharge (5-10%)',
    ],
    sampleText:
      'The GEC-2015 methodology prescribes rigorous water balance equations combining rainfall infiltration factor (RIF) and water level fluctuation (WLF) across unconfined, semi-confined, and hard rock basaltic aquifers.',
    downloadUrl: '/api/v1/groundwater/export',
  },
  {
    id: 'spec-02',
    code: 'SPEC-CGWB-24',
    title: 'National Groundwater Assessment 2024 Gazette Specimen',
    fontCategory: 'DM Serif Display × Inter Book',
    dimensions: 'Broadsheet • 8-Column Grid',
    edition: 'Ministry of Jal Shakti Archival',
    equations: [
      'Safe Units (SOE <= 70%): 5,168 Units (72.8%)',
      'Over-Exploited (SOE > 100%): 738 Units (10.4%)',
      'National Annual Extractable Potential: 407.21 BCM',
    ],
    sampleText:
      'Statutory compendium synthesized under IN-GRES national assessments. Empirical records cataloguing 7,098 assessment blocks, taluks, mandals, and firkas across 36 Indian states and Union Territories.',
    downloadUrl: '/api/v1/groundwater/export',
  },
  {
    id: 'spec-03',
    code: 'SPEC-MLW-44',
    title: 'Malwa Basaltic Aquifer Stress & Depletion Specimen',
    fontCategory: 'Sora ExtraBold × JetBrains Mono',
    dimensions: 'Tabloid Spread • High-Contrast Risograph',
    edition: 'Western Regional Hydrogeological Study',
    equations: [
      'Indore District Extraction: 105.4% (Over-Exploited)',
      'Ujjain District Extraction: 112.1% (Over-Exploited)',
      'Decadal Water Depth Decline: -0.42 m/year in tubewell belts',
    ],
    sampleText:
      'High-resolution lithological cross-section documenting Deccan Trap basalts, vesicular flows, and intense rabi tube-well irrigation vulnerability across Madhya Pradesh western plateaus.',
    downloadUrl: '/api/v1/groundwater/export',
  },
];

export const TypeSpecimensSection: React.FC = () => {
  const [activeSpecimenId, setActiveSpecimenId] = useState<string>('spec-01');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isDragging, setIsDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  const activeSpecimen = SPECIMENS.find((s) => s.id === activeSpecimenId) || SPECIMENS[0];

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartPos({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - startPos.x,
      y: e.clientY - startPos.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const resetPosition = () => {
    setOffset({ x: 0, y: 0 });
    setZoomLevel(100);
  };

  return (
    <section id="specimens" className="py-24 border-t border-ocean-border relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-ocean-aqua block mb-2">
              Archival Specimens
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight">
              Type Specimens & Technical Folios
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-md font-sans">
            Print monograph typographic folios and mathematical formulations. Drag the specimen folio below to pan, or adjust magnification.
          </p>
        </div>

        {/* Specimen Switcher Tabs */}
        <div className="flex items-center gap-3 overflow-x-auto pb-4 mb-6 scrollbar-none">
          {SPECIMENS.map((spec) => (
            <button
              key={spec.id}
              onClick={() => {
                setActiveSpecimenId(spec.id);
                resetPosition();
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-mono transition-all border whitespace-nowrap flex items-center gap-2 ${
                activeSpecimenId === spec.id
                  ? 'bg-ocean-card border-ocean-aqua text-ocean-aqua shadow-aqua'
                  : 'border-ocean-border bg-ocean-surface/60 text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated'
              }`}
            >
              <span>{spec.code}</span>
              <span className="text-ocean-border hidden sm:inline">•</span>
              <span className="truncate max-w-xs">{spec.title}</span>
            </button>
          ))}
        </div>

        {/* Interactive Draggable Specimen Canvas */}
        <div className="relative rounded-2xl bg-ocean-surface/90 border border-ocean-border p-6 overflow-hidden shadow-floating">
          {/* Controls Bar */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-ocean-border text-xs font-mono">
            <div className="flex items-center gap-3 text-ink-secondary">
              <span className="flex items-center gap-1.5 text-ocean-aqua">
                <Move className="w-3.5 h-3.5" />
                <span>Draggable Canvas</span>
              </span>
              <span className="text-ocean-border">•</span>
              <span>Zoom: {zoomLevel}%</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoomLevel((z) => Math.max(80, z - 10))}
                className="p-1.5 rounded-lg bg-ocean-card border border-ocean-border text-ink-secondary hover:text-ink-primary transition-colors"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoomLevel((z) => Math.min(140, z + 10))}
                className="p-1.5 rounded-lg bg-ocean-card border border-ocean-border text-ink-secondary hover:text-ink-primary transition-colors"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={resetPosition}
                className="px-2.5 py-1 rounded-lg bg-ocean-card border border-ocean-border text-[11px] text-ink-secondary hover:text-ink-primary transition-colors"
              >
                Reset
              </button>
              <a
                href={activeSpecimen.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-ocean-aqua text-ocean-bg font-semibold text-xs transition hover:bg-ocean-aqua/90 shadow-subtle ml-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Specimen Sheet</span>
              </a>
            </div>
          </div>

          {/* Draggable Specimen Sheet Container */}
          <div
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className={`min-h-[420px] rounded-xl bg-neutral-950 border border-ocean-border/80 p-8 cursor-grab active:cursor-grabbing select-none relative overflow-hidden transition-transform duration-75`}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoomLevel / 100})`,
              transformOrigin: 'center center',
            }}
          >
            {/* Monograph Archival Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b border-white/15 pb-6 gap-4">
              <div>
                <span className="font-mono text-xs text-ocean-aqua uppercase tracking-widest block">
                  {activeSpecimen.code} • {activeSpecimen.edition}
                </span>
                <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white mt-1 leading-tight">
                  {activeSpecimen.title}
                </h3>
                <p className="font-mono text-xs text-neutral-400 mt-2">
                  Typography: {activeSpecimen.fontCategory} • {activeSpecimen.dimensions}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-white/20 text-ocean-aqua flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </div>
            </div>

            {/* Specimen Mathematical Formulation Section */}
            <div className="my-6 space-y-3 font-mono text-xs sm:text-sm">
              <span className="text-[10px] text-ocean-aqua uppercase tracking-widest block">
                [EXHIBIT 01: QUANTITATIVE RECHARGE MATRICES]
              </span>
              <div className="p-4 rounded-xl bg-neutral-900/90 border border-white/10 space-y-2 text-emerald-400">
                {activeSpecimen.equations.map((eq, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-neutral-500 text-xs">§{i + 1}</span>
                    <span className="font-bold">{eq}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Specimen Editorial Body Typography */}
            <div className="pt-4 border-t border-white/15">
              <span className="font-mono text-[10px] text-neutral-400 uppercase tracking-widest block mb-2">
                [EXHIBIT 02: EDITORIAL HYDROGEOLOGICAL COMMENTARY]
              </span>
              <p className="font-sans text-sm sm:text-base text-neutral-300 leading-relaxed max-w-3xl">
                {activeSpecimen.sampleText}
              </p>
            </div>

            {/* Monograph Seal */}
            <div className="mt-8 pt-4 border-t border-dashed border-white/10 flex items-center justify-between text-[11px] font-mono text-neutral-500">
              <span>CENTRAL GROUND WATER BOARD • IN-GRES AI VALIDATED SPECIMEN</span>
              <span>FOLIO ID #2024-HYDRO-088</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TypeSpecimensSection;
