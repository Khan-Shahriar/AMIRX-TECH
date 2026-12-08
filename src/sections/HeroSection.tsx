import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Layers, Sparkles } from 'lucide-react';

export const HeroSection: React.FC = () => {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return (
    <section
      id="hero"
      className="relative flex min-h-[100vh] lg:min-h-[112vh] items-center overflow-hidden pt-24 pb-16"
      style={{
        background:
          'linear-gradient(180deg, #ffffff 0%, #e8f1ff 65%, var(--bg) 100%)',
      }}
    >
      {/* Subtle animated ambient background lighting kept in upper area */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-8 h-[420px] w-[420px] rounded-full bg-blue-300/20 blur-[110px] animate-breathe-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-12 h-[440px] w-[440px] rounded-full bg-cyan-300/20 blur-[120px] animate-breathe-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/3 top-1/4 h-[300px] w-[300px] rounded-full bg-violet-300/15 blur-[100px]"
      />

      {/* Subtle architectural grid overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.26]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(37, 99, 235, 0.14) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage:
            'radial-gradient(ellipse at 50% 35%, black 30%, transparent 72%)',
          WebkitMaskImage:
            'radial-gradient(ellipse at 50% 35%, black 30%, transparent 72%)',
        }}
      />

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* Left Side: Hero text column with z-index: 2 */}
        <div className="relative z-[2] lg:col-span-6">
          {/* 1. Innovation badge */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/80 px-4 py-1.5 shadow-sm backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span className="text-[11px] font-bold tracking-[0.16em] text-slate-700 uppercase">
              TECHNOLOGY THAT FITS YOUR LIFE.
            </span>
          </motion.div>

          {/* 2. Staggered futuristic gradient headline */}
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.75rem]">
            <motion.span
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: 'easeOut' }}
              className="block"
            >
              Technology Designed
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: 'easeOut' }}
              className="block"
            >
              <span className="text-gradient-amrix">Around Your Life.</span>
            </motion.span>
          </h1>

          {/* 3. Description fades and moves upward */}
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.36, ease: 'easeOut' }}
            className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg"
          >
            We create intelligent software, innovative applications and connected
            experiences that make everyday life smarter, simpler and more
            productive.
          </motion.p>

          {/* 4. CTA buttons appear */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.48, ease: 'easeOut' }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <a
              href="#divisions"
              className="inline-flex items-center gap-2.5 rounded-full bg-gradient-amrix px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-blue-600/30 active:scale-[0.98]"
            >
              Explore Solutions
              <ArrowRight className="h-4 w-4" />
            </a>

            <a
              href="#products"
              className="liquid-glass inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-slate-800 transition-all hover:border-blue-300 hover:text-blue-700"
            >
              <Layers className="h-4 w-4 text-blue-600" />
              Our Products
            </a>
          </motion.div>

          {/* Subtle floating division tags */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.62 }}
            className="mt-10 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500"
          >
            <span className="rounded-full bg-white/70 px-3 py-1 border border-slate-200/70">
              Web &amp; Mobile
            </span>
            <span className="rounded-full bg-white/70 px-3 py-1 border border-slate-200/70">
              Personal Software
            </span>
            <span className="rounded-full bg-white/70 px-3 py-1 border border-slate-200/70">
              Automation
            </span>
            <span className="rounded-full bg-white/70 px-3 py-1 border border-slate-200/70">
              Smart Home
            </span>
            <span className="rounded-full bg-white/70 px-3 py-1 border border-slate-200/70">
              AI Solutions
            </span>
          </motion.div>
        </div>

        {/* Right Side: Empty spacer for the single global fixed artwork (and static fallback for reduced-motion) */}
        <div
          aria-hidden="true"
          className="flex min-h-[340px] sm:min-h-[380px] lg:min-h-[500px] items-center justify-center lg:col-span-6"
        >
          {reducedMotion && (
            <div className="relative flex h-72 w-72 sm:h-96 sm:w-96 items-center justify-center">
              <div className="liquid-glass-orb h-full w-full rounded-full opacity-90" />
              <div className="liquid-glass absolute h-44 w-44 rounded-[2rem] rotate-12" />
            </div>
          )}
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.a
        href="#about"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.8 }}
        aria-label="Scroll to Company Introduction"
        className="relative z-[2] lg:absolute lg:bottom-6 lg:left-1/2 lg:-translate-x-1/2 mt-6 lg:mt-0 inline-flex flex-col items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-blue-600 mx-auto"
      >
        <span className="tracking-widest uppercase text-[10px]">Scroll</span>
        <span className="flex h-8 w-5 items-start justify-center rounded-full border border-slate-300/90 bg-white/60 p-1">
          <motion.span
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="h-1.5 w-1.5 rounded-full bg-blue-600"
          />
        </span>
        <ArrowDown className="h-3 w-3 opacity-60" />
      </motion.a>
    </section>
  );
};
