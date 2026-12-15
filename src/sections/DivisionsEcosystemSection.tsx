import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Cpu,
  Globe,
  Home,
  Laptop,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { type DivisionId } from '../data/homepage';
import { BorderGlow } from '../components/BorderGlow';
import { CmsErrorNotice } from '../components/CmsCards';
import { useCmsResource } from '../hooks/useCmsResource';
import { cmsApi } from '../lib/api/cmsApi';
import {
  clearCmsCache,
  loadSharedCms,
  mapCmsDivisionsToPresentation,
  STATIC_CMS_DIVISIONS,
  type DivisionPresentation,
} from '../lib/cmsHelpers';

const STATIC_DIVISIONS_PRESENTATION =
  mapCmsDivisionsToPresentation(STATIC_CMS_DIVISIONS);

interface DivisionsEcosystemSectionProps {
  selectedDivisionId: DivisionId | null;
  onSelectDivision: (id: DivisionId) => void;
}

const NODE_POSITIONS: Record<
  DivisionId,
  {
    top: string;
    left: string;
    sizeClass: string;
    lineEnd: { x: number; y: number }; // in 360x294 viewBox
    maskCenter: { x: number; y: number; rx: number; ry: number };
  }
> = {
  'web-mobile': {
    top: '10%',
    left: '12%',
    sizeClass: 'w-44 sm:w-48',
    lineEnd: { x: 82, y: 58 },
    maskCenter: { x: 82, y: 50, rx: 38, ry: 22 },
  },
  'personal-software': {
    top: '14%',
    left: '66%',
    sizeClass: 'w-40 sm:w-44',
    lineEnd: { x: 274, y: 64 },
    maskCenter: { x: 274, y: 58, rx: 36, ry: 20 },
  },
  automation: {
    top: '58%',
    left: '8%',
    sizeClass: 'w-40 sm:w-44',
    lineEnd: { x: 68, y: 198 },
    maskCenter: { x: 68, y: 192, rx: 36, ry: 20 },
  },
  'smart-home': {
    top: '68%',
    left: '44%',
    sizeClass: 'w-42 sm:w-46',
    lineEnd: { x: 186, y: 228 },
    maskCenter: { x: 186, y: 222, rx: 38, ry: 20 },
  },
  'ai-intelligent': {
    top: '55%',
    left: '68%',
    sizeClass: 'w-40 sm:w-44',
    lineEnd: { x: 286, y: 185 },
    maskCenter: { x: 286, y: 179, rx: 40, ry: 22 },
  },
};

const DIVISION_ICONS: Record<DivisionId, React.ReactNode> = {
  'web-mobile': <Globe className="h-5 w-5 text-blue-600" />,
  'personal-software': <Laptop className="h-5 w-5 text-cyan-600" />,
  automation: <Workflow className="h-5 w-5 text-violet-600" />,
  'smart-home': <Home className="h-5 w-5 text-cyan-600" />,
  'ai-intelligent': <Cpu className="h-5 w-5 text-violet-600" />,
};

export const DivisionsEcosystemSection: React.FC<
  DivisionsEcosystemSectionProps
