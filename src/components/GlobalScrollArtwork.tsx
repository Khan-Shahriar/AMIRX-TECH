import React, { useEffect, useRef, useState } from 'react';

interface GlobalScrollArtworkProps {
  pinnedSectionRef: React.RefObject<HTMLElement | null>;
}

interface ArtworkKeyframe {
  p: number;
  x: number; // vw
  y: number; // vh
  scale: number;
  rotation: number; // deg
}

const DESKTOP_KEYFRAMES: ArtworkKeyframe[] = [
  { p: 0, x: 20, y: 0, scale: 1, rotation: 0 },
  { p: 0.33, x: -20, y: 4, scale: 0.9, rotation: 14 },
  { p: 0.66, x: 21, y: -4, scale: 0.96, rotation: 28 },
  { p: 1, x: 0, y: 2, scale: 1.06, rotation: 42 },
];

const MOBILE_KEYFRAMES: ArtworkKeyframe[] = [
  { p: 0, x: 0, y: 20, scale: 0.74, rotation: 0 },
  { p: 0.33, x: -4, y: 4, scale: 0.7, rotation: 12 },
  { p: 0.66, x: 4, y: -4, scale: 0.72, rotation: 24 },
  { p: 1, x: 0, y: 0, scale: 0.76, rotation: 36 },
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateKeyframes(keyframes: ArtworkKeyframe[], p: number) {
  if (p <= keyframes[0].p) return keyframes[0];
  const last = keyframes[keyframes.length - 1];
  if (p >= last.p) return last;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const start = keyframes[i];
    const end = keyframes[i + 1];
    if (p >= start.p && p <= end.p) {
      const span = end.p - start.p || 1;
      const t = (p - start.p) / span;
      return {
        p,
        x: lerp(start.x, end.x, t),
        y: lerp(start.y, end.y, t),
        scale: lerp(start.scale, end.scale, t),
        rotation: lerp(start.rotation, end.rotation, t),
      };
    }
  }
  return last;
}

