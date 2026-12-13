import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Code2,
  Compass,
  Pause,
  PenTool,
  Play,
  Rocket,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { type ProcessStage } from '../data/homepage';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { BorderGlow } from './BorderGlow';

const PROCESS_ICONS = [Compass, PenTool, Code2, ShieldCheck, Rocket];

const STEP_ARTIFACTS = [
  'Scope & Goals',
  'Architecture Spec',
  'Production Build',
  'QA & Security',
  'Live & Monitored',
];

interface ProcessPipelineProps {
  stages: ProcessStage[];
}

export const ProcessPipeline: React.FC<ProcessPipelineProps> = ({ stages }) => {
  const reducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const [inView, setInView] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeStep, setActiveStep] = useState<number>(
    reducedMotion ? stages.length - 1 : 0
  );
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.2 }
    );
    observer.observe(el);

    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || !inView || !isPlaying || !tabVisible) return;

    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % stages.length);
    }, 2200);

    return () => window.clearInterval(timer);
  }, [reducedMotion, inView, isPlaying, tabVisible, stages.length]);

  const displayedStep = hoveredStep ?? activeStep;
  const activeStage = stages[displayedStep] ?? stages[0];

  const handleSelectStage = (idx: number) => {
    setActiveStep(idx);
    setHoveredStep(null);
  };

  const handleReplay = () => {
    setActiveStep(0);
    setHoveredStep(null);
    setIsPlaying(true);
  };

  return (
    <div
      ref={containerRef}
      className="liquid-glass relative overflow-hidden rounded-[2rem] p-5 sm:p-8"
    >
      {/* Subtle workflow dot-grid canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(rgba(37, 99, 235, 0.14) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Pipeline Status & Playback Controls */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-blue-100/80 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            {!reducedMotion && isPlaying && inView && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
            )}
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-gradient-amrix" />
          </span>
          <span className="font-display text-xs font-semibold uppercase tracking-wider text-slate-700">
            Workflow Pipeline · Step {activeStage?.step} of 0{stages.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
            aria-label={isPlaying ? 'Pause workflow flow' : 'Play workflow flow'}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-blue-600" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-blue-600" />
                Play
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
          >
            <RotateCcw className="h-3.5 w-3.5 text-violet-600" />
            Replay
          </button>
        </div>
      </div>

      {/* Desktop Workflow Graph (lg+) */}
      <div className="relative z-10 mt-8 hidden lg:block">
        <div className="relative grid grid-cols-5 gap-4">
          {stages.map((stage, idx) => {
            const Icon = PROCESS_ICONS[idx % PROCESS_ICONS.length];
            const isDone = idx < displayedStep || (reducedMotion && idx <= displayedStep);
            const isRunning = idx === displayedStep && !reducedMotion;
            const isHighlightedUpstream = idx <= displayedStep;
            const artifactLabel =
              STEP_ARTIFACTS[idx] ?? `Output ${stage.step}`;

            return (
              <div key={stage.step} className="relative flex flex-col items-stretch">
                {/* Animated data conduit connecting to next node */}
                {idx < stages.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[calc(50%+2.5rem)] right-[calc(-50%+2.5rem)] top-10 z-0 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-slate-200/80"
                  >
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600"
                      initial={false}
                      animate={{
                        width: idx < displayedStep ? '100%' : '0%',
                        opacity: idx < displayedStep ? 1 : 0.25,
                      }}
                      transition={{ duration: reducedMotion ? 0 : 0.45, ease: 'easeOut' }}
                    />
                    {!reducedMotion && idx === displayedStep && (
                      <motion.span
                        className="absolute top-1/2 h-2.5 w-8 -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-white shadow-[0_0_10px_rgba(6,182,212,0.85)]"
                        initial={{ left: '-20%' }}
                        animate={{ left: '110%' }}
                        transition={{
                          duration: 1.35,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                    )}
                  </div>
                )}

                {/* Stage Node Header */}
                <div className="relative z-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => handleSelectStage(idx)}
                    onMouseEnter={() => setHoveredStep(idx)}
                    onMouseLeave={() => setHoveredStep(null)}
                    onFocus={() => setHoveredStep(idx)}
                    onBlur={() => setHoveredStep(null)}
                    aria-pressed={idx === displayedStep}
                    className={`group relative flex h-20 w-20 items-center justify-center rounded-2xl border bg-white transition-all duration-300 ${
                      isRunning
                        ? 'scale-105 border-blue-500 shadow-lg shadow-blue-500/25 ring-4 ring-cyan-400/20'
                        : isHighlightedUpstream
                          ? 'border-blue-300 shadow-md shadow-blue-500/10'
                          : 'border-slate-200/90 opacity-85 hover:border-blue-200 hover:opacity-100'
                    }`}
                  >
                    <Icon
                      className={`h-7 w-7 transition-colors duration-300 ${
                        isRunning
                          ? 'text-violet-600'
                          : isHighlightedUpstream
                            ? 'text-blue-600'
                            : 'text-slate-500'
                      }`}
                    />
                    <span
                      className={`font-display absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs transition-all ${
                        isDone
                          ? 'bg-emerald-500'
                          : isRunning
                            ? 'bg-gradient-amrix scale-110'
                            : 'bg-slate-400'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : stage.step}
                    </span>
                  </button>
                </div>

                {/* Node Card */}
                <BorderGlow
                  borderRadius={16}
                  glowRadius={20}
                  className={`mt-5 flex-1 transition-all duration-300 ${
                    isRunning
                      ? 'border-blue-400/90 shadow-lg shadow-blue-500/12'
                      : isHighlightedUpstream
                        ? 'border-blue-200/80 shadow-sm'
                        : 'border-white/70'
                  }`}
                  contentClassName="flex flex-1 flex-col"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectStage(idx)}
                    onMouseEnter={() => setHoveredStep(idx)}
                    onMouseLeave={() => setHoveredStep(null)}
                    className="flex flex-1 flex-col p-4 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-semibold text-blue-600">
                        {stage.step}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isRunning
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : isDone
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {isRunning ? 'Running' : isDone ? 'Ready' : 'Queued'}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-[19px] font-bold text-slate-900">
                      {stage.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {stage.description}
                    </p>

                    <div className="mt-auto pt-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-200/70">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isHighlightedUpstream ? 'bg-cyan-500' : 'bg-slate-300'
                          }`}
                        />
                        {artifactLabel}
                      </span>
                    </div>
                  </button>
                </BorderGlow>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tablet / Mobile Vertical Pipeline (<lg) */}
      <div className="relative z-10 mt-6 space-y-4 lg:hidden">
        {stages.map((stage, idx) => {
          const Icon = PROCESS_ICONS[idx % PROCESS_ICONS.length];
          const isDone = idx < displayedStep || (reducedMotion && idx <= displayedStep);
          const isRunning = idx === displayedStep && !reducedMotion;
          const isHighlightedUpstream = idx <= displayedStep;

          return (
            <div key={stage.step} className="relative flex items-start gap-4">
              {/* Vertical connector to next node */}
              {idx < stages.length - 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-8 top-16 -bottom-4 w-0.5 -translate-x-1/2 bg-slate-200"
                >
                  <div
                    className="w-full bg-gradient-to-b from-blue-600 via-cyan-500 to-violet-600 transition-all duration-500"
                    style={{ height: idx < displayedStep ? '100%' : '0%' }}
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => handleSelectStage(idx)}
                className={`relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border bg-white transition-all ${
                  isRunning
                    ? 'border-blue-500 shadow-md shadow-blue-500/20 ring-4 ring-cyan-400/20'
                    : isHighlightedUpstream
                      ? 'border-blue-300 shadow-sm'
                      : 'border-slate-200'
                }`}
              >
                <Icon
                  className={`h-6 w-6 ${
                    isRunning
                      ? 'text-violet-600'
                      : isHighlightedUpstream
                        ? 'text-blue-600'
                        : 'text-slate-500'
                  }`}
                />
                <span
                  className={`font-display absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${
                    isDone
                      ? 'bg-emerald-500'
                      : isRunning
                        ? 'bg-gradient-amrix'
                        : 'bg-slate-400'
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : stage.step}
                </span>
              </button>

              <BorderGlow
                borderRadius={16}
                glowRadius={20}
                className={`flex-1 transition-all ${
                  isRunning
                    ? 'border-blue-400 shadow-md'
                    : 'border-white/80'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectStage(idx)}
                  className="w-full p-4 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-[19px] font-bold text-slate-900">
                      {stage.title}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        isRunning
                          ? 'bg-blue-50 text-blue-700'
                          : isDone
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isRunning ? 'Running' : isDone ? 'Ready' : 'Queued'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {stage.description}
                  </p>
                </button>
              </BorderGlow>
            </div>
          );
        })}
      </div>
    </div>
  );
};
