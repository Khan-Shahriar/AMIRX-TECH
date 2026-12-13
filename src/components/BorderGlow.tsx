import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export interface BorderGlowProps {
  children?: ReactNode;
  className?: string;
  contentClassName?: string;
  edgeSensitivity?: number;
  glowColor?: string;
  backgroundColor?: string;
  borderRadius?: number;
  glowRadius?: number;
  glowIntensity?: number;
  coneSpread?: number;
  animated?: boolean;
  colors?: string[];
  fillOpacity?: number;
}

function parseHSL(hslStr: string): { h: number; s: number; l: number } {
  const match = hslStr.match(/([\d.]+)\s*([\d.]+)%?\s*([\d.]+)%?/);
  if (!match) return { h: 217, s: 91, l: 60 };
  return {
    h: parseFloat(match[1]),
    s: parseFloat(match[2]),
    l: parseFloat(match[3]),
  };
}

function buildBoxShadow(glowColor: string, intensity: number): string {
  const { h, s, l } = parseHSL(glowColor);
  const base = `${h}deg ${s}% ${l}%`;
  const layers: [number, number, number, number, number, boolean][] = [
    [0, 0, 0, 1, 75, true],
    [0, 0, 2, 0, 48, true],
    [0, 0, 6, 0, 34, true],
    [0, 0, 14, 0, 22, true],
    [0, 0, 24, 2, 14, true],
    [0, 0, 2, 0, 48, false],
    [0, 0, 6, 0, 34, false],
    [0, 0, 16, 0, 22, false],
    [0, 0, 32, 2, 12, false],
  ];
  return layers
    .map(([x, y, blur, spread, alpha, inset]) => {
      const a = Math.min(alpha * intensity, 100);
      return `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px hsl(${base} / ${a}%)`;
    })
    .join(', ');
}

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}
function easeInCubic(x: number) {
  return x * x * x;
}

interface AnimateOpts {
  start?: number;
  end?: number;
  duration?: number;
  delay?: number;
  ease?: (t: number) => number;
  onUpdate: (v: number) => void;
  onEnd?: () => void;
}

function animateValue({
  start = 0,
  end = 100,
  duration = 1000,
  delay = 0,
  ease = easeOutCubic,
  onUpdate,
  onEnd,
}: AnimateOpts) {
  const t0 = performance.now() + delay;
  let frame = 0;
  function tick() {
    const elapsed = performance.now() - t0;
    const t = Math.min(elapsed / duration, 1);
    onUpdate(start + (end - start) * ease(t));
    if (t < 1) frame = requestAnimationFrame(tick);
    else if (onEnd) onEnd();
  }
  const timer = window.setTimeout(() => {
    frame = requestAnimationFrame(tick);
  }, delay);
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}

const GRADIENT_POSITIONS = [
  '80% 55%',
  '69% 34%',
  '8% 6%',
  '41% 38%',
  '86% 85%',
  '82% 18%',
  '51% 4%',
];
const COLOR_MAP = [0, 1, 2, 0, 1, 2, 1];

function buildMeshGradients(colors: string[]): string[] {
  const gradients: string[] = [];
  for (let i = 0; i < 7; i++) {
    const c = colors[Math.min(COLOR_MAP[i], colors.length - 1)];
    gradients.push(
      `radial-gradient(at ${GRADIENT_POSITIONS[i]}, ${c} 0px, transparent 52%)`
    );
  }
  gradients.push(`linear-gradient(${colors[0]} 0 100%)`);
  return gradients;
}

/**
 * Adapted from React Bits BorderGlow (@react-bits/BorderGlow-TS-TW)
 * for AMRIX Tech's light liquid-glass surfaces.
 */
