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

  // Exact 8-point Rub el Hizb octagram (matching favicon.svg 192x192 coordinates exactly)
  const starPathD =
    'M 0 -17.45 L 5.11 -12.34 L 12.34 -12.34 L 12.34 -5.11 L 17.45 0 L 12.34 5.11 L 12.34 12.34 L 5.11 12.34 L 0 17.45 L -5.11 12.34 L -12.34 12.34 L -12.34 5.11 L -17.45 0 L -12.34 -5.11 L -12.34 -12.34 L -5.11 -12.34 Z M 5.95 0 A 5.95 5.95 0 1 0 -5.95 0 A 5.95 5.95 0 1 0 5.95 0 Z';

  // All 3 layers share identical inset-0 w-full h-full 192x192 coordinates so browser subpixel
  // rounding can NEVER introduce a gap or misalignment next to the gold circle at any size.
  const renderEmblem = (wrapperClass: string) => (
    <span
      role="img"
      aria-label={alt}
      className={`relative inline-block shrink-0 select-none ${wrapperClass}`}
    >
      {/* Static centered pills layer (top cy=65, bot cy=127, exact symmetry around 96,96) */}
      <svg viewBox="0 0 192 192" className="relative z-0 block w-full h-full" fill="none" aria-hidden="true">
        <rect
          x="40"
          y="45.2"
          width="112"
          height="39.6"
          rx="19.8"
          className={capsuleStrokeClass}
          strokeWidth="13.5"
        />
        <rect
          x="40"
          y="107.2"
          width="112"
          height="39.6"
          rx="19.8"
          className={capsuleStrokeClass}
          strokeWidth="13.5"
        />
      </svg>

      {/* Gold circle slid left to exact inner-cap tangent (125.2, 65), r=20.9 (0.85u AA tuck, 0 gap) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 block w-full h-full ${toggleClass}`}
      >
        <svg viewBox="0 0 192 192" className="block w-full h-full" fill="none">
          <circle cx="125.2" cy="65" r="20.9" className={goldFillClass} />
        </svg>
      </span>

      {/* Bottom 8-point Rub el Hizb star dead-centered at (96, 127) */}
      <span
        aria-hidden="true"
        style={{ transformOrigin: '50% 66.1458%' }}
        className={`pointer-events-none absolute inset-0 z-20 block w-full h-full ${starClass}`}
      >
        <svg viewBox="0 0 192 192" className="block w-full h-full" fill="none">
          <g transform="translate(96 127) scale(1.42)">
            <path d={starPathD} fillRule="evenodd" className={goldFillClass} />
          </g>
        </svg>
      </span>
    </span>
  );

  if (borderless) {
    return renderEmblem(className);
  }

  const containerSurfaceClass =
    variant === 'dark'
      ? 'bg-[#111520] ring-1 ring-inset ring-[#282C38]'
      : variant === 'light'
      ? 'bg-[#F8F9FD] ring-1 ring-inset ring-[#E5E6EA]'
      : 'bg-[#111520] dark:bg-[#F8F9FD] ring-1 ring-inset ring-[#282C38] dark:ring-[#E5E6EA]';

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-[22%] shrink-0 select-none ${containerSurfaceClass} ${className}`}
    >
      {renderEmblem('w-full h-full')}
    </span>
  );
};

const BAYAN_TOKENS = [
  'Bayan',
  'بيان',
  'بیان',
  'بەیان',
  'বায়ান',
  'बयान',
  'ബയാൻ',
  'பயான்',
  'ބަޔާން',
];

export function renderGoldBayanWordmark(brandName: string): React.ReactNode {
  for (const token of BAYAN_TOKENS) {
    const idx = brandName.indexOf(token);
    if (idx !== -1) {
      const before = brandName.slice(0, idx);
      const match = brandName.slice(idx, idx + token.length);
      const after = brandName.slice(idx + token.length);
      return (
        <>
          {before}
          <span className="text-[#9A6B16] dark:text-[#E5C170]">{match}</span>
          {after}
        </>
      );
    }
  }
  return brandName;
}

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
        <span className={`bayan-brand-reveal inline-block ${textClassName}`}>
          {renderGoldBayanWordmark(brandName)}
        </span>
      </span>
    </span>
  );
};

