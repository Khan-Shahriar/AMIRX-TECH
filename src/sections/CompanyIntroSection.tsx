import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Cpu, Globe, Home, Laptop, Sparkles, Workflow } from 'lucide-react';
import { DIVISIONS } from '../data/homepage';

const STAGE_ICONS = [Globe, Laptop, Workflow, Home, Cpu];
const SCENE_LABELS = ['01', '02', '03', '04'];

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

/**
 * Computes opacity and vertical translation for each of the 4 scenes
 * across scroll progress p in [0, 1].
 */
function getSceneStyle(p: number, index: number): React.CSSProperties {
  const count = 4;
  const slice = 1 / count; // 0.25
  const center = (index + 0.5) * slice;
  const half = slice * 0.5;
  const dist = p - center;
  const absDist = Math.abs(dist);

  // First scene stays visible at p=0; last scene stays visible at p=1
  let opacity = 0;
  if (index === 0 && p <= center) {
    opacity = 1;
  } else if (index === count - 1 && p >= center) {
    opacity = 1;
  } else {
    opacity = clamp(1 - Math.max(0, absDist - half * 0.35) / (half * 0.65), 0, 1);
  }

  const translateY =
    index === 0 && p <= center
      ? 0
      : index === count - 1 && p >= center
      ? 0
      : clamp(dist / half, -1, 1) * -28;

  return {
    opacity,
    transform: `translate3d(0, ${translateY.toFixed(1)}px, 0)`,
    pointerEvents: opacity > 0.5 ? 'auto' : 'none',
    transition: 'opacity 0.22s ease-out, transform 0.25s ease-out',
  };
}

