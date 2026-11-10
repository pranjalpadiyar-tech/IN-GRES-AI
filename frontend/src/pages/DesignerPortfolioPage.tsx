import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  ExternalLink,
  Play,
  RotateCw,
  Move,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Check,
  Mail,
  Send,
  Layers,
  Sparkles,
  ArrowUpRight,
  Film,
} from 'lucide-react';
import { RisographCursor } from '../components/common/RisographCursor';

interface ProjectSpread {
  id: string;
  folio: string;
  discipline: 'LOGO SYSTEM' | 'PACKAGING' | 'POSTERS' | 'TYPE DESIGN';
  title: string;
  subtitle: string;
  year: string;
  client: string;
  editorialCopy: string[];
  specifications: { label: string; value: string }[];
  accentColor: string;
  bgTexture: string;
}

const PORTFOLIO_PROJECTS: ProjectSpread[] = [
  {
    id: 'proj-01',
    folio: 'SPREAD 01 // IDENTITY',
    discipline: 'LOGO SYSTEM',
    title: 'Kinetik Archive & Lab',
    subtitle: 'Modular Generative Brand System for Computational Arts Institution',
    year: '2025',
    client: 'Kinetik Foundation, Zurich',
    editorialCopy: [
      'A typographic identity system engineered for high-density publishing and generative environmental signage. The logomark is constructed from pure Euclidean primitives—four interlocking quarter-arcs and a calibrated central axis that rotates on an algorithmic 12-degree increment.',
      'The identity reacts dynamically to spatial context, expanding across physical broadsheets and collapsing into micro-monograms for digital colophons without losing optical weight.',
    ],
    specifications: [
      { label: 'DISCIPLINE', value: 'Dynamic Identity & Monogram System' },
      { label: 'GRID SYSTEM', value: '32-Column Asymmetric Swiss Matrix' },
      { label: 'PRINT PRODUCTION', value: 'Two-color spot silkscreen + Blind Deboss' },
      { label: 'TYPEFACES', value: 'Custom Kinetik Display & Grotesk Mono' },
    ],
    accentColor: '#36C9BD',
    bgTexture: 'linear-gradient(135deg, #071923 0%, #0B222D 100%)',
  },
  {
    id: 'proj-02',
    folio: 'SPREAD 02 // TACTILE',
    discipline: 'PACKAGING',
    title: 'Nocturne Botanical Distillates',
    subtitle: 'Limited Monograph Bottling & Structural Rigid Box Packaging',
    year: '2024',
    client: 'Nocturne Spirits, Copenhagen',
    editorialCopy: [
      'Packaging conceived as an archival monograph. Heavyweight bespoke glass vessels labeled with raw, unbleached 340gsm Gmund cotton paper, hand-numbered and sealed with custom black microcrystalline wax.',
      'Every bottle is housed inside an architectural slipcase featuring multi-level copper foil stamping and micro-perforated tamper seals reminiscent of vintage botanical compendiums.',
    ],
    specifications: [
      { label: 'MATERIAL STOCK', value: 'Gmund Cotton Linen 340gsm + Eska Black' },
      { label: 'FOIL FINISHING', value: 'Kurz Luxor Matte Copper 385 Stamping' },
      { label: 'EDITION RUN', value: '2,500 Signed & Serialized Vessels' },
      { label: 'STRUCTURAL DESIGN', value: 'Friction-fit 3-piece Rigid Sleeve' },
    ],
    accentColor: '#E7B66B',
    bgTexture: 'linear-gradient(135deg, #102A35 0%, #071923 100%)',
  },
  {
    id: 'proj-03',
    folio: 'SPREAD 03 // PRINT',
    discipline: 'POSTERS',
    title: 'Die Neue Typographie Biennale',
    subtitle: 'Oversized Silk-Screened Exhibition Folio & Typographic Protest Series',
    year: '2024',
    client: 'Museum für Gestaltung, Basel',
    editorialCopy: [
      'An uncompromising series of Weltformat posters (F4 size, 895 × 1280 mm) exploring the tension between rigid structural grids and expressive radical kinetic typesetting.',
      'Hand-pulled in two passes using split-fountain neon cadmium vermilion and ultra-dense carbon velvet ink. Each poster incorporates micro-editorial text columns set in 8pt mono, rewarding intimate reading alongside commanding street presence.',
    ],
    specifications: [
      { label: 'FORMAT', value: 'Weltformat F4 (895 × 1280 mm)' },
      { label: 'PRINT METHOD', value: 'Hand-pulled Split-Fountain Silkscreen' },
      { label: 'PAPER STOCK', value: 'Lenza Top Recycling 175gsm Uncoated' },
      { label: 'INK FORMULA', value: 'Cadmium Red 032 + Velvet High-Carbon Black' },
    ],
    accentColor: '#EF7777',
    bgTexture: 'linear-gradient(135deg, #141A20 0%, #08121A 100%)',
  },
  {
    id: 'proj-04',
    folio: 'SPREAD 04 // TYPE DESIGN',
    discipline: 'TYPE DESIGN',
    title: 'Fraktur Grotesk Display',
    subtitle: 'A Post-Digital Variable Typeface Family in 9 Weights & Optical Axes',
    year: '2025',
    client: 'Independent Foundry Release',
    editorialCopy: [
      'Fraktur Grotesk is a brutalist hybrid fusing the sharp, calligraphic fractured strokes of 16th-century German blackletter with the rational, austere clarity of mid-century Swiss grotesque display faces.',
      'Engineered with 4 variable axes: Weight (100–900), Contrast (0–100), Fracture (0–100), and Optical Slant (-12° to +12°), allowing extreme typographic tension across editorial spreads.',
    ],
    specifications: [
      { label: 'GLYPH COUNT', value: '840 Glyphs with Extended Latin & Cyrillic' },
      { label: 'VARIABLE AXES', value: 'Weight, Fracture, Slant, Optical Size' },
      { label: 'OPENTYPE FEATURES', value: 'Discretionary Ligatures, Tabular Figures' },
      { label: 'FORMATS', value: 'WOFF2, OTF, Variable TTF + Specimen PDF' },
    ],
    accentColor: '#A855F7',
    bgTexture: 'linear-gradient(135deg, #071923 0%, #15222E 100%)',
  },
];

