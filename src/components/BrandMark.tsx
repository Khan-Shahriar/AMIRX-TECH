import React from 'react';

interface BrandMarkProps {
  className?: string;
  imgClassName?: string;
  variant?: 'logo' | 'icon';
  showTagline?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  imgClassName,
  variant = 'logo',
  showTagline = false,
}) => {
  const isIcon = variant === 'icon';
  const src = isIcon ? '/assets/brand/amrix-app-icon.png' : '/images/amrix-logo.svg';
  const defaultImgClass = isIcon
    ? 'h-8 w-8 select-none object-contain'
    : 'h-8 w-auto max-w-[190px] select-none object-contain sm:h-9 sm:max-w-[220px]';

  return (
    <div className={`inline-flex min-w-0 flex-col items-start ${className}`}>
      <img
        src={src}
        alt="AMRIX Tech"
        draggable={false}
        decoding="async"
        className={imgClassName ?? defaultImgClass}
      />
      {showTagline && (
        <span className="mt-2 text-xs font-medium tracking-wide text-slate-500">
          Technology That Fits Your Life.
        </span>
      )}
    </div>
  );
};