export const CompanyIntroSection = forwardRef<HTMLElement>((_, forwardedRef) => {
  const localRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const setRefs = (node: HTMLElement | null) => {
    localRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = localRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const p = clamp(-rect.top / scrollable, 0, 1);
      setProgress(p);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  const activeSceneIndex = Math.min(3, Math.floor(progress * 4));

  const renderScenes = (isReduced: boolean) => (
    <>
      {/* Stage 1 — Our Vision */}
      <div
        style={isReduced ? undefined : getSceneStyle(progress, 0)}
        className={
          isReduced
            ? 'py-8'
            : 'absolute inset-0 flex items-center justify-center px-4 sm:px-6 lg:px-8'
        }
      >
        <div className="liquid-glass w-full max-w-5xl rounded-[2rem] p-8 sm:p-12 lg:p-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <span className="text-xs font-bold tracking-[0.18em] text-blue-600 uppercase">
                Stage 01 — Our Vision
              </span>
              <div className="mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" />
            </div>
            <div className="lg:col-span-8">
              <h2 className="font-display text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
                Technology Should Make Life Better,{' '}
                <span className="text-gradient-amrix">Not More Complicated.</span>
              </h2>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                Great technology feels natural from the first moment. At AMRIX
                Tech, our vision is to make advanced software, automation, and
                intelligence accessible, useful, and genuinely meaningful in
                everyday life—removing friction instead of adding noise.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stage 2 — What We Create */}
      <div
        style={isReduced ? undefined : getSceneStyle(progress, 1)}
        className={
          isReduced
            ? 'py-8'
            : 'absolute inset-0 flex items-center justify-center px-4 sm:px-6 lg:px-8'
        }
      >
        <div className="w-full max-w-6xl">
          <div className="mb-8 max-w-2xl">
            <span className="text-xs font-bold tracking-[0.18em] text-cyan-600 uppercase">
              Stage 02 — What We Create
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
              Five Connected Solution Areas Under One Master Brand
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              From personal productivity tools to intelligent living spaces, our
              five divisions work together to deliver cohesive digital
              experiences for individuals worldwide.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {DIVISIONS.map((div, idx) => {
              const Icon = STAGE_ICONS[idx % STAGE_ICONS.length];
              return (
                <div
                  key={div.id}
                  className="liquid-glass-subtle rounded-2xl p-4 sm:p-5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm border border-blue-100 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3.5 font-display text-sm sm:text-base font-bold text-slate-900">
                    {div.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {div.tagline}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stage 3 — Our Approach */}
      <div
        style={isReduced ? undefined : getSceneStyle(progress, 2)}
        className={
          isReduced
            ? 'py-8'
            : 'absolute inset-0 flex items-center justify-center px-4 sm:px-6 lg:px-8'
        }
      >
        <div className="liquid-glass w-full max-w-5xl rounded-[2rem] p-8 sm:p-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <span className="text-xs font-bold tracking-[0.18em] text-violet-600 uppercase">
                Stage 03 — Our Approach
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
                From Ideas to Practical, Everyday Software
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-base leading-relaxed text-slate-600">
              <p>
                We combine clear architectural thinking with refined interface
                craft—transforming complex technical capabilities into
                commercial software products and customized technology solutions
                people genuinely enjoy using.
              </p>
              <p>
                Every system is engineered for reliability, responsiveness, and
                long-term adaptability so your technology grows alongside your
                needs.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stage 4 — Our Purpose */}
      <div
        style={isReduced ? undefined : getSceneStyle(progress, 3)}
        className={
          isReduced
            ? 'py-8'
            : 'absolute inset-0 flex items-center justify-center px-4 sm:px-6 lg:px-8'
        }
      >
        <div className="liquid-glass relative w-full max-w-4xl overflow-hidden rounded-[2.25rem] p-10 text-center sm:p-16">
          <div className="relative z-10 mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] text-blue-700 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Stage 04 — Our Purpose
            </span>
            <h2 className="mt-4 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              <span className="text-gradient-amrix">
                Technology That Fits Your Life.
              </span>
            </h2>
            <p className="mt-4 text-base text-slate-600 sm:text-lg">
              Designed for clarity. Built for trust. Connected around you.
            </p>
          </div>
        </div>
      </div>
    </>
  );

  if (reducedMotion) {
    return (
      <section
        id="about"
        ref={setRefs}
        className="relative py-20 sm:py-28"
        style={{
          background:
            'linear-gradient(180deg, var(--bg) 0%, #edf4ff 50%, var(--bg) 100%)',
        }}
      >
        <div className="relative z-[2] mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/70 px-4 py-1.5 text-xs font-semibold tracking-wider text-blue-700 uppercase">
              Company Introduction
            </span>
          </div>
          <div className="space-y-8">{renderScenes(true)}</div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="about"
      ref={setRefs}
      className="relative h-[400vh]"
      style={{
        background:
          'linear-gradient(180deg, var(--bg) 0%, #edf4ff 50%, var(--bg) 100%)',
      }}
    >
      {/* Sticky full-screen stage with z-index: 2 above the global fixed artwork */}
      <div className="sticky top-0 z-[2] h-screen w-full overflow-hidden">
        {/* Top section badge */}
        <div className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/80 px-4 py-1.5 text-xs font-semibold tracking-wider text-blue-700 uppercase backdrop-blur-md">
            Company Introduction
          </span>
        </div>

        {/* Stacked Scenes */}
        <div className="relative h-full w-full">{renderScenes(false)}</div>

        {/* Side Progress Markers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-4 sm:right-8 top-1/2 z-20 -translate-y-1/2 flex flex-col items-center gap-3"
        >
          {SCENE_LABELS.map((label, idx) => {
            const isActive = idx === activeSceneIndex;
            return (
              <div key={label} className="flex items-center gap-2">
                <span
                  className={`hidden sm:inline text-[10px] font-bold tracking-wider transition-colors duration-200 ${
                    isActive ? 'text-blue-700' : 'text-slate-400'
                  }`}
                >
                  {label}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? 'h-7 w-1.5 bg-gradient-to-b from-blue-600 to-violet-600 shadow-sm shadow-blue-500/40'
                      : 'h-2 w-1.5 bg-slate-300/80'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

CompanyIntroSection.displayName = 'CompanyIntroSection';