export const BorderGlow: React.FC<BorderGlowProps> = ({
  children,
  className = '',
  contentClassName = 'flex flex-1 flex-col',
  edgeSensitivity = 16,
  glowColor = '217 91 60',
  backgroundColor,
  borderRadius = 28,
  glowRadius = 28,
  glowIntensity = 0.85,
  coneSpread = 32,
  animated = false,
  colors = ['#2563EB', '#06B6D4', '#7C3AED'],
  fillOpacity = 0.22,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [cursorAngle, setCursorAngle] = useState(45);
  const [edgeProximity, setEdgeProximity] = useState(0);
  const [sweepActive, setSweepActive] = useState(false);

  const getCenterOfElement = useCallback((el: HTMLElement) => {
    const { width, height } = el.getBoundingClientRect();
    return [width / 2, height / 2];
  }, []);

  const getEdgeProximity = useCallback(
    (el: HTMLElement, x: number, y: number) => {
      const [cx, cy] = getCenterOfElement(el);
      const dx = x - cx;
      const dy = y - cy;
      let kx = Infinity;
      let ky = Infinity;
      if (dx !== 0) kx = cx / Math.abs(dx);
      if (dy !== 0) ky = cy / Math.abs(dy);
      return Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
    },
    [getCenterOfElement]
  );

  const getCursorAngle = useCallback(
    (el: HTMLElement, x: number, y: number) => {
      const [cx, cy] = getCenterOfElement(el);
      const dx = x - cx;
      const dy = y - cy;
      if (dx === 0 && dy === 0) return 0;
      const radians = Math.atan2(dy, dx);
      let degrees = radians * (180 / Math.PI) + 90;
      if (degrees < 0) degrees += 360;
      return degrees;
    },
    [getCenterOfElement]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion) return;
      const card = cardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setEdgeProximity(getEdgeProximity(card, x, y));
      setCursorAngle(getCursorAngle(card, x, y));
    },
    [reducedMotion, getEdgeProximity, getCursorAngle]
  );

  useEffect(() => {
    if (!animated || reducedMotion) return;
    const angleStart = 110;
    const angleEnd = 465;

    const animations = [
      animateValue({
        duration: 500,
        onUpdate: (v) => {
          setSweepActive(true);
          setEdgeProximity(v / 100);
        },
      }),
      animateValue({
        ease: easeInCubic,
        duration: 1500,
        end: 50,
        onUpdate: (v) => {
          setCursorAngle((angleEnd - angleStart) * (v / 100) + angleStart);
        },
      }),
      animateValue({
        ease: easeOutCubic,
        delay: 1500,
        duration: 2250,
        start: 50,
        end: 100,
        onUpdate: (v) => {
          setCursorAngle((angleEnd - angleStart) * (v / 100) + angleStart);
        },
      }),
      animateValue({
        ease: easeInCubic,
        delay: 2500,
        duration: 1500,
        start: 100,
        end: 0,
        onUpdate: (v) => setEdgeProximity(v / 100),
        onEnd: () => setSweepActive(false),
      }),
    ];

    return () => {
      animations.forEach((cancel) => cancel());
    };
  }, [animated, reducedMotion]);

  const colorSensitivity = Math.min(85, edgeSensitivity + 12);
  const isVisible = !reducedMotion && (isHovered || sweepActive);
  const borderOpacity = isVisible
    ? Math.max(
        0.25,
        (edgeProximity * 100 - colorSensitivity) / (100 - colorSensitivity)
      )
    : 0;
  const glowOpacity = isVisible
    ? Math.max(
        0.18,
        (edgeProximity * 100 - edgeSensitivity) / (100 - edgeSensitivity)
      )
    : 0;

  const meshGradients = buildMeshGradients(colors);
  const angleDeg = `${cursorAngle.toFixed(2)}deg`;
  const conicMask = `conic-gradient(from ${angleDeg} at center, black ${coneSpread}%, transparent ${coneSpread + 15}%, transparent ${100 - coneSpread - 15}%, black ${100 - coneSpread}%)`;

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      className={`liquid-glass relative flex flex-col isolate ${className}`}
      style={{
        borderRadius: `${borderRadius}px`,
        ...(backgroundColor ? { background: backgroundColor } : {}),
      }}
    >
      {/* Animated mesh-gradient border perimeter only (preserves transparent interior) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] z-[1]"
        style={{
          opacity: borderOpacity,
          maskImage: conicMask,
          WebkitMaskImage: conicMask,
          transition: isVisible
            ? 'opacity 0.22s ease-out'
            : 'opacity 0.65s ease-in-out',
        }}
      >
        <div
          className="h-full w-full rounded-[inherit] p-[1.5px]"
          style={{
            background: meshGradients.join(', '),
            mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMask:
              'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            maskComposite: 'exclude',
            WebkitMaskComposite: 'xor',
          }}
        />
      </div>

      {/* Soft mesh-gradient tint near cursor edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] z-0"
        style={{
          background: meshGradients.join(', '),
          maskImage: [
            'linear-gradient(to bottom, black, black)',
            'radial-gradient(ellipse at 50% 50%, black 42%, transparent 70%)',
            `conic-gradient(from ${angleDeg} at center, transparent 5%, black 18%, black 82%, transparent 95%)`,
          ].join(', '),
          WebkitMaskImage: [
            'linear-gradient(to bottom, black, black)',
            'radial-gradient(ellipse at 50% 50%, black 42%, transparent 70%)',
            `conic-gradient(from ${angleDeg} at center, transparent 5%, black 18%, black 82%, transparent 95%)`,
          ].join(', '),
          maskComposite: 'subtract, intersect',
          WebkitMaskComposite: 'source-out, source-in',
          opacity: borderOpacity * fillOpacity,
          transition: isVisible
            ? 'opacity 0.22s ease-out'
            : 'opacity 0.65s ease-in-out',
        }}
      />

      {/* Ambient outer + inset edge glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute z-0 rounded-[inherit]"
        style={{
          inset: `${-glowRadius}px`,
          maskImage: `conic-gradient(from ${angleDeg} at center, black 4%, transparent 14%, transparent 86%, black 96%)`,
          WebkitMaskImage: `conic-gradient(from ${angleDeg} at center, black 4%, transparent 14%, transparent 86%, black 96%)`,
          opacity: glowOpacity,
          transition: isVisible
            ? 'opacity 0.22s ease-out'
            : 'opacity 0.65s ease-in-out',
        }}
      >
        <span
          className="absolute rounded-[inherit]"
          style={{
            inset: `${glowRadius}px`,
            boxShadow: buildBoxShadow(glowColor, glowIntensity),
          }}
        />
      </span>

      <div className={`relative z-[2] ${contentClassName}`}>{children}</div>
    </div>
  );
};

export default BorderGlow;
