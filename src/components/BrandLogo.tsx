import React from 'react';

interface BrandLogoProps {
  className?: string;
  alt?: string;
  borderless?: boolean;
  animated?: 'curtain' | 'header' | false;
  variant?: 'auto' | 'dark' | 'light';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-8 h-8',
  alt = 'BayanFrames',
  borderless = false,
  animated = false,
  variant = 'auto',
}) => {
  const toggleClass =
    animated === 'curtain'
      ? 'bayan-emblem-toggle-curtain'
      : animated === 'header'
      ? 'bayan-emblem-toggle-header'
      : '';

  const starClass =
    animated === 'curtain'
      ? 'bayan-emblem-star-curtain'
      : animated === 'header'
      ? 'bayan-emblem-star-header'
      : '';

  const capsuleStrokeClass =
    variant === 'dark'
      ? borderless
        ? 'stroke-[#1A1C28]'
        : 'stroke-[#F2F2F4]'
      : variant === 'light'
      ? borderless
        ? 'stroke-[#F2F2F4]'
        : 'stroke-[#1A1C28]'
      : borderless
      ? 'stroke-[#1A1C28] dark:stroke-[#F2F2F4]'
      : 'stroke-[#F2F2F4] dark:stroke-[#1A1C28]';

  const goldFillClass =
    variant === 'dark'
      ? borderless
        ? 'fill-[#C9953F]'
        : 'fill-[#D8AE5A]'
      : variant === 'light'
      ? borderless
        ? 'fill-[#D8AE5A]'
        : 'fill-[#C9953F]'
      : borderless
      ? 'fill-[#C9953F] dark:fill-[#D8AE5A]'
      : 'fill-[#D8AE5A] dark:fill-[#C9953F]';

  // Exact 8-point Rub el Hizb octagram (44/111 width = 34.9 in 120u, hole 15/111 = 11.9 diameter -> r=5.95)
  const starPathD =
    'M 0 -17.45 L 5.11 -12.34 L 12.34 -12.34 L 12.34 -5.11 L 17.45 0 L 12.34 5.11 L 12.34 12.34 L 5.11 12.34 L 0 17.45 L -5.11 12.34 L -12.34 12.34 L -12.34 5.11 L -17.45 0 L -12.34 -5.11 L -12.34 -12.34 L -5.11 -12.34 Z M 5.95 0 A 5.95 5.95 0 1 0 -5.95 0 A 5.95 5.95 0 1 0 5.95 0 Z';

  const renderEmblem = (wrapperClass: string) => (
    <span
      role="img"
      aria-label={alt}
      className={`relative inline-block shrink-0 select-none ${wrapperClass}`}
    >
      {/* Static capsules layer (outer 88x37.3 each, stroke 9.5, 7.1u vertical gap) */}
      <svg viewBox="0 0 120 120" className="relative z-0 block w-full h-full" fill="none" aria-hidden="true">
        <rect
          x="20.75"
          y="23.9"
          width="78.5"
          height="27.8"
          rx="13.9"
          className={capsuleStrokeClass}
          strokeWidth="9.5"
        />
        <rect
          x="20.75"
          y="68.3"
          width="78.5"
          height="27.8"
          rx="13.9"
          className={capsuleStrokeClass}
          strokeWidth="9.5"
        />
      </svg>

      {/* Isolated tight GPU layer for bold top gold circle sliding cleanly left -> right */}
      <span
        aria-hidden="true"
        style={{
          left: '67.1667%',
          top: '31.5%',
          width: '26.6667%',
          height: '26.6667%',
          transform: 'translate(-50%, -50%)',
        }}
        className="pointer-events-none absolute z-10 block"
      >
        <span className={`block w-full h-full ${toggleClass}`}>
          <svg viewBox="0 0 32 32" className="block w-full h-full" fill="none">
            <circle cx="16" cy="16" r="14.7" className={goldFillClass} />
          </svg>
        </span>
      </span>

      {/* Isolated GPU layer for bottom 8-point star rotating smoothly */}
      <span
        aria-hidden="true"
        style={{
          left: '50%',
          top: '68.5%',
          width: '33.3333%',
          height: '33.3333%',
          transform: 'translate(-50%, -50%)',
        }}
        className="pointer-events-none absolute z-20 block"
      >
        <span className={`block w-full h-full ${starClass}`}>
          <svg viewBox="-20 -20 40 40" className="block w-full h-full" fill="none">
            <path d={starPathD} fillRule="evenodd" className={goldFillClass} />
          </svg>
        </span>
      </span>
    </span>
  );

  if (borderless) {
    return renderEmblem(className);
  }

  const containerSurfaceClass =
    variant === 'dark'
      ? 'bg-[#111520] ring-1 ring-[#282C38]'
      : variant === 'light'
      ? 'bg-[#F8F9FD] ring-1 ring-[#E5E6EA]'
      : 'bg-[#111520] dark:bg-[#F8F9FD] ring-1 ring-[#282C38] dark:ring-[#E5E6EA]';

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-[22%] shrink-0 select-none ${containerSurfaceClass} ${className}`}
    >
      {renderEmblem('w-[86%] h-[86%]')}
    </span>
  );
};

interface AnimatedBrandLockupProps {
  brandName: string;
  enteredViaCurtain?: boolean;
  logoClassName?: string;
  textClassName?: string;
}

export const AnimatedBrandLockup: React.FC<AnimatedBrandLockupProps> = ({
  brandName,
  enteredViaCurtain = false,
  logoClassName = 'w-8 h-8',
  textClassName = 'text-lg font-semibold tracking-tight text-slate-900 dark:text-white',
}) => {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 ${
        enteredViaCurtain ? 'bayan-brand-after-curtain' : ''
      }`}
    >
      <span className="relative inline-flex items-center justify-center shrink-0 z-10">
        <span
          aria-hidden="true"
          className="bayan-logo-halo pointer-events-none absolute -inset-1 rounded-xl border border-[#C9963B]/65 dark:border-[#D4A853]/65"
        />
        <BrandLogo
          animated="header"
          className={`${logoClassName} bayan-logo-enter relative z-10`}
          alt={brandName}
        />
      </span>
      <span className="inline-flex items-center overflow-hidden ps-2.5 py-1 -my-1 pe-1 -me-1 relative z-0">
        <span className={`bayan-brand-reveal inline-block ${textClassName}`}>{brandName}</span>
      </span>
    </span>
  );
};

