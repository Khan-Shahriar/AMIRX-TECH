import { forwardRef, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface StoryLine {
  text: string;
  accent?: boolean;
}

interface StoryScene {
  id: string;
  marker: string;
  label: string;
  accentClass: string;
  lines: StoryLine[];
  body?: string;
  closing?: boolean;
}

const STORY_SCENES: StoryScene[] = [
  {
    id: 'vision',
    marker: '01',
    label: 'Our vision',
    accentClass: 'text-blue-600',
    lines: [
      { text: 'Technology should' },
      { text: 'simplify life,' },
      { text: 'not complicate it.', accent: true },
    ],
    body: 'We design intuitive, reliable software built for real people and everyday use.',
  },
  {
    id: 'create',
    marker: '02',
    label: 'What we create',
    accentClass: 'text-cyan-600',
    lines: [
      { text: 'Five divisions.' },
      { text: 'One unified ecosystem.', accent: true },
    ],
    body: 'Web & Mobile, Personal Software, Automation, Smart Home, and AI—powerful individually, seamless together.',
  },
  {
    id: 'approach',
    marker: '03',
    label: 'Our approach',
    accentClass: 'text-violet-600',
    lines: [
      { text: 'From idea to' },
      { text: 'everyday software.', accent: true },
    ],
    body: 'Whether we’re launching our own commercial products or building a custom solution for you, everything starts with how you actually live and work.',
  },
  {
    id: 'purpose',
    marker: '04',
    label: 'Our purpose',
    accentClass: 'text-blue-700',
    lines: [
      { text: 'Technology that' },
      { text: 'fits your life.', accent: true },
    ],
    body: 'Global-grade engineering, crafted for individual users everywhere.',
    closing: true,
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeInCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * c;
}

interface PhaseOutput {
  opacity: number;
  y: number; // -1 (exited up) .. 0 (held) .. +1 (waiting below)
}

/**
 * Evaluates enter (0..0.25), hold (0.25..0.75), exit (0.75..1) with
 * optional stagger offsets and first/last scene boundary rules.
 */
function computePhase(
  localT: number,
  isFirst: boolean,
  isLast: boolean,
  enterOffset = 0,
  exitOffset = 0
): PhaseOutput {
  const enterStart = enterOffset;
  const enterEnd = 0.25 + enterOffset;
  const exitStart = 0.75 + exitOffset;
  const exitEnd = Math.min(1, 0.96 + exitOffset);

  if (!isFirst && localT < enterEnd) {
    if (localT <= enterStart) return { opacity: 0, y: 1 };
    const raw = (localT - enterStart) / Math.max(0.001, enterEnd - enterStart);
    const eased = easeOutCubic(raw);
    return { opacity: eased, y: 1 - eased };
  }

  if (!isLast && localT > exitStart) {
    if (localT >= exitEnd) return { opacity: 0, y: -1 };
    const raw = (localT - exitStart) / Math.max(0.001, exitEnd - exitStart);
    const eased = easeInCubic(raw);
    return { opacity: 1 - eased, y: -eased };
  }

  return { opacity: 1, y: 0 };
}

export const CompanyIntroSection = forwardRef<HTMLElement>((_, forwardedRef) => {
  const wrapperRef = useRef<HTMLElement | null>(null);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const lineRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const bodyRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sceneRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  const setRefs = (node: HTMLElement | null) => {
    wrapperRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    const count = STORY_SCENES.length;
    let lastActive = -1;

    const update = () => {
      rafId = 0;
      const wrapper = wrapperRef.current;
      if (!wrapper) return;

      const scrollable = Math.max(1, wrapper.offsetHeight - window.innerHeight);
      const p = clamp(-wrapper.getBoundingClientRect().top / scrollable, 0, 1);
      const scaled = p * count;
      const currentIdx = Math.min(count - 1, Math.floor(scaled));

      if (currentIdx !== lastActive) {
        lastActive = currentIdx;
        setActiveIndex(currentIdx);
      }

      const travel = window.innerWidth < 900 ? 40 : 60;

      for (let i = 0; i < count; i++) {
        const scene = STORY_SCENES[i];
        const isFirst = i === 0;
        const isLast = i === count - 1;
        const localT = scaled - i;

        // Label (enters first, exits slightly earlier)
        const labelPhase = computePhase(localT, isFirst, isLast, 0, -0.04);
        const labelEl = labelRefs.current[i];
        if (labelEl) {
          labelEl.style.opacity = labelPhase.opacity.toFixed(3);
          labelEl.style.transform = `translate3d(0, ${(
            labelPhase.y * travel
          ).toFixed(1)}px, 0)`;
        }

        // Headline lines (staggered ~80ms later, sliding ±110% inside overflow-hidden masks)
        scene.lines.forEach((_, lineIdx) => {
          const lineEl = lineRefs.current[`${i}-${lineIdx}`];
          if (!lineEl) return;
          const linePhase = computePhase(
            localT,
            isFirst,
            isLast,
            0.03 + lineIdx * 0.025,
            -0.01 + lineIdx * 0.015
          );
          lineEl.style.opacity = linePhase.opacity.toFixed(3);
          lineEl.style.transform = `translate3d(0, ${(
            linePhase.y * 110
          ).toFixed(1)}%, 0)`;
        });

        // Paragraph (staggered ~160ms later)
        const bodyEl = bodyRefs.current[i];
        if (bodyEl) {
          const bodyPhase = computePhase(localT, isFirst, isLast, 0.08, 0.02);
          bodyEl.style.opacity = bodyPhase.opacity.toFixed(3);
          bodyEl.style.transform = `translate3d(0, ${(
            bodyPhase.y * travel
          ).toFixed(1)}px, 0)`;
        }

        // Pointer-events toggle and liquid-glass card backdrop fade per active scene
        const cardPhase = computePhase(localT, isFirst, isLast, 0, 0);
        const cardEl = cardRefs.current[i];
        if (cardEl) {
          cardEl.style.opacity =
            cardPhase.opacity >= 0.98 ? '1' : cardPhase.opacity.toFixed(3);
        }

        const sceneEl = sceneRefs.current[i];
        if (sceneEl) {
          const isVisible =
            (isFirst && localT <= 0.96) ||
            (isLast && localT >= 0) ||
            (localT >= 0 && localT <= 1);
          sceneEl.style.pointerEvents = isVisible ? 'auto' : 'none';
        }
      }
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

  /* Reduced Motion: normal stacked text blocks with no tall wrapper or pinning */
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
        <div className="relative z-[2] mx-auto max-w-6xl space-y-16 px-4 sm:px-6 lg:px-8">
          {STORY_SCENES.map((scene) => (
            <div
              key={scene.id}
              className={
                scene.closing
                  ? 'liquid-glass mx-auto max-w-3xl rounded-[2rem] px-8 py-8 text-center sm:px-12 sm:py-10'
                  : 'liquid-glass max-w-[560px] rounded-[1.75rem] p-6 sm:p-8'
              }
            >
              <span className={`eyebrow-badge ${scene.accentClass}`}>
                {scene.label}
              </span>
              <h2
                className={`mt-4 font-display text-slate-900 ${
                  scene.closing
                    ? 'text-[clamp(38px,6vw,74px)] leading-[1.08]'
                    : ''
                }`}
              >
                {scene.lines.map((line, idx) => (
                  <span
                    key={idx}
                    className={`block ${line.accent ? 'text-gradient-amrix' : ''}`}
                  >
                    {line.text}
                  </span>
                ))}
              </h2>
              {scene.body && (
                <p className="section-intro mt-5 text-base leading-relaxed sm:text-lg">
                  {scene.body}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      id="about"
      ref={setRefs}
      className="relative p-0"
      style={{
        height: `${100 + STORY_SCENES.length * 35}vh`,
        background:
          'linear-gradient(180deg, var(--bg) 0%, #edf4ff 22%, #edf4ff 78%, var(--bg) 100%)',
      }}
    >
      {/* Sticky full-screen stage: background stays completely still, only text moves */}
      <div className="sticky top-0 z-[2] h-screen w-full">
        {/* Completely still background ambient layer inside the sticky stage */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
        >
          <div
            className="absolute right-[6%] top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full blur-[110px]"
            style={{
              background:
                'radial-gradient(circle, rgba(56, 189, 248, 0.14) 0%, rgba(124, 58, 237, 0.1) 55%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.22]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(37, 99, 235, 0.14) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
              maskImage:
                'radial-gradient(ellipse at 72% 50%, black 20%, transparent 72%)',
              WebkitMaskImage:
                'radial-gradient(ellipse at 72% 50%, black 20%, transparent 72%)',
            }}
          />
        </div>

        {/* Stacked text scenes (position: absolute), all real semantic headings & paragraphs in reading order */}
        <div className="relative mx-auto h-full w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          {STORY_SCENES.map((scene, i) => {
            const isClosing = Boolean(scene.closing);
            return (
              <div
                key={scene.id}
                ref={(el) => {
                  sceneRefs.current[i] = el;
                }}
                className={`absolute inset-0 flex items-center px-4 sm:px-6 lg:px-8 ${
                  isClosing
                    ? 'justify-center text-center'
                    : 'justify-center text-center min-[900px]:justify-start min-[900px]:text-left'
                }`}
              >
                <div
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  style={{
                    opacity: i === 0 ? 1 : 0,
                  }}
                  className={
                    isClosing
                      ? 'liquid-glass mx-auto max-w-4xl rounded-[2rem] px-7 py-7 sm:px-12 sm:py-10'
                      : 'liquid-glass w-full max-w-[560px] rounded-[1.75rem] p-6 sm:p-8 mr-6 min-[900px]:mr-0'
                  }
                >
                  {/* Eyebrow label */}
                  <span
                    ref={(el) => {
                      labelRefs.current[i] = el;
                    }}
                    style={{
                      opacity: i === 0 ? 1 : 0,
                      transform:
                        i === 0
                          ? 'translate3d(0, 0, 0)'
                          : 'translate3d(0, 60px, 0)',
                      willChange: 'transform, opacity',
                      transition:
                        'transform 0.35s ease-out, opacity 0.35s ease-out',
                    }}
                    className={`eyebrow-badge inline-block ${scene.accentClass}`}
                  >
                    {scene.label}
                  </span>

                  {/* Line-by-line masked headline */}
                  <h2
                    className={`mt-4 font-display text-slate-900 ${
                      isClosing
                        ? 'text-[clamp(36px,6.2vw,76px)] leading-[1.08]'
                        : 'text-[clamp(28px,4.4vw,52px)] leading-[1.12]'
                    }`}
                  >
                    {scene.lines.map((line, lineIdx) => (
                      <span
                        key={lineIdx}
                        className="block overflow-hidden py-[0.06em]"
                      >
                        <span
                          ref={(el) => {
                            lineRefs.current[`${i}-${lineIdx}`] = el;
                          }}
                          style={{
                            opacity: i === 0 ? 1 : 0,
                            transform:
                              i === 0
                                ? 'translate3d(0, 0%, 0)'
                                : 'translate3d(0, 110%, 0)',
                            willChange: 'transform, opacity',
                            transition:
                              'transform 0.35s ease-out, opacity 0.35s ease-out',
                          }}
                          className={`block ${
                            line.accent ? 'text-gradient-amrix' : ''
                          }`}
                        >
                          {line.text}
                        </span>
                      </span>
                    ))}
                  </h2>

                  {/* Supporting paragraph */}
                  {scene.body && (
                    <p
                      ref={(el) => {
                        bodyRefs.current[i] = el;
                      }}
                      style={{
                        opacity: i === 0 ? 1 : 0,
                        transform:
                          i === 0
                            ? 'translate3d(0, 0, 0)'
                            : 'translate3d(0, 60px, 0)',
                        willChange: 'transform, opacity',
                        transition:
                          'transform 0.35s ease-out, opacity 0.35s ease-out',
                      }}
                      className="section-intro mx-auto mt-5 text-base leading-relaxed text-slate-700 sm:text-lg min-[900px]:mx-0"
                    >
                      {scene.body}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right-edge progress markers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-4 sm:right-8 top-1/2 z-20 -translate-y-1/2 flex flex-col items-center gap-3"
        >
          {STORY_SCENES.map((scene, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div key={scene.id} className="flex items-center gap-2">
                <span
                  className={`font-display hidden sm:inline text-xs font-bold tracking-wider transition-colors duration-300 ${
                    isActive ? 'text-blue-700' : 'text-slate-400'
                  }`}
                >
                  {scene.marker}
                </span>
                <span
                  className={`block w-1.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'h-8 bg-gradient-to-b from-blue-600 to-violet-600 shadow-sm shadow-blue-500/40'
                      : 'h-2 bg-slate-300/80'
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