interface PaletteSwatch {
  name: string;
  hex: string;
  pantone: string;
  cmyk: string;
  paperStock: string;
  usage: string;
}

const DESIGN_PALETTE: PaletteSwatch[] = [
  {
    name: 'Carbon Velvet',
    hex: '#071923',
    pantone: 'PANTONE Black 6 C',
    cmyk: 'C80 M65 Y55 K90',
    paperStock: 'Colorplan Dark Navy 350gsm',
    usage: 'Monograph background & heavy woodcut blocks',
  },
  {
    name: 'Raw Monograph Ivory',
    hex: '#F4F1E8',
    pantone: 'PANTONE 7527 C',
    cmyk: 'C3 M4 Y9 K0',
    paperStock: 'Munken Lynx 150gsm Rough',
    usage: 'Primary editorial body & oversized display typography',
  },
  {
    name: 'Cadmium Vermilion',
    hex: '#FF3B1D',
    pantone: 'PANTONE Warm Red C',
    cmyk: 'C0 M90 Y95 K0',
    paperStock: 'Sirio Color Fluo Orange',
    usage: 'Kinetic callout brackets & screenprint split-fountain',
  },
  {
    name: 'Aqua Patina',
    hex: '#36C9BD',
    pantone: 'PANTONE 3252 C',
    cmyk: 'C65 M0 Y35 K0',
    paperStock: 'Keaykolour Caribbean Blue',
    usage: 'Technical folios, coordinate markers & variable axis pins',
  },
  {
    name: 'Archival Ochre',
    hex: '#E2A43B',
    pantone: 'PANTONE 1245 C',
    cmyk: 'C10 M38 Y95 K2',
    paperStock: 'Gmund Matt Ochre 300gsm',
    usage: 'Tactile foil hot-stamping & blind embossed seals',
  },
  {
    name: 'Slate Carbon',
    hex: '#A7B6B8',
    pantone: 'PANTONE Cool Gray 5 C',
    cmyk: 'C35 M22 Y24 K2',
    paperStock: 'Fedrigoni Tintoretto Gesso',
    usage: 'Colophons, captions & technical footnote coordinates',
  },
];

