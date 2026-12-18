import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ProceduralDesignId } from '../../types';
import { drawProceduralDesign } from '../services/canvasRenderer';

interface LoadingMediaOverlayProps {
  visible: boolean;
  tone?: 'skeleton' | 'backdrop';
  spinnerSize?: 'xs' | 'sm' | 'md';
  label?: string;
  className?: string;
}

/**
 * Unified GPU-composited shimmer sweep + spinner overlay shown while thumbnails,
 * videos, or designs are loading/buffering. Respects prefers-reduced-motion.
 */
export const LoadingMediaOverlay: React.FC<LoadingMediaOverlayProps> = ({
  visible,
  tone = 'skeleton',
  spinnerSize = 'sm',
  label,
  className = '',
}) => {
  if (!visible) return null;

  const iconSizeClass =
    spinnerSize === 'xs' ? 'w-3.5 h-3.5' : spinnerSize === 'md' ? 'w-5 h-5' : 'w-4 h-4';

  const bgClass =
    tone === 'backdrop'
      ? 'bg-black/45 backdrop-blur-[1px]'
      : 'bg-slate-200/95 dark:bg-[#161922]';

  const shimmerGradient =
    tone === 'backdrop'
      ? 'bg-gradient-to-r from-transparent via-[#D4A853]/25 to-transparent'
      : 'bg-gradient-to-r from-transparent via-white/75 dark:via-[#D4A853]/20 to-transparent';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 overflow-hidden flex items-center justify-center ${bgClass} ${className}`}
    >
      <span className={`bayan-shimmer-sweep absolute inset-0 ${shimmerGradient}`} />
      <div className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-white/85 dark:bg-[#0D0F14]/80 border border-slate-200/80 dark:border-white/10 px-2 py-1 shadow-sm backdrop-blur-sm">
        <Loader2
          className={`${iconSizeClass} animate-spin text-[#B8862D] dark:text-[#D4A853] shrink-0`}
        />
        {label && (
          <span className="text-[10px] font-medium text-slate-700 dark:text-zinc-200 whitespace-nowrap">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};

interface LoadedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  spinnerSize?: 'xs' | 'sm' | 'md';
  loadingLabel?: string;
}

/**
 * Image wrapper that displays an animated shimmer + spinner per card until decoded,
 * with cache detection so already-cached browser images do not get stuck loading.
 */
export const LoadedImage: React.FC<LoadedImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  wrapperClassName = 'relative w-full h-full overflow-hidden bg-slate-200 dark:bg-[#161922]',
  spinnerSize = 'sm',
  loadingLabel,
  referrerPolicy = 'no-referrer',
  onLoad,
  onError,
  ...rest
}) => {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    setStatus('loading');
  }, [src]);

  const imgRefCallback = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && node.complete && node.naturalWidth > 0) {
        setStatus('loaded');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [src]
  );

  return (
    <div className={wrapperClassName}>
      <img
        ref={imgRefCallback}
        src={src}
        alt={alt}
        referrerPolicy={referrerPolicy}
        onLoad={(e) => {
          setStatus('loaded');
          onLoad?.(e);
        }}
        onError={(e) => {
          setStatus('error');
          onError?.(e);
        }}
        className={`${className} transition-opacity duration-200 ${
          status === 'loaded' ? 'opacity-100' : 'opacity-0'
        }`}
        {...rest}
      />
      <LoadingMediaOverlay
        visible={status === 'loading'}
        tone="skeleton"
        spinnerSize={spinnerSize}
        label={loadingLabel}
      />
    </div>
  );
};

interface DesignSwatchPreviewProps {
  designId: ProceduralDesignId;
  previewBg: string;
  staggerIndex?: number;
  isSelected?: boolean;
  isActivating?: boolean;
  className?: string;
  canvasWidth?: number;
  canvasHeight?: number;
}

/**
 * Renders the genuine procedural design artwork on a high-DPI miniature canvas
 * instead of a flat dark gradient box, with shimmer/spinner loading reveal and
 * gentle live motion while selected.
 */
export const DesignSwatchPreview: React.FC<DesignSwatchPreviewProps> = ({
  designId,
  previewBg,
  staggerIndex = 0,
  isSelected = false,
  isActivating = false,
  className = 'w-12 h-12 rounded-lg shrink-0 border border-black/10 dark:border-white/15',
  canvasWidth = 112,
  canvasHeight = 112,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const delay = 180 + Math.min(staggerIndex, 10) * 28;
    const id = window.setTimeout(() => setIsInitializing(false), delay);
    return () => window.clearTimeout(id);
  }, [staggerIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawProceduralDesign(ctx, canvasWidth, canvasHeight, designId, 1.8, true);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || (!isSelected && !isHovered)) return;

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = 1.8 + (now - start) / 1000;
      drawProceduralDesign(ctx, canvasWidth, canvasHeight, designId, elapsed, true);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [designId, isSelected, isHovered, canvasWidth, canvasHeight]);

  const showLoader = isInitializing || isActivating;

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative overflow-hidden ${className}`}
      style={{ background: previewBg }}
    >
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        aria-hidden="true"
        className={`w-full h-full block transition-opacity duration-200 ${
          isInitializing ? 'opacity-40' : 'opacity-100'
        }`}
      />
      {showLoader && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-transparent"
        >
          <span className="bayan-shimmer-sweep absolute inset-0 bg-gradient-to-r from-transparent via-[#D4A853]/35 to-transparent" />
          <span className="relative z-10 inline-flex items-center justify-center rounded-full bg-white/80 dark:bg-[#0D0F14]/75 p-1 shadow-sm">
            <Loader2 className="w-3 h-3 animate-spin text-[#B8862D] dark:text-[#D4A853]" />
          </span>
        </div>
      )}
    </div>
  );
};
