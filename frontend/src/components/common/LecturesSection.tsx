import React, { useState } from 'react';
import { Play, Video, ExternalLink, Calendar, Clock, User, Award } from 'lucide-react';

interface Talk {
  id: string;
  title: string;
  speaker: string;
  organization: string;
  date: string;
  duration: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  keyTopics: string[];
}

const TALKS: Talk[] = [
  {
    id: 'talk-01',
    title: 'National Groundwater Assessment & Decadal Trajectory',
    speaker: 'Central Ground Water Board Directorate',
    organization: 'Ministry of Jal Shakti, Government of India',
    date: 'National Hydrogeological Summit',
    duration: '42 mins',
    description:
      'Comprehensive scientific presentation detailing the GEC-2015 methodology, categorization of 7,098 assessment units, and mitigation strategies for over-exploited agrarian belts.',
    videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0', // clean embed placeholder
    thumbnailUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
    keyTopics: ['GEC-2015 Standards', 'Aquifer Stress Mapping', 'Decadal Trajectory'],
  },
  {
    id: 'talk-02',
    title: 'Artificial Recharge Engineering in Basaltic Terrains',
    speaker: 'State Water Resources Research Bureau',
    organization: 'National Water Mission',
    date: 'Symposium on Sustainable Water Resources',
    duration: '35 mins',
    description:
      'Field hydrogeology insights into percolation tanks, subsurface check dams, and recharge shafts deployed across the Malwa Plateau and Deccan Traps.',
    videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0',
    thumbnailUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80',
    keyTopics: ['Check Dam Engineering', 'Percolation Rates', 'Deccan Basalt'],
  },
  {
    id: 'talk-03',
    title: 'Artificial Intelligence & RAG for National Hydrology',
    speaker: 'IN-GRES AI Geospatial Engineering Core',
    organization: 'Center for Water Informatics',
    date: 'AI in Environmental Governance Forum',
    duration: '28 mins',
    description:
      'Architectural breakdown of retrieval-augmented generation, multi-source statutory cross-verification, and dynamic geospatial telemetry integration.',
    videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0',
    thumbnailUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
    keyTopics: ['Hydrological RAG', 'Multi-Source Verification', 'Geospatial Telemetry'],
  },
];

export const LecturesSection: React.FC = () => {
  const [activeTalkId, setActiveTalkId] = useState<string>('talk-01');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const activeTalk = TALKS.find((t) => t.id === activeTalkId) || TALKS[0];

  return (
    <section id="talks" className="py-24 border-t border-ocean-border relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-ocean-aqua block mb-2">
              Scientific Discourse
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary tracking-tight">
              Lectures, Briefings & Scientific Talks
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-md font-sans">
            Recorded symposia and technical hydrogeological lectures by Central Ground Water Board scientists and water informatics researchers.
          </p>
        </div>

        {/* Video Player & Talk Details Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Embedded Player Screen (8 Cols) */}
          <div className="lg:col-span-8 rounded-2xl bg-neutral-950 border border-ocean-border/80 overflow-hidden shadow-floating">
            <div className="relative aspect-video w-full bg-black flex items-center justify-center">
              {isPlaying ? (
                <iframe
                  src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1"
                  title={activeTalk.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <div
                  className="relative w-full h-full bg-cover bg-center flex items-center justify-center cursor-pointer group"
                  style={{ backgroundImage: `url(${activeTalk.thumbnailUrl})` }}
                  onClick={() => setIsPlaying(true)}
                >
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] group-hover:bg-black/45 transition-colors" />

                  {/* Play Trigger Badge */}
                  <div className="relative z-10 w-20 h-20 rounded-full bg-ocean-aqua text-ocean-bg flex items-center justify-center shadow-aqua group-hover:scale-110 transition-transform">
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between text-xs font-mono text-white/90">
                    <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md border border-white/10">
                      {activeTalk.duration}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-ocean-aqua/20 text-ocean-aqua backdrop-blur-md border border-ocean-aqua/30 font-semibold">
                      Click to Play Scientific Briefing
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Video Metadata Panel */}
            <div className="p-6 bg-ocean-card/85 space-y-3 font-sans">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-ink-muted">
                <span className="text-ocean-aqua font-semibold">{activeTalk.organization}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {activeTalk.date}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {activeTalk.duration}
                </span>
              </div>

              <h3 className="font-display font-bold text-xl sm:text-2xl text-ink-primary">
                {activeTalk.title}
              </h3>

              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                {activeTalk.description}
              </p>

              {/* Topic Badges */}
              <div className="flex flex-wrap gap-2 pt-2">
                {activeTalk.keyTopics.map((topic, i) => (
                  <span
                    key={i}
                    className="font-mono text-[10px] px-2.5 py-1 rounded-md bg-ocean-surface border border-ocean-border text-ocean-aqua"
                  >
                    #{topic}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Talk Playlist Sidebar (4 Cols) */}
          <div className="lg:col-span-4 space-y-3">
            <span className="font-mono text-xs uppercase tracking-wider text-ink-muted block mb-2">
              Archival Lecture Sessions ({TALKS.length})
            </span>

            {TALKS.map((talk) => (
              <div
                key={talk.id}
                onClick={() => {
                  setActiveTalkId(talk.id);
                  setIsPlaying(false);
                }}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  activeTalkId === talk.id
                    ? 'bg-ocean-card border-ocean-aqua shadow-aqua text-ink-primary'
                    : 'bg-ocean-surface/60 border-ocean-border hover:border-ocean-aqua/40 text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1.5">
                  <span className="text-ocean-aqua">{talk.duration}</span>
                  <span className="text-ink-muted">{talk.date}</span>
                </div>
                <h4 className="font-display font-semibold text-sm leading-snug">
                  {talk.title}
                </h4>
                <p className="text-xs text-ink-muted mt-1 truncate">
                  {talk.speaker}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LecturesSection;
