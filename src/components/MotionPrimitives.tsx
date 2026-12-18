import React, { useEffect, useRef, useState } from 'react';

/**
 * Principle #18 (Frequency of use):
 * Detects rapid repeated clicks/navigations so high-frequency actions skip decorative delays cleanly.
 */
export function useFrequencyGuard(windowMs = 650): {
  isRapidRepeat: boolean;
  recordAction: () => void;
} {
  const timestampsRef = useRef<number[]>([]);
  const [isRapidRepeat, setIsRapidRepeat] = useState(false);

  const recordAction = () => {
    const now = performance.now();
    const recent = timestampsRef.current.filter((t) => now - t < windowMs);
    recent.push(now);
    timestampsRef.current = recent;
    setIsRapidRepeat(recent.length >= 2);
  };

  return { isRapidRepeat, recordAction };
}

/**
 * Principle #9 (Slow in, slow out) + #4 (Squash & stretch) + #16 (Secondary action):
 * Tactile spring toggle switch whose thumb eases in/out smoothly with subtle stretch and celebratory halo on activation.
 */
interface SmoothToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  id?: string;
}

export const SmoothToggle: React.FC<SmoothToggleProps> = ({
  checked,
  onChange,
  ariaLabel,
  id,
}) => {
  const [burstKey, setBurstKey] = useState(0);

  const handleToggle = () => {
    const next = !checked;
    if (next) {
      setBurstKey((k) => k + 1);
    }
    onChange(next);
  };

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={handleToggle}
      className={`group relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
        checked
          ? 'border-[#B8862D] bg-[#C9963B] dark:border-[#D4A853] dark:bg-[#D4A853]'
          : 'border-slate-300 bg-slate-200 dark:border-white/20 dark:bg-white/10'
      }`}
    >
      {burstKey > 0 && checked && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="bayan-burst-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#C9963B] dark:border-[#D4A853]"
        />
      )}
      <span
        aria-hidden="true"
        className={`pointer-events-none relative block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-x-125 group-active:scale-y-90 ${
          checked
            ? 'ltr:translate-x-5 rtl:-translate-x-5 dark:bg-[#0D0F14]'
            : 'translate-x-0'
        }`}
      />
    </button>
  );
};

/**
 * Principle #4 (Squash and stretch) + #14 (Timing < 300ms) + #15 (Interruptible motion):
 * Segmented control with a spring-eased sliding active indicator that stretches smoothly across segments.
 */
export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

interface SlidingSegmentedControlProps<T extends string> {
  value: T;
  options: readonly SegmentedOption<NoInfer<T>>[];
  onChange: (id: NoInfer<T>) => void;
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
  indicatorClassName?: string;
}

export function SlidingSegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className = 'grid p-1 rounded-xl bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10',
  buttonClassName = 'py-2 px-2.5 text-xs font-semibold rounded-lg',
  indicatorClassName = 'bg-white dark:bg-[#1E2330] shadow-sm rounded-lg',
}: SlidingSegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [indicatorStyle, setIndicatorStyle] = useState<{
    x: number;
    width: number;
    ready: boolean;
  }>({ x: 0, width: 0, ready: false });
  const [stretchKey, setStretchKey] = useState(0);
  const prevValueRef = useRef<T>(value);

  useEffect(() => {
    const measure = () => {
      const container = containerRef.current;
      const idx = options.findIndex((o) => o.id === value);
      const btn = idx >= 0 ? buttonRefs.current[idx] : null;
      if (!container || !btn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = btn.getBoundingClientRect();
      setIndicatorStyle({
        x: Math.round(bRect.left - cRect.left),
        width: Math.round(bRect.width),
        ready: true,
      });
    };

    measure();
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setStretchKey((k) => k + 1);
    }

    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [value, options]);

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={ariaLabel}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      className={`relative isolate ${className}`}
    >
      {indicatorStyle.ready && indicatorStyle.width > 0 && (
        <span
          aria-hidden="true"
          style={{
            width: `${indicatorStyle.width}px`,
            transform: `translate3d(${indicatorStyle.x}px, 0, 0)`,
          }}
          className="pointer-events-none absolute top-1 bottom-1 left-0 z-0 transition-transform duration-200 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
        >
          <span
            key={stretchKey}
            className={`block h-full w-full ${
              stretchKey > 0 ? 'bayan-pill-stretch' : ''
            } ${indicatorClassName}`}
          />
        </span>
      )}
      {options.map((opt, idx) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-150 active:scale-[0.96] ${buttonClassName} ${
              active
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Principle #17 (Solid drawing):
 * Subtle cursor-tracking 3D perspective tilt + specular sheen that gives cards physical depth.
 * Automatically disables on coarse touch devices and prefers-reduced-motion.
 */
interface TiltSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxTiltDeg?: number;
  scaleOnHover?: number;
  showSheen?: boolean;
}

export const TiltSurface: React.FC<TiltSurfaceProps> = ({
  children,
  className = '',
  maxTiltDeg = 4.5,
  scaleOnHover = 1.012,
  showSheen = true,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);

  const canTilt = () => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (window.matchMedia?.('(hover: none)').matches) return false;
    return true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (!canTilt()) return;
    const node = elRef.current;
    if (!node) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const rotY = (px - 0.5) * (maxTiltDeg * 2);
      const rotX = (0.5 - py) * (maxTiltDeg * 2);
      node.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(${scaleOnHover}, ${scaleOnHover}, 1)`;
      if (showSheen) {
        node.style.setProperty('--tilt-x', `${(px * 100).toFixed(1)}%`);
        node.style.setProperty('--tilt-y', `${(py * 100).toFixed(1)}%`);
        node.style.setProperty('--tilt-sheen', '1');
      }
    });
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    cancelAnimationFrame(rafRef.current);
    const node = elRef.current;
    if (!node) return;
    node.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    if (showSheen) {
      node.style.setProperty('--tilt-sheen', '0');
    }
  };

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div
      ref={elRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative will-change-transform transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`}
      {...rest}
    >
      {children}
      {showSheen && (
        <span
          aria-hidden="true"
          style={{
            opacity: 'var(--tilt-sheen, 0)',
            background:
              'radial-gradient(380px circle at var(--tilt-x, 50%) var(--tilt-y, 50%), rgba(255,255,255,0.12), transparent 65%)',
          }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200 z-20"
        />
      )}
    </div>
  );
};

/**
 * Principle #19 (Peak-end rule) + #16 (Secondary action):
 * Celebratory animated SVG checkmark + golden radial burst for completing exports or submissions.
 */
interface PeakEndWinBadgeProps {
  title: string;
  description?: string;
}

export const PeakEndWinBadge: React.FC<PeakEndWinBadgeProps> = ({ title, description }) => {
  return (
    <div
      role="status"
      className="bayan-arc-enter relative overflow-hidden rounded-xl border border-emerald-300/70 dark:border-emerald-500/35 bg-emerald-50/90 dark:bg-emerald-500/10 p-3.5 flex items-center gap-3"
    >
      <div className="relative w-9 h-9 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center shrink-0">
        <span
          aria-hidden="true"
          className="bayan-burst-ring pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400"
        />
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <path
            d="M5 12.5L9.5 17L19 7.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="bayan-draw-check"
          />
        </svg>
      </div>
      <div className="min-w-0 flex-1 bayan-follow-through">
        <p className="text-xs font-semibold text-emerald-950 dark:text-emerald-100 truncate">
          {title}
        </p>
        {description && (
          <p className="text-[11px] text-emerald-800/85 dark:text-emerald-200/80 mt-0.5 truncate">
            {description}
          </p>
        )}
      </div>
    </div>
  );
};
