import React from 'react';

interface BrandMarkProps {
  className?: string;
  showTagline?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  showTagline = false,
}) => {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 p-[1.5px] shadow-lg shadow-blue-500/20">
        <div className="flex h-full w-full items-center justify-center rounded-[10.5px] bg-white/95 backdrop-blur-md">
          <svg
            viewBox="0 0 32 32"
            className="h-5 w-5"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="amrixMarkGrad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="50%" stopColor="#06B6D4" />
                <stop offset="100%" stopColor="#7C3AED" />
              </linearGradient>
            </defs>
            <path
              d="M16 4L27 25H21.4L16 14.3L10.6 25H5L16 4Z"
              fill="url(#amrixMarkGrad)"
            />
            <circle cx="16" cy="23.5" r="2.6" fill="url(#amrixMarkGrad)" />
          </svg>
        </div>
      </div>
      <div className="flex flex-col leading-none">
        <span className="font-display text-[21px] font-bold tracking-[-0.03em] text-slate-900">
          AMRIX <span className="text-gradient-amrix font-bold">Tech</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-xs font-medium tracking-wide text-slate-500">
            Technology That Fits Your Life.
          </span>
        )}
      </div>
    </div>
  );
};