> = ({ selectedDivisionId, onSelectDivision }) => {
  const [hoveredId, setHoveredId] = useState<DivisionId | null>(null);
  const [focusedId, setFocusedId] = useState<DivisionId | null>(null);
  const [litOnScroll, setLitOnScroll] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const reducedMotion = usePrefersReducedMotion();
  const isLit = reducedMotion || litOnScroll;

  const loadDivisions = useCallback(
    async (signal: AbortSignal) =>
      mapCmsDivisionsToPresentation(
        await loadSharedCms('divisions', () => cmsApi.listDivisions({ signal }))
      ),
    []
  );
  const {
    data: divisions,
    error,
    reload,
  } = useCmsResource<DivisionPresentation[]>(
    loadDivisions,
    STATIC_DIVISIONS_PRESENTATION
  );

  const activeDivision =
    selectedDivisionId !== null
      ? divisions.find((d) => d.id === selectedDivisionId) ?? null
      : null;

  // Only one node & wire highlighted at a time (hover/focus takes precedence, else selected)
  const highlightedId = hoveredId ?? focusedId ?? selectedDivisionId;

  // 1. Trigger: once at 35% visibility, add "lit" and disconnect trigger observer
  useEffect(() => {
    if (reducedMotion) return;

    const el = canvasRef.current;
    if (!el) return;

    const triggerObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLitOnScroll(true);
          triggerObserver.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    triggerObserver.observe(el);

    return () => triggerObserver.disconnect();
  }, [reducedMotion]);

  // 7. Pause infinite animations when off-screen or tab hidden
  useEffect(() => {
    if (reducedMotion) return;

    const el = canvasRef.current;
    let offScreen = false;
    let tabHidden = document.hidden;

    const syncPaused = () => setIsPaused(offScreen || tabHidden);

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        offScreen = !entry.isIntersecting;
        syncPaused();
      },
      { threshold: 0.01 }
    );

    if (el) visibilityObserver.observe(el);

    const onVisChange = () => {
      tabHidden = document.hidden;
      syncPaused();
    };
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [reducedMotion]);

  // Center of hub in 360x294 viewBox (matches left: 48%, top: 44%)
  const cx = 173;
  const cy = 129;

  return (
    <section
      id="divisions"
      className="relative z-[2] overflow-hidden bg-gradient-to-b from-[#f8fbff] via-[#EFF6FF] to-[#F8FBFF] py-24 sm:py-32"
    >
      <style>{`
        @keyframes ecoCometTravel {
          0% { stroke-dashoffset: 0.1; }
          100% { stroke-dashoffset: -1.2; }
        }
        @keyframes ecoHubCoreGlow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        /* Wire draw-in masks */
        .eco-wire-mask-path {
          stroke-dashoffset: 1;
        }
        .eco-diagram.lit .eco-wire-mask-path {
          stroke-dashoffset: 0;
        }

        /* Energy pulses */
        .eco-pulse-group {
          opacity: 0;
        }
        .eco-diagram.lit .eco-pulse-group {
          opacity: 1;
        }
        .eco-pulse-comet {
          animation: ecoCometTravel 4.5s linear infinite;
        }

        /* Hub core idle glow */
        .eco-hub-core-glow {
          animation: ecoHubCoreGlow 4s ease-in-out infinite;
        }

        /* Pause infinite animations when off-screen or tab hidden */
        .eco-diagram.paused .eco-pulse-comet,
        .eco-diagram.paused .eco-hub-core-glow {
          animation-play-state: paused !important;
        }

        /* Interactive node scale + violet glow */
        .eco-node-btn {
          transform-box: fill-box;
          transform-origin: center;
        }

        @media (prefers-reduced-motion: reduce) {
          .eco-wire-mask-path {
            stroke-dashoffset: 0 !important;
            transition: none !important;
          }
          .eco-pulse-group {
            opacity: 0 !important;
          }
          .eco-pulse-comet,
          .eco-hub-core-glow {
            animation: none !important;
          }
          .eco-hub,
          .eco-node-btn {
            opacity: 1 !important;
            transition: transform 0.3s ease, filter 0.3s ease !important;
          }
        }
      `}</style>

      {/* Ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-400/12 blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="mt-4 font-display text-slate-900">
            Five divisions.{' '}
            <span className="text-gradient-amrix">One ecosystem.</span>
          </h2>
          <p className="section-intro mx-auto mt-4 text-base sm:text-lg">
            Hover, focus or tap a division to explore it.
          </p>
        </div>

        {error && (
          <div className="mt-10">
            <CmsErrorNotice
              message={error}
              onRetry={() => {
                clearCmsCache('divisions');
                reload();
              }}
            />
          </div>
        )}

        {divisions.length === 0 ? (
          <div className="mx-auto mt-14 max-w-2xl">
            <BorderGlow borderRadius={32} contentClassName="p-10 text-center">
              <p className="text-sm text-slate-600">
                No divisions are currently published.
              </p>
            </BorderGlow>
          </div>
        ) : (
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          {/* Asymmetric Floating Ecosystem Canvas (Desktop & Tablet) */}
          <div className="hidden md:block lg:col-span-7">
            <div
              ref={canvasRef}
              className={`eco-diagram liquid-glass-subtle relative h-[520px] w-full overflow-hidden rounded-[2.25rem] p-6 ${
                isLit ? 'lit' : ''
              } ${isPaused ? 'paused' : ''}`}
            >
              {/* Hub + Connected Nodes SVG Wires */}
              <svg
                viewBox="0 0 360 294"
                preserveAspectRatio="none"
                className={`pointer-events-none absolute inset-0 h-full w-full ${
                  isLit ? 'lit' : ''
                }`}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="ecoWallGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--glass-mint-light)" />
                    <stop offset="50%" stopColor="var(--glass-white)" />
                    <stop offset="100%" stopColor="var(--glass-sage)" />
                  </linearGradient>

                  <filter id="ecoPulseBlur" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="3" />
                  </filter>

                  {/* Per-wire draw-in mask (copy of wire path: white, width 45, round caps, pathLength 1) */}
                  {divisions.map((div, idx) => {
                    const pos = NODE_POSITIONS[div.id];
                    const mx = (cx + pos.lineEnd.x) / 2;
                    const my = (cy + pos.lineEnd.y) / 2 - 16;
                    const branchPath = `M ${cx} ${cy} Q ${mx} ${my} ${pos.lineEnd.x} ${pos.lineEnd.y}`;
                    return (
                      <mask key={`m-${div.id}`} id={`ecoWireMask-${div.id}`} maskUnits="userSpaceOnUse">
                        <path
                          d={branchPath}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="45"
                          strokeLinecap="round"
                          pathLength={1}
                          strokeDasharray="1 1"
                          className="eco-wire-mask-path"
                          style={{
                            transition: reducedMotion
                              ? 'none'
                              : `stroke-dashoffset 1.4s ease ${0.3 + idx * 0.25}s`,
                          }}
                        />
                      </mask>
                    );
                  })}

                  {/* Second mask: black circles over hub and node positions so wires pass behind nodes */}
                  <mask
                    id="ecoNodeOcclusionMask"
                    maskUnits="userSpaceOnUse"
                    style={{ maskType: 'luminance' }}
                  >
                    <rect x="0" y="0" width="360" height="294" fill="#ffffff" />
                    {/* Hub occlusion */}
                    <circle cx={cx} cy={cy} r="34" fill="#000000" />
                    {/* Node occlusions */}
                    {divisions.map((div) => {
                      const mc = NODE_POSITIONS[div.id].maskCenter;
                      return (
                        <circle
                          key={`occ-${div.id}`}
                          cx={mc.x}
                          cy={mc.y}
                          r={Math.max(mc.rx, mc.ry) * 0.68}
                          fill="#000000"
                        />
                      );
                    })}
                  </mask>
                </defs>

                <g mask="url(#ecoNodeOcclusionMask)">
                  {divisions.map((div, idx) => {
                    const pos = NODE_POSITIONS[div.id];
                    const isHighlighted = highlightedId === div.id;
                    const mx = (cx + pos.lineEnd.x) / 2;
                    const my = (cy + pos.lineEnd.y) / 2 - 16;
                    const branchPath = `M ${cx} ${cy} Q ${mx} ${my} ${pos.lineEnd.x} ${pos.lineEnd.y}`;

                    return (
                      <g key={div.id} mask={`url(#ecoWireMask-${div.id})`}>
                        {/* Glass-tube base wire */}
                        <path
                          d={branchPath}
                          transform="translate(0, 4)"
                          fill="none"
                          stroke="#0f172a"
                          strokeWidth="8"
                          strokeOpacity="0.04"
                          strokeLinecap="round"
                        />
                        <path
                          d={branchPath}
                          fill="none"
                          stroke="url(#ecoWallGrad)"
                          strokeWidth="4.5"
                          strokeOpacity="0.6"
                          strokeLinecap="round"
                        />
                        <path
                          d={branchPath}
                          fill="none"
                          stroke="var(--glass-white)"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                        {/* Edge line: switches to violet, thicker and fully opaque on hover/focus/select */}
                        <path
                          d={branchPath}
                          fill="none"
                          stroke={isHighlighted ? '#7a4dff' : 'var(--glass-edge)'}
                          strokeWidth={isHighlighted ? '2.4' : '1.2'}
                          strokeOpacity={isHighlighted ? '1' : '0.45'}
                          strokeLinecap="round"
                          style={{ transition: 'stroke 0.3s ease, stroke-width 0.3s ease, stroke-opacity 0.3s ease' }}
                        />

                        {/* Energy pulse: 2 extra paths (wide blurred cyan/violet + thin white) */}
                        <g
                          className="eco-pulse-group"
                          style={{
                            transition: reducedMotion
                              ? 'none'
                              : `opacity 0.6s ease ${1.45 + idx * 0.25}s`,
                          }}
                        >
                          <path
                            d={branchPath}
                            fill="none"
                            stroke={isHighlighted ? '#7a4dff' : '#06b6d4'}
                            strokeWidth="9"
                            strokeLinecap="round"
                            pathLength={1}
                            strokeDasharray="0.1 1.2"
                            filter="url(#ecoPulseBlur)"
                            className="eco-pulse-comet"
                            style={{
                              animationDelay: `${idx * -0.9}s`,
                              transition: 'stroke 0.3s ease',
                            }}
                          />
                          <path
                            d={branchPath}
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            pathLength={1}
                            strokeDasharray="0.1 1.2"
                            className="eco-pulse-comet"
                            style={{
                              animationDelay: `${idx * -0.9}s`,
                            }}
                          />
                        </g>
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* Central AMRIX Tech Hub (fades in over 0.9s starting immediately on lit) */}
              <div
                style={{
                  top: '44%',
                  left: '48%',
                  opacity: isLit ? 1 : 0,
                  transition: reducedMotion ? 'none' : 'opacity 0.9s ease 0s',
                }}
                className="eco-hub liquid-glass-orb absolute z-10 flex h-32 w-32 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-center shadow-xl"
              >
                {/* Core glow with 4s ease-in-out infinite opacity pulse (1 <-> 0.5) */}
                <div
                  aria-hidden="true"
                  className="eco-hub-core-glow pointer-events-none absolute inset-2 rounded-full bg-gradient-to-br from-cyan-300/40 via-blue-400/25 to-violet-400/35 blur-md"
                />
                <span className="relative z-10 font-display text-sm font-bold tracking-tight text-slate-900">
                  AMRIX
                </span>
                <span className="font-display relative z-10 text-xs font-semibold text-gradient-amrix">
                  Tech Core
                </span>
              </div>

              {/* Five Asymmetric Floating Division Nodes */}
              {divisions.map((div, idx) => {
                const pos = NODE_POSITIONS[div.id];
                const isSelected = selectedDivisionId === div.id;
                const isHighlighted = highlightedId === div.id;

                return (
                  <button
                    key={div.id}
                    type="button"
                    onMouseEnter={() => setHoveredId(div.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setFocusedId(div.id)}
                    onBlur={() => setFocusedId(null)}
                    onClick={() => onSelectDivision(div.id)}
                    aria-pressed={isSelected}
                    style={{
                      top: pos.top,
                      left: pos.left,
                      opacity: isLit ? 1 : 0,
                      transform: isHighlighted ? 'scale(1.1)' : 'scale(1)',
                      filter: isHighlighted
                        ? 'drop-shadow(0 0 14px rgba(122, 77, 255, 0.6))'
                        : 'none',
                      transition: reducedMotion
                        ? 'transform 0.3s ease, filter 0.3s ease'
                        : `opacity 0.9s ease ${1.1 + idx * 0.25}s, transform 0.3s ease, filter 0.3s ease`,
                    }}
                    className={`eco-node-btn liquid-glass absolute z-20 rounded-2xl p-3.5 text-left focus-visible:outline-2 focus-visible:outline-violet-600 focus-visible:outline-offset-2 ${
                      pos.sizeClass
                    } ${
                      isSelected
                        ? 'ring-2 ring-violet-500/80 bg-white/90'
                        : 'hover:border-violet-300/90'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs border border-blue-100/80">
                        {DIVISION_ICONS[div.id]}
                      </span>
                      <span className="min-w-0 break-words font-display text-xs font-bold leading-snug text-slate-900">
                        {div.shortName}
                      </span>
                    </div>

                    {/* Hover / Active short description */}
                    <AnimatePresence>
                      {isHighlighted && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2 overflow-hidden text-xs leading-relaxed text-slate-600"
                        >
                          <p>{div.tagline}</p>
                          <p className="mt-1 font-semibold text-blue-700">
                            Click to see services.
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Tap Selector */}
          <div className="flex flex-wrap gap-2 md:hidden" role="tablist" aria-label="AMRIX Tech Divisions">
            {divisions.map((div) => {
              const isSelected = selectedDivisionId === div.id;
              return (
                <button
                  key={div.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectDivision(div.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-gradient-amrix text-white shadow-md shadow-blue-600/20'
                      : 'liquid-glass-subtle text-slate-700'
                  }`}
                >
                  {div.shortName}
                </button>
              );
            })}
          </div>

          {/* Expanded Detailed Preview Panel */}
          <div className="lg:col-span-5">
            <AnimatePresence mode="wait">
              {activeDivision ? (
                <motion.div
                  key={activeDivision.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                >
                  <BorderGlow borderRadius={32} contentClassName="p-7 sm:p-9">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm border border-blue-100">
                      {DIVISION_ICONS[activeDivision.id]}
                    </div>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      Division Details
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-2xl font-bold text-slate-900">
                    {activeDivision.name}
                  </h3>
                  <p className="mt-2 text-sm font-medium text-blue-700">
                    {activeDivision.tagline}
                  </p>

                  <div className="mt-6">
                    <h4 className="eyebrow-badge text-slate-500">
                      Services
                    </h4>
                    <ul className="mt-3 space-y-2.5">
                      {activeDivision.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-start gap-2.5 text-sm text-slate-700"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-slate-200/70 pt-6">
                    <span className="text-xs font-medium text-slate-500">
                      Division overview
                    </span>
                    <span className="text-xs text-slate-500">
                      {divisions.findIndex((d) => d.id === activeDivision.id) + 1} /{' '}
                      {divisions.length}
                    </span>
                  </div>
                  </BorderGlow>
                </motion.div>
              ) : (
                <motion.div
                  key="division-default"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                >
                  <BorderGlow borderRadius={32} contentClassName="p-7 sm:p-9">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm border border-blue-100 text-blue-600">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-bold text-slate-900">
                      Choose a division
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                      Select a division to preview its focus and capabilities.
                    </p>
                  </BorderGlow>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        )}
      </div>
    </section>
  );
};
