
import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { LIAM_PORTRAIT, DEFAULT_FIELD_NOTES } from '../constants';
import { Marquee } from './ui/3d-testimonails';
import { SocialCommentCard } from './SocialCommentCard';
import { MagneticButton } from './ui/MagneticButton';

export const Collaboration: React.FC = () => {
  const { aboutData } = useContent();
  const { testimonials, testimonialsBackground } = aboutData;

  const [activeNote, setActiveNote] = React.useState<number | null>(null);
  const rawNotes = aboutData.fieldNotes && aboutData.fieldNotes.length > 0 ? aboutData.fieldNotes : DEFAULT_FIELD_NOTES;
  const notes = React.useMemo(() => {
    return rawNotes.filter((fn) => fn.n !== '05' && fn.n !== '5' && fn.label?.toLowerCase() !== 'discomfort');
  }, [rawNotes]);

  const cards = React.useMemo(() => {
    // Stack presets for photos peeking out in 3D around the top active card
    const stackPresets = [
      { rot: -6.5, x: -22, y: -16, scale: 0.95, opacity: 0.92, z: 35 },
      { rot: 6.8, x: 24, y: -22, scale: 0.92, opacity: 0.84, z: 30 },
      { rot: -8.5, x: -28, y: 18, scale: 0.89, opacity: 0.74, z: 25 },
      { rot: 7.5, x: 30, y: 20, scale: 0.86, opacity: 0.64, z: 20 },
    ];

    return notes.map((it, i) => {
      let style: React.CSSProperties;
      if (activeNote === null) {
        style = {
          opacity: 0,
          transform: `translate3d(${i % 2 === 0 ? -14 : 14}px, 24px, 0) scale(0.92) rotate(${i % 2 === 0 ? -4 : 4}deg)`,
          pointerEvents: 'none',
          zIndex: 10,
        };
      } else if (i === activeNote) {
        style = {
          opacity: 1,
          zIndex: 40,
          transform: 'translate3d(0, 0, 0) scale(1.02) rotate(0deg)',
          pointerEvents: 'none',
        };
      } else {
        const dist = (i - activeNote + notes.length) % notes.length;
        const slot = stackPresets[Math.min(dist - 1, stackPresets.length - 1)];
        style = {
          opacity: slot.opacity,
          zIndex: slot.z,
          transform: `translate3d(${slot.x}px, ${slot.y}px, 0) scale(${slot.scale}) rotate(${slot.rot}deg)`,
          pointerEvents: 'none',
        };
      }
      return { ...it, style };
    });
  }, [notes, activeNote]);
  
  // Generate mathematically deconflicted column tracks ensuring:
  // 1. Adjacent columns NEVER share cards (Pool A for Odd columns 1, 3, 5; Pool B for Even columns 2, 4),
  //    guaranteeing that adjacent columns moving in opposite directions can NEVER display the same card side-by-side!
  // 2. Both Pool A and Pool B receive a balanced mix of platforms (Instagram, YouTube, Twitter, LinkedIn).
  // 3. Same-direction columns (1, 3, 5) and (2, 4) are phase-staggered so duplicate cards are offset by
  //    hundreds of pixels, ensuring as few duplicates (or zero) are visible on screen at any instant.
  const { col1, col2, col3, col4, col5, trackCount } = React.useMemo(() => {
    if (!testimonials || testimonials.length === 0) {
      return { col1: [], col2: [], col3: [], col4: [], col5: [], trackCount: 0 };
    }

    const n = testimonials.length;

    // Helper: repeat an array until it has at least minCount elements to prevent visual gaps in vertical marquee
    const padToMin = (arr: typeof testimonials, minCount = 6) => {
      let res = [...arr];
      while (res.length < minCount) {
        res = [...res, ...arr];
      }
      return res;
    };

    // Helper: rotate array by offset
    const rotate = (arr: typeof testimonials, offset: number) => {
      if (arr.length === 0) return [];
      const len = arr.length;
      const effectiveOffset = ((offset % len) + len) % len;
      return [...arr.slice(effectiveOffset), ...arr.slice(0, effectiveOffset)];
    };

    if (n >= 6) {
      // Step 1: Group by platform so we can balance platforms evenly across both pools
      const platformMap: Record<string, typeof testimonials> = {
        instagram: [],
        youtube: [],
        twitter: [],
        linkedin: [],
      };

      testimonials.forEach((t) => {
        const p = (t.platform || 'instagram').toLowerCase();
        if (!platformMap[p]) platformMap[p] = [];
        platformMap[p].push(t);
      });

      // Step 2: Deal cards alternatingly into Pool A (Down columns: 1, 3, 5) and Pool B (Up columns: 2, 4)
      const poolA: typeof testimonials = [];
      const poolB: typeof testimonials = [];
      let dealToA = true;

      const orderPlatforms = ['instagram', 'youtube', 'twitter', 'linkedin'];
      orderPlatforms.forEach((platformKey) => {
        const items = platformMap[platformKey] || [];
        items.forEach((item) => {
          if (dealToA) {
            poolA.push(item);
          } else {
            poolB.push(item);
          }
          dealToA = !dealToA;
        });
      });

      // Guard if either pool is too small
      if (poolA.length === 0) poolA.push(...poolB);
      if (poolB.length === 0) poolB.push(...poolA);

      // Step 3: Interleave platforms within each pool to prevent consecutive cards from having the same platform
      const interleavePool = (pool: typeof testimonials) => {
        const byPlat: Record<string, typeof testimonials> = {};
        pool.forEach((item) => {
          const p = (item.platform || 'instagram').toLowerCase();
          if (!byPlat[p]) byPlat[p] = [];
          byPlat[p].push(item);
        });

        const interleaved: typeof testimonials = [];
        let hasMore = true;
        let pIdx = 0;
        while (hasMore) {
          hasMore = false;
          for (const p of orderPlatforms) {
            if (byPlat[p] && pIdx < byPlat[p].length) {
              interleaved.push(byPlat[p][pIdx]);
              hasMore = true;
            }
          }
          pIdx++;
        }
        return interleaved;
      };

      const sortedPoolA = interleavePool(poolA);
      const sortedPoolB = interleavePool(poolB);

      // Step 4: Stagger starting indices for same-direction columns:
      // Odd columns (1, 3, 5) all scroll DOWN:
      // Col 1 starts at 0
      // Col 3 starts offset by ~35-45% of Pool A
      // Col 5 starts offset by ~70-80% of Pool A
      const offsetA1 = 0;
      const offsetA3 = Math.max(1, Math.round(sortedPoolA.length * 0.38));
      const offsetA5 = Math.max(2, Math.round(sortedPoolA.length * 0.72));

      // Even columns (2, 4) all scroll UP:
      // Col 2 starts at 0
      // Col 4 starts offset by ~50% of Pool B
      const offsetB2 = 0;
      const offsetB4 = Math.max(1, Math.round(sortedPoolB.length * 0.5));

      const c1 = padToMin(rotate(sortedPoolA, offsetA1), 6);
      const c2 = padToMin(rotate(sortedPoolB, offsetB2), 6);
      const c3 = padToMin(rotate(sortedPoolA, offsetA3), 6);
      const c4 = padToMin(rotate(sortedPoolB, offsetB4), 6);
      const c5 = padToMin(rotate(sortedPoolA, offsetA5), 6);

      return {
        col1: c1,
        col2: c2,
        col3: c3,
        col4: c4,
        col5: c5,
        trackCount: Math.max(c1.length, c2.length),
      };
    } else {
      // Fallback for small collections (N < 6):
      // Each column uses all cards with maximal cyclic stride so adjacent columns never align
      const c1 = padToMin(rotate(testimonials, 0), 6);
      const c2 = padToMin(rotate(testimonials, 1), 6);
      const c3 = padToMin(rotate(testimonials, 2), 6);
      const c4 = padToMin(rotate(testimonials, 3), 6);
      const c5 = padToMin(rotate(testimonials, 4), 6);

      return {
        col1: c1,
        col2: c2,
        col3: c3,
        col4: c4,
        col5: c5,
        trackCount: c1.length,
      };
    }
  }, [testimonials]);

  // Synchronize same-direction columns so their spatial offsets remain constant and never drift into collision!
  const baseDuration = Math.max(36, Math.round(trackCount * 5.2));
  // Downwards columns (1, 3, 5): locked to baseDuration to preserve constant phase distance
  const dur1 = `${baseDuration}s`;
  const dur3 = `${baseDuration}s`;
  const dur5 = `${baseDuration}s`;
  // Upwards columns (2, 4): synchronized slightly different pace for organic counter-scrolling
  const upDuration = Math.round(baseDuration * 1.12);
  const dur2 = `${upDuration}s`;
  const dur4 = `${upDuration}s`;

  // Optimize image size function
  const getOptimizedBg = (url?: string) => {
    if(!url) return "";
    if(url.includes("images.unsplash.com")) {
      const base = url.split("?")[0];
      return `${base}?q=80&w=2000&auto=format&fit=crop`;
    }
    return url;
  };

  return (
    <div className="bg-[#050505]">
      {/* Redesigned About Section */}
      <section
        id="about"
        className="relative bg-[#050505] text-[#F5F5F7] font-archivo py-[clamp(56px,7vh,88px)] px-6 sm:px-10 lg:pl-[clamp(112px,9vw,152px)] lg:pr-[clamp(40px,6vw,96px)] flex justify-center overflow-hidden border-b border-white/10"
      >
        {/* Subtle topographic contour lines behind the right half only */}
        <div
          aria-hidden="true"
          className="absolute right-0 inset-y-0 w-[72%] lg:w-[56%] z-0 pointer-events-none select-none overflow-hidden"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 28%, black 60%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 28%, black 60%, black 100%)',
          }}
        >
          <div className="absolute inset-0 bg-topo opacity-[0.42]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050505] via-transparent to-[#050505]" />
        </div>

        <div className="relative z-10 w-full max-w-[1060px] flex flex-col gap-[clamp(24px,3.2vh,38px)]">
          {/* Header */}
          <header className="flex flex-col gap-1.5">
            <h2 className="m-0 text-[clamp(32px,4vw,54px)] leading-[0.98] tracking-[-0.03em] font-bold font-archivo text-white max-w-[18ch] text-balance">
              Visualizing <em className="italic text-[#C9A96E]">the unseen.</em>
            </h2>
          </header>

          {/* Main Grid - Top-aligned polaroid + capped ~60-65ch editorial column */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(250px,clamp(260px,24vw,320px))_1fr] gap-[clamp(28px,4.5vw,64px)] items-start">
            {/* Portrait / Interactive Card Stack */}
            <figure
              className={`m-0 flex flex-col gap-3.5 w-full max-w-[320px] mx-auto lg:mx-0 ${
                aboutData.portraitSide === 'Right' ? 'order-1 lg:order-2' : 'order-1 lg:order-1'
              } lg:sticky lg:top-8`}
            >
              <div className="relative w-full aspect-[4/5] max-h-[min(50vh,410px)] flex items-center justify-center select-none">
                {/* Base Portrait Container (Weathered Aged Polaroid Instant Print) */}
                <div
                  className="absolute inset-0 rounded-[6px] sm:rounded-[8px] will-change-transform border border-[#C9BC9E] p-3 sm:p-3.5 pb-4 sm:pb-5 flex flex-col overflow-hidden group -rotate-[1.2deg] hover:rotate-0 transition-transform duration-500"
                  style={{
                    background: 'linear-gradient(155deg, #F1EBDD 0%, #E7DEC9 55%, #DBD0B6 100%)',
                    boxShadow:
                      '0 26px 55px rgba(0,0,0,0.88), 0 6px 16px rgba(0,0,0,0.45), inset 0 0 22px rgba(96,74,40,0.24), inset 0 1px 0 rgba(255,255,255,0.65)',
                  }}
                >
                  {/* Tactile aged paper fiber speckle & subtle corner foxing */}
                  <div
                    className="absolute inset-0 pointer-events-none opacity-[0.16] mix-blend-multiply"
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)' opacity='0.55'/%3E%3C/svg%3E\")",
                    }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 12% 8%, rgba(112,86,48,0.12) 0%, transparent 32%), radial-gradient(circle at 92% 94%, rgba(92,68,36,0.18) 0%, transparent 36%), linear-gradient(125deg, rgba(255,255,255,0.22) 0%, transparent 35%, rgba(0,0,0,0.06) 100%)',
                    }}
                  />

                  {/* Polaroid Upper Recessed Photo Aperture */}
                  <div className="relative w-full flex-1 min-h-0 rounded-[2px] overflow-hidden border border-[#2d261d]/35 bg-[#12100e] shadow-[inset_0_2px_7px_rgba(0,0,0,0.75)]">
                    {/* Portrait Image */}
                    <img
                      src={
                        !aboutData.portrait || aboutData.portrait.includes('1516035069371')
                          ? LIAM_PORTRAIT
                          : aboutData.portrait
                      }
                      alt={aboutData.portraitName || 'Liam Leslie'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-[50%_22%] grayscale contrast-[1.08] brightness-[0.95] sepia-[0.08] group-hover:grayscale-[25%] group-hover:sepia-[0.02] group-hover:brightness-100 transition-all duration-700 pointer-events-none"
                    />

                    {/* Analog emulsion vignette, corner aging & diagonal glossy film reflection */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle at center, transparent 52%, rgba(18,14,10,0.52) 100%)',
                      }}
                    />
                    <div
                      className="absolute inset-0 pointer-events-none opacity-65"
                      style={{
                        background:
                          'linear-gradient(122deg, rgba(255,252,240,0.16) 0%, rgba(255,255,255,0.04) 24%, transparent 44%)',
                      }}
                    />
                    {/* Fine film dust / surface wear */}
                    <div
                      className="absolute inset-0 pointer-events-none opacity-[0.07] mix-blend-screen"
                      style={{
                        backgroundImage:
                          "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='d'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.2' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23d)'/%3E%3C/svg%3E\")",
                      }}
                    />
                  </div>

                  {/* Polaroid Classic Bottom Chin (Liam's Portrait - Aged Ink Text) */}
                  <div className="pt-2.5 sm:pt-3 pb-0.5 px-2 flex flex-col items-center justify-center text-center gap-0.5 shrink-0 relative z-10 -rotate-[0.4deg]">
                    <span className="font-archivo text-[13px] sm:text-[14px] font-bold tracking-[0.04em] uppercase text-[#1c1915]/90">
                      {aboutData.portraitName || 'Liam Leslie'}
                    </span>
                    <span
                      style={{ fontFamily: "'Caveat', cursive" }}
                      className="text-[19px] sm:text-[21px] leading-none text-[#2b251e]/85 font-semibold tracking-wide"
                    >
                      {aboutData.portraitRole === 'Director & Cinematographer'
                        ? 'Creative Director'
                        : (aboutData.portraitRole || 'Creative Director')}
                    </span>
                  </div>
                </div>

                {/* Floating Stacked Photo Cards Deck (Weathered Field Polaroids) */}
                <div className="absolute inset-0 pointer-events-none overflow-visible">
                  {cards.map((card, idx) => (
                    <div
                      key={card.n || idx}
                      style={{
                        ...card.style,
                        background: 'linear-gradient(155deg, #F1EBDD 0%, #E7DEC9 55%, #DBD0B6 100%)',
                        boxShadow:
                          '0 26px 55px rgba(0,0,0,0.88), 0 6px 16px rgba(0,0,0,0.45), inset 0 0 22px rgba(96,74,40,0.24), inset 0 1px 0 rgba(255,255,255,0.65)',
                      }}
                      className="absolute inset-0 rounded-[6px] sm:rounded-[8px] will-change-transform border border-[#C9BC9E] p-3 sm:p-3.5 pb-4 sm:pb-5 flex flex-col transition-all duration-[500ms] ease-[cubic-bezier(0.22,0.8,0.26,1)] overflow-hidden"
                    >
                      {/* Tactile aged paper fiber speckle & subtle corner foxing */}
                      <div
                        className="absolute inset-0 pointer-events-none opacity-[0.16] mix-blend-multiply"
                        style={{
                          backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)' opacity='0.55'/%3E%3C/svg%3E\")",
                        }}
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'radial-gradient(circle at 12% 8%, rgba(112,86,48,0.12) 0%, transparent 32%), radial-gradient(circle at 92% 94%, rgba(92,68,36,0.18) 0%, transparent 36%), linear-gradient(125deg, rgba(255,255,255,0.22) 0%, transparent 35%, rgba(0,0,0,0.06) 100%)',
                        }}
                      />

                      {/* Polaroid Upper Recessed Photo Aperture */}
                      <div className="relative w-full flex-1 min-h-0 rounded-[2px] overflow-hidden border border-[#2d261d]/35 bg-[#12100e] shadow-[inset_0_2px_7px_rgba(0,0,0,0.75)]">
                        {card.image ? (
                          <>
                            <img
                              src={card.image}
                              alt={card.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover contrast-[1.06] brightness-[0.95] sepia-[0.1] select-none"
                            />
                            {/* Analog vignette & glossy laminate sheen */}
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  'radial-gradient(circle at center, transparent 52%, rgba(18,14,10,0.48) 100%)',
                              }}
                            />
                            <div
                              className="absolute inset-0 pointer-events-none opacity-65"
                              style={{
                                background:
                                  'linear-gradient(122deg, rgba(255,252,240,0.16) 0%, rgba(255,255,255,0.04) 24%, transparent 44%)',
                              }}
                            />
                          </>
                        ) : (
                          <div
                            className="w-full h-full pointer-events-none flex items-center justify-center bg-black/40"
                            style={{
                              background:
                                'repeating-linear-gradient(135deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 7px, rgba(255,255,255,0.01) 7px, rgba(255,255,255,0.01) 14px)',
                            }}
                          />
                        )}
                      </div>

                      {/* Polaroid Classic Bottom Chin: Handwritten field location */}
                      <div className="pt-2.5 sm:pt-3 pb-0.5 px-2 flex items-center justify-center text-center shrink-0 relative z-10 -rotate-[0.6deg]">
                        <span
                          style={{ fontFamily: "'Caveat', cursive" }}
                          className="text-[22px] sm:text-[25px] leading-tight text-[#1c1915]/90 font-bold tracking-wide"
                        >
                          {card.label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 1:14am Punchline moved cleanly under the polaroid */}
              {(aboutData.showPunchline ?? true) && (
                <figcaption
                  style={{ fontFamily: "'Caveat', cursive" }}
                  className="m-0 pt-1 px-2 text-center text-[19px] sm:text-[20px] leading-[1.25] tracking-normal text-white/55 max-w-[30ch] mx-auto"
                >
                  {aboutData.punchline || "Completely unbiased bio, by the way. Liam definitely did not write this himself at 1:14am."}
                </figcaption>
              )}
            </figure>

            {/* Content Column - Ranked typographic scale & ~60-65ch line length */}
            <div
              className={`flex flex-col gap-5 sm:gap-6 w-full max-w-[495px] ${
                aboutData.portraitSide === 'Right' ? 'order-2 lg:order-1' : 'order-2 lg:order-2'
              }`}
            >
              {/* Primary Lead Statement - Single largest, brightest copy */}
              <p className="m-0 text-[clamp(19px,1.5vw,22.5px)] leading-[1.42] tracking-normal font-medium text-white font-archivo text-pretty">
                {aboutData.leadParagraph || aboutData.description}
              </p>

              {/* Field Notes Section - Smaller step & 70% white, brighter gold index */}
              <div className="flex flex-col">
                <div className="flex items-center gap-3 pb-2.5">
                  <span className="font-archivo text-[10.5px] font-semibold tracking-[0.2em] uppercase text-[#DEC07E] shrink-0">
                    Field notes
                  </span>
                  <span className="flex-1 h-[1px] bg-white/12 block" />
                </div>
                <div className="divide-y divide-white/10 border-b border-white/10">
                  {notes.map((note, idx) => (
                    <div
                      key={note.n || idx}
                      onMouseEnter={() => setActiveNote(idx)}
                      onMouseLeave={() => setActiveNote(null)}
                      className="grid grid-cols-[28px_1fr] gap-3 items-baseline py-2.5 px-1 cursor-pointer transition-all duration-200 hover:pl-2 hover:bg-white/[0.03] group"
                    >
                      <span className="font-archivo tabular-nums text-[12px] font-semibold tracking-[0.06em] text-[#E6C784] group-hover:text-[#F4D99B] transition-colors">
                        {note.n}
                      </span>
                      <span className="text-[13.5px] sm:text-[14px] leading-[1.52] tracking-normal text-white/70 font-archivo group-hover:text-white/95 transition-colors text-pretty">
                        {note.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Brand Statement - Smaller and quieter third tier */}
              <p className="m-0 text-[12.5px] sm:text-[13px] leading-[1.6] tracking-normal text-white/55 font-archivo text-pretty">
                {aboutData.brandParagraph ? (
                  aboutData.brandParagraph
                ) : (
                  <>
                    Through <strong className="text-white/80 font-semibold">Mavestone</strong>, Liam makes cinematic stories for founders and brands who want video that actually makes people feel something.
                  </>
                )}
              </p>

              {/* Clean Action Row - Just the two actions */}
              <div className="pt-4 border-t border-white/10 flex flex-row flex-wrap items-center gap-5 sm:gap-6">
                <MagneticButton
                  variant="goldOutline"
                  onClick={() => {
                    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="!px-6 !py-2.5 !text-[11px] !font-bold uppercase tracking-[0.16em] justify-center whitespace-nowrap"
                >
                  Connect
                </MagneticButton>
                <button
                  onClick={() => {
                    document.getElementById('films')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="flex items-center gap-2 text-white/75 hover:text-white font-bold tracking-[0.16em] uppercase text-[11px] group cursor-pointer transition-colors whitespace-nowrap"
                >
                  View All Work <ArrowRight className="w-3.5 h-3.5 text-[#DEC07E] group-hover:translate-x-1.5 transition-transform duration-300" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Slim Header Section - Pure clean title fading smoothly into the floating cards below */}
      <section id="testimonials" className="pt-6 pb-4 sm:pt-8 sm:pb-5 md:pt-10 md:pb-6 bg-[#050505] relative z-10">
        <div className="container px-6 md:px-12 lg:px-24 mx-auto">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-none">
                The People Have Spoken<span className="text-[#C9A96E]">.</span>
            </h2>
        </div>
      </section>

      {/* 3D Floating Social Cards Stage - Seamless atmospheric stage with soft fading boundaries */}
      <section className="relative w-full h-[620px] sm:h-[700px] md:h-[780px] lg:h-[840px] bg-[#050505] overflow-hidden flex items-center justify-center select-none">
        {/* Atmosphere Background */}
        {testimonialsBackground && (
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
                <img 
                    src={getOptimizedBg(testimonialsBackground)} 
                    alt="Atmosphere" 
                    className="w-full h-full object-cover object-center opacity-40 filter contrast-110" 
                />
            </div>
        )}

        {/* Top atmospheric fade - subtle soft edge transition */}
        <div className="absolute top-0 inset-x-0 h-16 sm:h-20 bg-gradient-to-b from-[#050505] to-transparent pointer-events-none z-20" />

        {/* Bottom atmospheric fade */}
        <div className="absolute bottom-0 inset-x-0 h-16 sm:h-20 bg-gradient-to-t from-[#050505] to-transparent pointer-events-none z-20" />

        {/* 3D Stage - Full height and fluid perspective with direct 3D preserve hierarchy */}
        <div className="relative flex w-full h-full items-center justify-center [perspective:1000px] z-10">
            <div
                className="flex flex-row items-center justify-center gap-3.5 sm:gap-5 md:gap-6 scale-[0.76] sm:scale-[0.84] md:scale-[0.92] lg:scale-100 shrink-0 select-none [transform-style:preserve-3d] -ml-4 sm:-ml-8 md:-ml-12 lg:-ml-16"
                style={{
                    transform:
                        'rotateX(12deg) rotateY(-5deg) rotateZ(10deg)',
                }}
            >
                {/* Column 1 - Downwards */}
                <Marquee 
                    vertical 
                    pauseOnHover={false} 
                    repeat={trackCount <= 6 ? 4 : 3}
                    style={{ '--duration': dur1 } as React.CSSProperties}
                    className="shrink-0"
                    animationDelay="-12s"
                >
                    {col1.map((testimonial, i) => (
                        <SocialCommentCard key={`c1-${testimonial.id}-${i}`} testimonial={testimonial} />
                    ))}
                </Marquee>

                {/* Column 2 - Upwards (Reverse) */}
                <Marquee 
                    vertical 
                    reverse 
                    pauseOnHover={false} 
                    repeat={trackCount <= 6 ? 4 : 3}
                    style={{ '--duration': dur2 } as React.CSSProperties}
                    className="shrink-0"
                    animationDelay="-26s"
                >
                    {col2.map((testimonial, i) => (
                        <SocialCommentCard key={`c2-${testimonial.id}-${i}`} testimonial={testimonial} />
                    ))}
                </Marquee>

                {/* Column 3 - Downwards */}
                <Marquee 
                    vertical 
                    pauseOnHover={false} 
                    repeat={trackCount <= 6 ? 4 : 3}
                    style={{ '--duration': dur3 } as React.CSSProperties}
                    className="shrink-0"
                    animationDelay="-18s"
                >
                    {col3.map((testimonial, i) => (
                        <SocialCommentCard key={`c3-${testimonial.id}-${i}`} testimonial={testimonial} />
                    ))}
                </Marquee>

                {/* Column 4 - Upwards (Reverse) */}
                <Marquee 
                    vertical 
                    reverse 
                    pauseOnHover={false} 
                    repeat={trackCount <= 6 ? 4 : 3}
                    style={{ '--duration': dur4 } as React.CSSProperties}
                    className="shrink-0 hidden sm:flex"
                    animationDelay="-32s"
                >
                    {col4.map((testimonial, i) => (
                        <SocialCommentCard key={`c4-${testimonial.id}-${i}`} testimonial={testimonial} />
                    ))}
                </Marquee>

                {/* Column 5 - Downwards */}
                <Marquee 
                    vertical 
                    pauseOnHover={false} 
                    repeat={trackCount <= 6 ? 4 : 3}
                    style={{ '--duration': dur5 } as React.CSSProperties}
                    className="shrink-0 hidden lg:flex"
                    animationDelay="-8s"
                >
                    {col5.map((testimonial, i) => (
                        <SocialCommentCard key={`c5-${testimonial.id}-${i}`} testimonial={testimonial} />
                    ))}
                </Marquee>
            </div>
        </div>
      </section>
    </div>
  );
};