export const DesignerPortfolioPage: React.FC = () => {
  // Swatch filmstrip scrubbing state
  const [activeSwatchIndex, setActiveSwatchIndex] = useState<number>(1);
  const filmstripRef = useRef<HTMLDivElement | null>(null);

  // Type specimen pinch-to-resize / drag state
  const [specimenScale, setSpecimenScale] = useState<number>(1);
  const [specimenOffset, setSpecimenOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingSpecimen, setIsDraggingSpecimen] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialPinchDist, setInitialPinchDist] = useState<number | null>(null);

  // Logo animation trigger state
  const [logoConstructed, setLogoConstructed] = useState<boolean>(false);
  const logoRef = useRef<HTMLDivElement | null>(null);

  // Video talk playing state
  const [playingVideo, setPlayingVideo] = useState<boolean>(false);

  // Contact form state
  const [contactSent, setContactSent] = useState<boolean>(false);
  const [senderName, setSenderName] = useState<string>('');
  const [senderEmail, setSenderEmail] = useState<string>('');
  const [senderMessage, setSenderMessage] = useState<string>('');

  // Intersection observer for logo construction
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setLogoConstructed(true);
          }
        });
      },
      { threshold: 0.3 }
    );

    if (logoRef.current) {
      observer.observe(logoRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Filmstrip scrubbing handler
  const handleFilmstripMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!filmstripRef.current) return;
    const rect = filmstripRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const ratio = x / rect.width;
    const index = Math.min(
      DESIGN_PALETTE.length - 1,
      Math.floor(ratio * DESIGN_PALETTE.length)
    );
    setActiveSwatchIndex(index);
  };

  // Touch pinch-to-resize handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setInitialPinchDist(dist);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && initialPinchDist !== null) {
      const currentDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = currentDist / initialPinchDist;
      setSpecimenScale((prev) => Math.max(0.7, Math.min(1.8, prev * factor)));
      setInitialPinchDist(currentDist);
    }
  };

  const handleTouchEnd = () => {
    setInitialPinchDist(null);
  };

  // Mouse drag handlers for type specimen
  const handleSpecimenMouseDown = (e: React.MouseEvent) => {
    setIsDraggingSpecimen(true);
    setDragStart({ x: e.clientX - specimenOffset.x, y: e.clientY - specimenOffset.y });
  };

  const handleSpecimenMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingSpecimen) return;
    setSpecimenOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleSpecimenMouseUp = () => {
    setIsDraggingSpecimen(false);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSent(true);
    setTimeout(() => {
      setSenderName('');
      setSenderEmail('');
      setSenderMessage('');
      setContactSent(false);
    }, 4500);
  };

  const activeSwatch = DESIGN_PALETTE[activeSwatchIndex];

  return (
    <div className="min-h-screen bg-[#071923] text-[#F4F1E8] relative selection:bg-[#36C9BD]/25 selection:text-[#F4F1E8] font-sans overflow-x-hidden">
      {/* Authentic Risograph Cursor Dot Trail */}
      <RisographCursor />

      {/* Editorial Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#071923]/92 border-b border-white/10 backdrop-blur-xl px-6 py-4">
        <nav className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/portfolio" className="group flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/5 border border-white/20 flex items-center justify-center font-mono font-bold text-xs text-[#36C9BD] group-hover:border-[#36C9BD] transition-all">
                ✦
              </span>
              <div className="flex flex-col">
                <span className="font-display font-bold text-sm tracking-tight text-[#F4F1E8] group-hover:text-[#36C9BD] transition-colors">
                  STUDIO MONOGRAPH
                </span>
                <span className="font-mono text-[9px] text-[#A7B6B8] tracking-widest uppercase">
                  Brand Architecture & Typography
                </span>
              </div>
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-8 font-mono text-xs text-[#A7B6B8]">
            <a href="#projects" className="hover:text-white transition-colors">
              [01 Spreads]
            </a>
            <a href="#specimens" className="hover:text-white transition-colors">
              [02 Specimens]
            </a>
            <a href="#swatches" className="hover:text-white transition-colors">
              [03 Filmstrip]
            </a>
            <a href="#talks" className="hover:text-white transition-colors">
              [04 Lectures]
            </a>
            <a href="#contact" className="hover:text-white transition-colors">
              [05 Colophon]
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/chat"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/15 hover:border-[#36C9BD]/60 text-xs font-mono text-[#A7B6B8] hover:text-white transition-all"
            >
              <span>IN-GRES AI Portal</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#36C9BD]" />
            </Link>
          </div>
        </nav>
      </header>

      {/* HERO SECTION: Oversized Typographic Name Treatment */}
      <section className="relative mx-auto max-w-7xl px-6 pt-24 pb-36 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[#36C9BD] uppercase tracking-widest mb-6 animate-fade-in">
          <span className="px-2.5 py-0.5 rounded bg-[#36C9BD]/10 border border-[#36C9BD]/20">
            PRINT MONOGRAPH VOL. 2025
          </span>
          <span className="text-white/20">•</span>
          <span className="text-[#A7B6B8]">EDITORIAL ART DIRECTION & VISUAL SYSTEMS</span>
        </div>

        {/* Kinetic Oversized Typographic Name Treatment */}
        <div className="overflow-hidden">
          <h1 className="font-display font-black text-6xl sm:text-8xl lg:text-9xl uppercase tracking-tighter leading-[0.92] text-[#F4F1E8] animate-editorial-reveal">
            Design <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#36C9BD] via-[#F4F1E8] to-[#E7B66B]">
              Monograph
            </span>
          </h1>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-end border-t border-white/10 pt-8 font-sans">
          <div className="md:col-span-8">
            <p className="text-xl sm:text-2xl font-light text-[#A7B6B8] leading-relaxed max-w-3xl">
              Brand systems, structural packaging, radical posters, and bespoke type design. Engineered as an opinionated print publication with high-contrast editorial hierarchy.
            </p>
          </div>

          <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3 font-mono text-xs">
            <a
              href="#projects"
              className="inline-flex items-center justify-between gap-3 px-6 py-3.5 rounded-2xl bg-[#36C9BD] text-[#071923] font-bold transition hover:bg-[#36C9BD]/90 shadow-aqua group"
            >
              <span>Inspect Project Spreads</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#specimens"
              className="inline-flex items-center justify-between gap-3 px-6 py-3.5 rounded-2xl bg-[#102A35] border border-white/10 hover:border-white/25 text-[#F4F1E8] font-medium transition"
            >
              <span>Download Type Specimens</span>
              <Download className="w-4 h-4 text-[#36C9BD]" />
            </a>
          </div>
        </div>

        {/* Monograph Lead Metadata Matrix */}
        <div className="mt-20 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6 font-mono text-xs">
          <div>
            <span className="text-[#A7B6B8]/70 block uppercase tracking-wider">PRACTICE DOMAIN</span>
            <span className="font-bold text-base text-[#F4F1E8] mt-1 block">Brand & Type Systems</span>
            <span className="text-[10px] text-[#36C9BD]">Identity, Packaging, Posters</span>
          </div>
          <div>
            <span className="text-[#A7B6B8]/70 block uppercase tracking-wider">FOUNDRY SPECIMENS</span>
            <span className="font-bold text-base text-[#F4F1E8] mt-1 block">4 Custom Families</span>
            <span className="text-[10px] text-[#36C9BD]">Variable Axes & Gazette Folios</span>
          </div>
          <div>
            <span className="text-[#A7B6B8]/70 block uppercase tracking-wider">AESTHETIC GRID</span>
            <span className="font-bold text-base text-[#F4F1E8] mt-1 block">Swiss Asymmetric</span>
            <span className="text-[10px] text-[#36C9BD]">High-Contrast Monograph</span>
          </div>
          <div>
            <span className="text-[#A7B6B8]/70 block uppercase tracking-wider">STUDIO LOCATION</span>
            <span className="font-bold text-base text-[#F4F1E8] mt-1 block">Zurich & New Delhi</span>
            <span className="text-[10px] text-[#36C9BD]">Global Cultural Projects</span>
          </div>
        </div>
      </section>

      {/* PROJECTS SECTION: Vertically Scrollable Editorial Spreads */}
      <section id="projects" className="py-28 mx-auto max-w-7xl px-6 space-y-32">
        <div className="border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 font-mono">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#36C9BD] block">
              PORTFOLIO SPREADS
            </span>
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-[#F4F1E8] tracking-tight mt-1">
              Curated Editorial Spreads
            </h2>
          </div>
          <span className="text-xs text-[#A7B6B8]">
            Each project presented as a publication folio
          </span>
        </div>

        {PORTFOLIO_PROJECTS.map((proj, idx) => (
          <article
            key={proj.id}
            className="p-8 sm:p-14 rounded-3xl border border-white/15 shadow-floating backdrop-blur-xl relative overflow-hidden transition-all duration-500 hover:border-[#36C9BD]/50"
            style={{ background: proj.bgTexture }}
          >
            {/* Watermark Spread Number */}
            <span
              className="absolute -right-8 -bottom-14 font-display font-black text-9xl sm:text-[14rem] text-white/[0.03] select-none pointer-events-none"
              aria-hidden="true"
            >
              0{idx + 1}
            </span>

            {/* Folio Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-6 gap-3 font-mono">
              <span className="text-xs font-bold text-[#36C9BD] uppercase tracking-widest">
                {proj.folio}
              </span>
              <div className="flex items-center gap-3 text-xs text-[#A7B6B8]">
                <span className="px-2.5 py-0.5 rounded bg-white/5 border border-white/10 text-white">
                  {proj.discipline}
                </span>
                <span>•</span>
                <span>{proj.client}</span>
                <span>•</span>
                <span>{proj.year}</span>
              </div>
            </div>

            {/* Spread Main Title & Lead */}
            <div className="my-10 max-w-4xl">
              <h3 className="font-display font-black text-4xl sm:text-6xl text-white tracking-tight leading-[1.05]">
                {proj.title}
              </h3>
              <p className="font-mono text-sm sm:text-base text-[#36C9BD] mt-3 font-medium">
                {proj.subtitle}
              </p>
            </div>

            {/* Interactive Animated Logo / Construction Element for Spread 01 */}
            {proj.discipline === 'LOGO SYSTEM' && (
              <div
                ref={logoRef}
                className="my-10 p-8 rounded-2xl bg-black/50 border border-white/10 flex flex-col md:flex-row items-center justify-between gap-8"
              >
                <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
                  {/* Dynamic Constructing / Rotating SVG Logo Element */}
                  <svg
                    viewBox="0 0 160 160"
                    className={`w-full h-full transition-transform duration-1000 ${
                      logoConstructed ? 'rotate-90 scale-100' : 'rotate-0 scale-90'
                    }`}
                  >
                    {/* Interlocking Monogram Geometries */}
                    <circle
                      cx="80"
                      cy="80"
                      r="65"
                      fill="none"
                      stroke="#36C9BD"
                      strokeWidth="3"
                      strokeDasharray="400"
                      strokeDashoffset={logoConstructed ? '0' : '400'}
                      className="transition-all duration-1000 ease-out"
                    />
                    <path
                      d="M 30,80 L 130,80 M 80,30 L 80,130"
                      stroke="#F4F1E8"
                      strokeWidth="4"
                      strokeLinecap="square"
                      strokeDasharray="200"
                      strokeDashoffset={logoConstructed ? '0' : '200'}
                      className="transition-all duration-1000 delay-300 ease-out"
                    />
                    <rect
                      x="50"
                      y="50"
                      width="60"
                      height="60"
                      fill="none"
                      stroke="#E7B66B"
                      strokeWidth="2.5"
                      transform={`rotate(${logoConstructed ? 45 : 0} 80 80)`}
                      className="transition-transform duration-1000 delay-500 ease-out"
                    />
                  </svg>
                </div>

                <div className="space-y-2 font-mono text-xs text-[#A7B6B8] max-w-xl">
                  <span className="text-[#36C9BD] uppercase font-bold block">
                    [DYNAMIC LOGO CONSTRUCT ENGINE]
                  </span>
                  <p className="text-sm font-sans text-white/90 leading-relaxed">
                    Scroll-triggered algorithmic logo build. Demonstrates rotational kinetic invariance across Euclidean quarter-arcs, square coordinate framing, and responsive vector collapse.
                  </p>
                  <button
                    onClick={() => setLogoConstructed((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#36C9BD] text-[11px] font-mono transition-colors mt-2"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>Re-trigger Construction Animation</span>
                  </button>
                </div>
              </div>
            )}

            {/* Editorial Copy 2-Column Monograph Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs sm:text-sm text-[#A7B6B8] leading-relaxed border-t border-white/10 pt-8 font-sans">
              <p>{proj.editorialCopy[0]}</p>
              <p>{proj.editorialCopy[1]}</p>
            </div>

            {/* Print Production Specifications Folio */}
            <div className="my-8 pt-6 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
              {proj.specifications.map((spec, sIdx) => (
                <div key={sIdx} className="p-3.5 rounded-xl bg-black/40 border border-white/10">
                  <span className="text-[10px] text-[#A7B6B8]/70 uppercase tracking-wider block">
                    {spec.label}
                  </span>
                  <span className="text-white font-bold mt-1 block truncate">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* TYPE SPECIMENS SECTION: Draggable & Pinch-To-Resize Canvas */}
      <section id="specimens" className="py-28 mx-auto max-w-7xl px-6 border-t border-white/10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 font-mono">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#36C9BD] block mb-1">
              FOUNDRY ARCHIVE
            </span>
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-[#F4F1E8] tracking-tight">
              Type Specimens & Variable Axes
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#A7B6B8] max-w-md font-sans">
            Interactive type specimen folio. Click-and-drag to pan around the specimen canvas, or pinch / zoom to evaluate optical weight rendering.
          </p>
        </div>

        {/* Specimen Interactive Workspace */}
        <div className="rounded-3xl bg-[#0B222D] border border-white/15 p-6 shadow-floating overflow-hidden relative">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10 font-mono text-xs">
            <div className="flex items-center gap-3 text-[#A7B6B8]">
              <span className="flex items-center gap-1.5 text-[#36C9BD]">
                <Move className="w-4 h-4" />
                <span>Pan & Pinch Canvas</span>
              </span>
              <span>•</span>
              <span>Scale: {Math.round(specimenScale * 100)}%</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSpecimenScale((s) => Math.max(0.7, s - 0.1))}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-colors"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSpecimenScale((s) => Math.min(1.8, s + 0.1))}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-colors"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setSpecimenScale(1);
                  setSpecimenOffset({ x: 0, y: 0 });
                }}
                className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[#A7B6B8] hover:text-white transition-colors text-xs"
              >
                Reset Canvas
              </button>
              <a
                href="/api/v1/groundwater/export"
                download="FRAKTUR-GROTESK-SPECIMEN.pdf"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#36C9BD] text-[#071923] font-bold text-xs hover:bg-[#36C9BD]/90 transition shadow-subtle ml-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Specimen PDF</span>
              </a>
            </div>
          </div>

          {/* Draggable & Pinch-Sensitive Canvas Sheet */}
          <div
            onMouseDown={handleSpecimenMouseDown}
            onMouseMove={handleSpecimenMouseMove}
            onMouseUp={handleSpecimenMouseUp}
            onMouseLeave={handleSpecimenMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="min-h-[460px] rounded-2xl bg-black border border-white/10 p-8 sm:p-12 cursor-grab active:cursor-grabbing select-none relative overflow-hidden transition-transform duration-75"
            style={{
              transform: `translate(${specimenOffset.x}px, ${specimenOffset.y}px) scale(${specimenScale})`,
              transformOrigin: 'center center',
            }}
          >
            {/* Specimen Broadsheet Folio Layout */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b border-white/20 pb-8 gap-4 font-mono">
              <div>
                <span className="text-xs text-[#36C9BD] uppercase tracking-widest block">
                  FOUNDRY SPECIMEN NO. 44 // OPEN AXIS
                </span>
                <h3 className="font-display font-black text-3xl sm:text-5xl text-white mt-1">
                  Fraktur Grotesk Variable
                </h3>
                <span className="text-xs text-[#A7B6B8] mt-2 block">
                  Designed by Studio Monograph • 840 Glyphs • Latin Extended A & B
                </span>
              </div>
              <span className="text-right text-xs text-[#A7B6B8] hidden sm:block">
                OPENTYPE OTF • WOFF2 • VARIABLE
              </span>
            </div>

            {/* Oversized Character Cascade */}
            <div className="my-10 space-y-4">
              <div className="font-display font-extrabold text-5xl sm:text-7xl lg:text-8xl tracking-tight text-white leading-none break-all">
                Aa Bb Cc Dd Ee Ff Gg
              </div>
              <div className="font-mono text-2xl sm:text-4xl text-[#36C9BD] tracking-widest">
                0123456789 &?!%#
              </div>
            </div>

            {/* Multi-Weight Specimen Hierarchy */}
            <div className="border-t border-white/15 pt-8 space-y-4 font-sans">
              <div className="flex items-baseline justify-between border-b border-white/5 pb-2">
                <span className="font-mono text-xs text-[#A7B6B8]">100 THIN</span>
                <p className="font-extralight text-xl text-white truncate max-w-2xl">
                  Form follows rhythm across asymmetric typographic architectures.
                </p>
              </div>
              <div className="flex items-baseline justify-between border-b border-white/5 pb-2">
                <span className="font-mono text-xs text-[#A7B6B8]">400 REGULAR</span>
                <p className="font-normal text-xl text-white truncate max-w-2xl">
                  Reductive geometries balance calligraphic fracture against optical density.
                </p>
              </div>
              <div className="flex items-baseline justify-between border-b border-white/5 pb-2">
                <span className="font-mono text-xs text-[#A7B6B8]">900 BLACK</span>
                <p className="font-black text-xl text-white truncate max-w-2xl">
                  Opinionated brutalist display weights commanding cultural monographs.
                </p>
              </div>
            </div>

            {/* Specimen Footer */}
            <div className="mt-8 pt-6 border-t border-dashed border-white/15 flex items-center justify-between font-mono text-[10px] text-[#A7B6B8]">
              <span>FOLIO EDITION 2025 • STUDIO MONOGRAPH FOUNDRY</span>
              <span>PINCH TO ZOOM • DRAG TO REPOSITION CANVAS</span>
            </div>
          </div>
        </div>
      </section>

      {/* COLOR PALETTE SWATCHES SECTION: Filmstrip Scrubber */}
      <section id="swatches" className="py-28 mx-auto max-w-7xl px-6 border-t border-white/10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 font-mono">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#36C9BD] block mb-1">
              PRINT COLOR CHROMATICS
            </span>
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-[#F4F1E8] tracking-tight">
              Filmstrip Swatch Scrubber
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#A7B6B8] max-w-md font-sans">
            Move mouse horizontally over the filmstrip to scrub through brand ink formulations, Pantone references, and tactile paper stocks.
          </p>
        </div>

        {/* Filmstrip Container with Analog Perforation Holes */}
        <div
          ref={filmstripRef}
          onMouseMove={handleFilmstripMouseMove}
          className="rounded-3xl bg-black border border-white/20 overflow-hidden cursor-crosshair select-none shadow-floating"
        >
          {/* Top Film Sprocket Holes */}
          <div className="flex items-center justify-between px-3 py-2.5 bg-neutral-950 border-b border-white/10 gap-2 overflow-hidden">
            {Array.from({ length: 28 }).map((_, i) => (
              <span
                key={i}
                className="w-4 h-2.5 rounded-[2px] bg-neutral-800 shrink-0 border border-neutral-700"
              />
            ))}
          </div>

          {/* Filmstrip Swatch Ribbon */}
          <div className="grid grid-cols-6 h-36 sm:h-44">
            {DESIGN_PALETTE.map((swatch, idx) => {
              const isActive = idx === activeSwatchIndex;
              return (
                <div
                  key={swatch.name}
                  onClick={() => setActiveSwatchIndex(idx)}
                  className={`relative transition-all duration-300 flex flex-col justify-end p-4 cursor-pointer ${
                    isActive ? 'scale-y-105 z-10 shadow-elevated' : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                >
                  {isActive && (
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                      <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-black/70 text-white border border-white/20">
                        ACTIVE
                      </span>
                      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    </div>
                  )}

                  <div className="bg-black/60 backdrop-blur-md p-1.5 rounded-lg border border-white/15 text-white font-mono text-[11px] font-bold truncate">
                    {swatch.hex}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Film Sprocket Holes */}
          <div className="flex items-center justify-between px-3 py-2.5 bg-neutral-950 border-t border-white/10 gap-2 overflow-hidden">
            {Array.from({ length: 28 }).map((_, i) => (
              <span
                key={i}
                className="w-4 h-2.5 rounded-[2px] bg-neutral-800 shrink-0 border border-neutral-700"
              />
            ))}
          </div>
        </div>

        {/* Active Swatch Specimen Card */}
        {activeSwatch && (
          <div className="mt-8 p-8 rounded-3xl bg-[#0B222D] border border-white/15 grid grid-cols-1 md:grid-cols-12 gap-8 items-center shadow-card font-sans">
            <div className="md:col-span-4 flex items-center gap-5">
              <div
                className="w-20 h-20 rounded-2xl shrink-0 shadow-elevated border border-white/20"
                style={{ backgroundColor: activeSwatch.hex }}
              />
              <div>
                <span className="font-mono text-[10px] text-[#36C9BD] uppercase tracking-widest block">
                  ACTIVE INK SPECIMEN
                </span>
                <h3 className="font-display font-extrabold text-2xl text-white">
                  {activeSwatch.name}
                </h3>
                <span className="font-mono text-xs text-[#A7B6B8] block mt-0.5">
                  {activeSwatch.hex}
                </span>
              </div>
            </div>

            <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-white/10 md:pl-8 space-y-1.5">
              <span className="font-mono text-[10px] text-[#A7B6B8] uppercase tracking-wider block">
                EDITORIAL ROLE & CONTEXT
              </span>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                {activeSwatch.usage}
              </p>
            </div>

            <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-white/10 md:pl-8 font-mono text-xs space-y-2">
              <div>
                <span className="text-[10px] text-[#A7B6B8] uppercase block">MATCHING PANTONE</span>
                <span className="text-white font-bold">{activeSwatch.pantone}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#A7B6B8] uppercase block">PROCESS CMYK</span>
                <span className="text-[#36C9BD]">{activeSwatch.cmyk}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#A7B6B8] uppercase block">RECOMMENDED STOCK</span>
                <span className="text-white/80">{activeSwatch.paperStock}</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* LECTURES & TALKS SECTION: Embedded Video Player */}
      <section id="talks" className="py-28 mx-auto max-w-7xl px-6 border-t border-white/10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 font-mono">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#36C9BD] block mb-1">
              PUBLIC DISCOURSE
            </span>
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-[#F4F1E8] tracking-tight">
              Lectures & Critical Talks
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#A7B6B8] max-w-md font-sans">
            Keynotes, symposia, and documented lectures examining type design, post-digital publishing, and typographic dissent.
          </p>
        </div>

        {/* Embedded Video Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 rounded-3xl bg-black border border-white/15 overflow-hidden shadow-floating">
            <div className="relative aspect-video w-full bg-neutral-950 flex items-center justify-center">
              {playingVideo ? (
                <iframe
                  src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1"
                  title="Design Monograph Lecture"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <div
                  onClick={() => setPlayingVideo(true)}
                  className="relative w-full h-full bg-cover bg-center flex items-center justify-center cursor-pointer group"
                  style={{
                    backgroundImage:
                      'url(https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80)',
                  }}
                >
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] group-hover:bg-black/40 transition-colors" />

                  {/* Play Button */}
                  <div className="relative z-10 w-24 h-24 rounded-full bg-[#36C9BD] text-[#071923] flex items-center justify-center shadow-aqua group-hover:scale-110 transition-transform">
                    <Play className="w-10 h-10 fill-current ml-1" />
                  </div>

                  <div className="absolute bottom-6 left-6 right-6 z-10 flex items-center justify-between font-mono text-xs text-white">
                    <span className="px-3 py-1 rounded bg-black/80 backdrop-blur-md border border-white/15">
                      44 MINS // BASEL TYPOGRAPHY SUMMIT
                    </span>
                    <span className="text-[#36C9BD] font-bold">CLICK TO STREAM KEYNOTE</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 bg-[#0B222D] space-y-3 font-sans">
              <span className="font-mono text-xs text-[#36C9BD] uppercase tracking-widest block">
                FEATURED KEYNOTE DISCOURSE
              </span>
              <h3 className="font-display font-black text-2xl sm:text-3xl text-white">
                The Death of the Grid (And Its Resurrection in Generative Systems)
              </h3>
              <p className="text-xs sm:text-sm text-[#A7B6B8] leading-relaxed">
                Examining how modern computational tools liberate and reinforce the classical Swiss International Typographic Style, turning static printed monographs into living algorithmic architectures.
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4 font-mono text-xs">
            <span className="text-[#A7B6B8] uppercase tracking-wider block">
              ARCHIVE SESSIONS // 3 TALKS
            </span>

            <div className="p-5 rounded-2xl bg-[#0B222D] border border-[#36C9BD]/60 shadow-aqua text-white space-y-1.5">
              <span className="text-[#36C9BD] text-[10px] uppercase font-bold block">CURRENTLY ACTIVE</span>
              <h4 className="font-display font-bold text-base leading-snug">
                The Death of the Grid (And Its Resurrection)
              </h4>
              <p className="text-[#A7B6B8] text-xs font-sans">Basel Typography Biennale • 44 mins</p>
            </div>

            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-white/25 text-[#A7B6B8] hover:text-white transition-colors cursor-pointer space-y-1.5">
              <span className="text-[10px] uppercase block">RECORDED SESSION 02</span>
              <h4 className="font-display font-bold text-base leading-snug">
                Tactile Ink & Structural Packaging Engineering
              </h4>
              <p className="text-xs font-sans text-white/60">Copenhagen Design Week • 38 mins</p>
            </div>

            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-white/25 text-[#A7B6B8] hover:text-white transition-colors cursor-pointer space-y-1.5">
              <span className="text-[10px] uppercase block">RECORDED SESSION 03</span>
              <h4 className="font-display font-bold text-base leading-snug">
                Radical Variable Typesetting in Editorial Spaces
              </h4>
              <p className="text-xs font-sans text-white/60">Zurich Arts Forum • 32 mins</p>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT & COLOPHON SECTION */}
      <section id="contact" className="py-28 mx-auto max-w-7xl px-6 border-t border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <span className="font-mono text-xs uppercase tracking-widest text-[#36C9BD] block">
              COLOPHON & COMMISSIONS
            </span>
            <h2 className="font-display font-black text-4xl sm:text-6xl text-white tracking-tight leading-tight">
              Initiate Editorial Correspondence
            </h2>
            <p className="text-xs sm:text-sm text-[#A7B6B8] leading-relaxed font-sans">
              Currently accepting selected cultural commissions for brand architecture, book design, type design, and creative direction.
            </p>

            <div className="pt-6 space-y-3 font-mono text-xs text-[#A7B6B8]">
              <div>
                <span className="text-white block font-bold">STUDIO MONOGRAPH ARCHIVE</span>
                <span>Gotthardstrasse 26, 8002 Zürich, Switzerland</span>
              </div>
              <div>
                <span className="text-white block font-bold">DIRECT DISPATCH</span>
                <span className="text-[#36C9BD]">commissions@studiomonograph.design</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 rounded-3xl bg-[#0B222D] border border-white/15 shadow-floating">
            <h3 className="font-display font-bold text-2xl text-white mb-2">
              Send Project Brief
            </h3>
            <p className="text-xs text-[#A7B6B8] mb-6 font-sans">
              All inquiries receive direct correspondence within 48 hours.
            </p>

            {contactSent ? (
              <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 font-mono text-xs space-y-2">
                <span className="font-bold text-sm block">✓ Monograph Brief Dispatched</span>
                <p className="font-sans text-emerald-200/80">
                  Thank you, {senderName}. Your correspondence has been logged in our studio dispatch queue.
                </p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4 font-sans">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-[#A7B6B8] mb-1.5 uppercase">
                      Your Name / Studio
                    </label>
                    <input
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="e.g. Helena Vance"
                      className="w-full px-4 py-3 rounded-xl bg-black border border-white/15 text-white text-xs focus:outline-none focus:border-[#36C9BD] placeholder:text-white/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-[#A7B6B8] mb-1.5 uppercase">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="helena@studio.com"
                      className="w-full px-4 py-3 rounded-xl bg-black border border-white/15 text-white text-xs focus:outline-none focus:border-[#36C9BD] placeholder:text-white/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#A7B6B8] mb-1.5 uppercase">
                    Project Scope / Commission Brief
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={senderMessage}
                    onChange={(e) => setSenderMessage(e.target.value)}
                    placeholder="Describe identity requirements, print specifications, or type design parameters..."
                    className="w-full px-4 py-3 rounded-xl bg-black border border-white/15 text-white text-xs focus:outline-none focus:border-[#36C9BD] placeholder:text-white/30 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#36C9BD] text-[#071923] font-bold text-xs uppercase tracking-wider hover:bg-[#36C9BD]/90 transition shadow-aqua"
                >
                  <span>Dispatch Monograph Correspondence</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Colophon Footer */}
      <footer className="border-t border-white/10 bg-black/60 px-6 py-12 font-mono text-xs text-[#A7B6B8]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-white">
            <span className="text-[#36C9BD]">✦</span>
            <span className="font-bold">STUDIO MONOGRAPH // EDITORIAL ARCHIVE 2025</span>
          </div>

          <div className="flex items-center gap-6">
            <a href="#projects" className="hover:text-white transition-colors">
              Spreads
            </a>
            <a href="#specimens" className="hover:text-white transition-colors">
              Specimens
            </a>
            <a href="#swatches" className="hover:text-white transition-colors">
              Filmstrip
            </a>
            <a href="#talks" className="hover:text-white transition-colors">
              Talks
            </a>
            <Link to="/chat" className="text-[#36C9BD] hover:underline">
              IN-GRES AI Engine →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default DesignerPortfolioPage;
