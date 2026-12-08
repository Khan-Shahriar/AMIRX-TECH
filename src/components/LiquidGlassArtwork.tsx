import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface LiquidGlassArtworkProps {
  variant?: 'hero' | 'cta';
  className?: string;
}

export const LiquidGlassArtwork: React.FC<LiquidGlassArtworkProps> = ({
  variant = 'hero',
  className = '',
}) => {
  const [reducedMotion, setReducedMotion] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 28, stiffness: 120, mass: 0.8 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const layer1X = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);
  const layer1Y = useTransform(smoothY, [-0.5, 0.5], [-14, 14]);
  const layer2X = useTransform(smoothX, [-0.5, 0.5], [22, -22]);
  const layer2Y = useTransform(smoothY, [-0.5, 0.5], [16, -16]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [8, -8]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const isHero = variant === 'hero';

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative flex items-center justify-center select-none ${
        isHero ? 'h-[420px] sm:h-[500px] lg:h-[580px]' : 'h-[340px] sm:h-[400px]'
      } w-full ${className}`}
      aria-hidden="true"
    >
      {/* Ambient volumetric glow backdrop */}
      <div
        className={`absolute inset-8 rounded-full blur-3xl ${
          reducedMotion ? '' : 'animate-breathe-glow'
        }`}
        style={{
          background:
            'radial-gradient(circle at 42% 40%, rgba(56, 189, 248, 0.28), rgba(37, 99, 235, 0.18) 45%, rgba(124, 58, 237, 0.2) 75%, transparent 100%)',
        }}
      />

      {/* 3D Perspective Stage */}
      <motion.div
        style={
          reducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformPerspective: 1100,
              }
        }
        className="relative flex h-full w-full items-center justify-center"
      >
        {/* Back orbital glass ring */}
        <motion.div
          style={reducedMotion ? undefined : { x: layer2X, y: layer2Y }}
          animate={
            reducedMotion
              ? undefined
              : {
                  rotate: [0, 360],
                }
          }
          transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          className="absolute h-[76%] w-[76%] max-w-[440px] max-h-[440px] rounded-full border border-blue-200/60"
        >
          <div className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 shadow-lg shadow-cyan-400/40" />
          <div className="absolute -bottom-1.5 right-1/4 h-3 w-3 rounded-full bg-gradient-to-br from-violet-400 to-blue-500 shadow-md shadow-violet-400/40" />
        </motion.div>

        {/* Secondary translucent glass prism */}
        <motion.div
          style={reducedMotion ? undefined : { x: layer2X, y: layer2Y }}
          animate={
            reducedMotion
              ? undefined
              : {
                  y: [-10, 12, -10],
                  rotate: [-6, 4, -6],
                }
          }
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="liquid-glass absolute right-[10%] top-[14%] h-36 w-36 sm:h-44 sm:w-44 rounded-[2.2rem] rotate-12 opacity-85"
        >
          <div className="absolute inset-2 rounded-[1.8rem] bg-gradient-to-br from-cyan-300/30 via-transparent to-violet-400/25" />
          <div className="absolute left-4 top-4 h-12 w-12 rounded-full bg-white/70 blur-md" />
        </motion.div>

        {/* Central Sculptural Liquid-Glass SVG Composition */}
        <motion.div
          style={reducedMotion ? undefined : { x: layer1X, y: layer1Y }}
          animate={
            reducedMotion
              ? undefined
              : {
                  y: [-12, 10, -12],
                  scale: [1, 1.022, 1],
                }
          }
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 flex h-[86%] w-[86%] max-w-[470px] items-center justify-center"
        >
          <svg
            viewBox="0 0 500 500"
            className="h-full w-full drop-shadow-[0_32px_55px_rgba(37,99,235,0.18)]"
            fill="none"
          >
            <defs>
              <linearGradient id="glassBody1" x1="80" y1="60" x2="420" y2="440" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <stop offset="32%" stopColor="#DBEAFE" stopOpacity="0.72" />
                <stop offset="68%" stopColor="#A5F3FC" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.78" />
              </linearGradient>

              <linearGradient id="glassRibbon" x1="60" y1="220" x2="440" y2="290" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.82" />
                <stop offset="48%" stopColor="#06B6D4" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.85" />
              </linearGradient>

              <linearGradient id="glassHighlight" x1="120" y1="80" x2="290" y2="240" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
              </linearGradient>

              <radialGradient id="coreGlow" cx="50%" cy="45%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.45" />
                <stop offset="80%" stopColor="#8B5CF6" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Inner luminous core */}
            <circle cx="250" cy="250" r="165" fill="url(#coreGlow)" />

            {/* Sculptural organic fluid glass torus / Mobius form */}
            <path
              d="M250 72C342 72 418 138 424 228C430 318 358 416 254 424C150 432 76 352 80 256C84 160 158 72 250 72Z"
              fill="url(#glassBody1)"
              stroke="rgba(255,255,255,0.92)"
              strokeWidth="2.5"
            />

            {/* Fluid iridescent wave ribbon */}
            <path
              d="M96 276C136 190 215 162 276 208C337 254 368 186 416 178C432 238 408 320 342 362C272 406 164 388 112 318C101 304 94 290 96 276Z"
              fill="url(#glassRibbon)"
              fillOpacity="0.32"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="1.5"
            />

            {/* Refractive inner lens ring */}
            <ellipse
              cx="250"
              cy="248"
              rx="108"
              ry="104"
              fill="rgba(255,255,255,0.34)"
              stroke="rgba(255,255,255,0.95)"
              strokeWidth="2"
            />

            {/* Specular liquid-glass reflection arc */}
            <path
              d="M156 154C194 114 256 102 308 122C264 118 206 138 172 178C152 202 142 230 140 258C132 218 138 174 156 154Z"
              fill="url(#glassHighlight)"
            />

            {/* Precision tech orbital nodes */}
            <circle cx="250" cy="248" r="46" fill="rgba(255,255,255,0.78)" stroke="rgba(255,255,255,0.98)" strokeWidth="2" />
            <circle cx="250" cy="248" r="20" fill="url(#glassRibbon)" fillOpacity="0.85" />
            <circle cx="242" cy="240" r="6" fill="#FFFFFF" fillOpacity="0.9" />
          </svg>
        </motion.div>

        {/* Foreground floating liquid-glass orb (bottom-left) */}
        <motion.div
          style={reducedMotion ? undefined : { x: layer1X, y: layer2Y }}
          animate={
            reducedMotion
              ? undefined
              : {
                  y: [8, -12, 8],
                }
          }
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          className="liquid-glass-orb absolute bottom-[14%] left-[10%] z-20 h-24 w-24 sm:h-28 sm:w-28 rounded-full"
        >
          <div className="absolute left-4 top-3.5 h-6 w-10 rounded-full bg-white/85 blur-[2px] -rotate-25" />
        </motion.div>

        {/* Floating micro-pill glass element */}
        <motion.div
          style={reducedMotion ? undefined : { x: layer2X, y: layer1Y }}
          animate={
            reducedMotion
              ? undefined
              : {
                  y: [-6, 10, -6],
                }
          }
          transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="liquid-glass absolute bottom-[22%] right-[8%] z-20 flex items-center gap-2.5 rounded-2xl px-4 py-2.5"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 shadow-sm shadow-cyan-400/60" />
          <span className="text-xs font-semibold tracking-wide text-slate-700">
            5 Connected Divisions
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
};