export const GlobalScrollArtwork: React.FC<GlobalScrollArtworkProps> = ({
  pinnedSectionRef,
}) => {
  const artworkRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const el = artworkRef.current;
    if (!el) return;

    let rafId = 0;
    let mouseX = 0;
    let mouseY = 0;
    let loaded = false;

    const update = () => {
      rafId = 0;
      const isMobile = window.innerWidth < 900;
      const keyframes = isMobile ? MOBILE_KEYFRAMES : DESKTOP_KEYFRAMES;

      let p = 0;
      let exitOffset = 0;

      const pinnedEl = pinnedSectionRef.current;
      if (pinnedEl) {
        const rect = pinnedEl.getBoundingClientRect();
        const scrollable = Math.max(1, rect.height - window.innerHeight);
        p = clamp(-rect.top / scrollable, 0, 1);
        exitOffset = Math.max(0, window.innerHeight - rect.bottom);
      }

      const { x, y, scale, rotation } = interpolateKeyframes(keyframes, p);
      const scrollAngle = rotation + window.scrollY * 0.03;
      const exitFade = clamp(
        1 - exitOffset / (window.innerHeight * 0.7),
        0,
        1
      );
      const baseOpacity = isMobile ? 0.5 : 1;
      const finalOpacity = loaded ? baseOpacity * exitFade : 0;

      el.style.transform = `translate(-50%, -50%) translateY(${-exitOffset.toFixed(
        2
      )}px) translate(${x.toFixed(2)}vw, ${y.toFixed(
        2
      )}vh) translate(${mouseX.toFixed(2)}px, ${mouseY.toFixed(
        2
      )}px) rotate(${scrollAngle.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = finalOpacity.toFixed(3);
      el.style.filter = `hue-rotate(${(p * 28).toFixed(2)}deg)`;
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      mouseX = nx * 36; // ±18px
      mouseY = ny * 36; // ±18px
      scheduleUpdate();
    };

    // Initial position before fade-in
    update();
    const fadeTimer = window.requestAnimationFrame(() => {
      loaded = true;
      update();
    });

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    return () => {
      window.cancelAnimationFrame(fadeTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [pinnedSectionRef, reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <div
      ref={artworkRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: '50%',
        top: '50%',
        zIndex: 1,
        pointerEvents: 'none',
        width: 'min(72vmin, 580px)',
        aspectRatio: '1',
        opacity: 0,
        transform: 'translate(-50%, -50%)',
        transition:
          'transform 0.35s ease-out, opacity 0.35s ease-out, filter 0.35s ease-out',
        willChange: 'transform, opacity, filter',
      }}
      className="select-none"
    >
      {/* Ambient volumetric glow backdrop */}
      <div
        className="absolute inset-8 rounded-full blur-3xl animate-breathe-glow"
        style={{
          background:
            'radial-gradient(circle at 42% 40%, rgba(56, 189, 248, 0.28), rgba(37, 99, 235, 0.18) 45%, rgba(124, 58, 237, 0.2) 75%, transparent 100%)',
        }}
      />

      {/* Orbital glass ring */}
      <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-200/60">
        <div className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 shadow-lg shadow-cyan-400/40" />
        <div className="absolute -bottom-1.5 right-1/4 h-3 w-3 rounded-full bg-gradient-to-br from-violet-400 to-blue-500 shadow-md shadow-violet-400/40" />
      </div>

      {/* Secondary translucent glass prism */}
      <div className="liquid-glass absolute right-[8%] top-[12%] h-28 w-28 sm:h-36 sm:w-36 rounded-[2rem] rotate-12 opacity-85">
        <div className="absolute inset-2 rounded-[1.6rem] bg-gradient-to-br from-cyan-300/30 via-transparent to-violet-400/25" />
        <div className="absolute left-4 top-4 h-10 w-10 rounded-full bg-white/70 blur-md" />
      </div>

      {/* Central Sculptural Liquid-Glass SVG Composition */}
      <div className="relative z-10 flex h-full w-full items-center justify-center p-6">
        <svg
          viewBox="0 0 500 500"
          className="h-full w-full drop-shadow-[0_32px_55px_rgba(37,99,235,0.18)]"
          fill="none"
        >
          <defs>
            <linearGradient
              id="globalGlassBody"
              x1="80"
              y1="60"
              x2="420"
              y2="440"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="32%" stopColor="#DBEAFE" stopOpacity="0.72" />
              <stop offset="68%" stopColor="#A5F3FC" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.78" />
            </linearGradient>

            <linearGradient
              id="globalGlassRibbon"
              x1="60"
              y1="220"
              x2="440"
              y2="290"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.82" />
              <stop offset="48%" stopColor="#06B6D4" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.85" />
            </linearGradient>

            <linearGradient
              id="globalGlassHighlight"
              x1="120"
              y1="80"
              x2="290"
              y2="240"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
            </linearGradient>

            <radialGradient id="globalCoreGlow" cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.45" />
              <stop offset="80%" stopColor="#8B5CF6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="250" cy="250" r="165" fill="url(#globalCoreGlow)" />

          <path
            d="M250 72C342 72 418 138 424 228C430 318 358 416 254 424C150 432 76 352 80 256C84 160 158 72 250 72Z"
            fill="url(#globalGlassBody)"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="2.5"
          />

          <path
            d="M96 276C136 190 215 162 276 208C337 254 368 186 416 178C432 238 408 320 342 362C272 406 164 388 112 318C101 304 94 290 96 276Z"
            fill="url(#globalGlassRibbon)"
            fillOpacity="0.32"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.5"
          />

          <ellipse
            cx="250"
            cy="248"
            rx="108"
            ry="104"
            fill="rgba(255,255,255,0.34)"
            stroke="rgba(255,255,255,0.95)"
            strokeWidth="2"
          />

          <path
            d="M156 154C194 114 256 102 308 122C264 118 206 138 172 178C152 202 142 230 140 258C132 218 138 174 156 154Z"
            fill="url(#globalGlassHighlight)"
          />

          <circle
            cx="250"
            cy="248"
            r="46"
            fill="rgba(255,255,255,0.78)"
            stroke="rgba(255,255,255,0.98)"
            strokeWidth="2"
          />
          <circle
            cx="250"
            cy="248"
            r="20"
            fill="url(#globalGlassRibbon)"
            fillOpacity="0.85"
          />
          <circle cx="242" cy="240" r="6" fill="#FFFFFF" fillOpacity="0.9" />
        </svg>
      </div>

      {/* Foreground floating liquid-glass orb */}
      <div className="liquid-glass-orb absolute bottom-[12%] left-[8%] z-20 h-20 w-20 sm:h-24 sm:w-24 rounded-full">
        <div className="absolute left-3.5 top-3 h-5 w-8 rounded-full bg-white/85 blur-[2px] -rotate-25" />
      </div>
    </div>
  );
};
