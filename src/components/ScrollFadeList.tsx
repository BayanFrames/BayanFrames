import React, { ReactNode, useEffect, useRef } from 'react';

export interface ScrollFadeListProps<TItem> {
  getKey: (item: TItem) => string;
  items: readonly TItem[];
  renderItem: (item: TItem, isSelected: boolean) => ReactNode;
  selectedKey?: string;
  onSelectItem?: (item: TItem) => void;
  className?: string;
  listClassName?: string;
  itemClassName?: string;
  maxFadeHeight?: number;
  scrollClassName?: string;
  scrollStyle?: React.CSSProperties;
  emptyMessage?: string;
}

export function ScrollFadeList<TItem>({
  className = 'relative overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] [--scroll-fade-list-bg:#ffffff] dark:[--scroll-fade-list-bg:#14171F] [--scrollbar-gutter-width:8px]',
  getKey,
  items,
  maxFadeHeight = 64,
  renderItem,
  selectedKey,
  onSelectItem,
  listClassName = 'p-1.5 space-y-0.5',
  itemClassName,
  scrollClassName = 'max-h-72 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]',
  scrollStyle,
  emptyMessage = 'No matching items.',
}: ScrollFadeListProps<TItem>) {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const frameElement = frameRef.current;
    const scrollElement = scrollRef.current;
    let animationFrame = 0;

    if (!frameElement || !scrollElement) {
      return;
    }

    const updateFadeHeights = () => {
      const maxScrollTop = Math.max(
        0,
        scrollElement.scrollHeight - scrollElement.clientHeight
      );
      const distanceFromTop = scrollElement.scrollTop;
      const distanceFromBottom = maxScrollTop - scrollElement.scrollTop;

      frameElement.style.setProperty(
        '--top-fade-height',
        `${Math.min(maxFadeHeight, Math.max(0, distanceFromTop))}px`
      );
      frameElement.style.setProperty(
        '--bottom-fade-height',
        `${Math.min(maxFadeHeight, Math.max(0, distanceFromBottom))}px`
      );
    };

    const scheduleFadeUpdate = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(updateFadeHeights);
    };

    updateFadeHeights();
    scrollElement.addEventListener('scroll', scheduleFadeUpdate, {
      passive: true,
    });

    const resizeObserver = new ResizeObserver(scheduleFadeUpdate);
    resizeObserver.observe(scrollElement);

    if (scrollElement.firstElementChild) {
      resizeObserver.observe(scrollElement.firstElementChild);
    }

    return () => {
      cancelAnimationFrame(animationFrame);
      scrollElement.removeEventListener('scroll', scheduleFadeUpdate);
      resizeObserver.disconnect();
    };
  }, [maxFadeHeight, items.length]);

  // Principle #5 (Rubber banding): pull past top/bottom bounds stretches softly and springs back
  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (!scrollElement) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let overscrollY = 0;
    let resetTimer = 0;
    let touchStartY = 0;
    let touchTracking = false;

    const applyElastic = (offset: number, immediate: boolean) => {
      const target = contentRef.current;
      if (!target) return;
      target.style.transition = immediate
        ? 'none'
        : 'transform 250ms cubic-bezier(0.16, 1, 0.3, 1)';
      target.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };

    const releaseElastic = () => {
      window.clearTimeout(resetTimer);
      overscrollY = 0;
      applyElastic(0, false);
    };

    const onWheel = (e: WheelEvent) => {
      const maxScrollTop = Math.max(0, scrollElement.scrollHeight - scrollElement.clientHeight);
      if (maxScrollTop <= 0) return;

      const atTop = scrollElement.scrollTop <= 0.5;
      const atBottom = scrollElement.scrollTop >= maxScrollTop - 0.5;

      if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
        overscrollY = Math.max(-120, Math.min(120, overscrollY - e.deltaY * 0.45));
        const damped = Math.sign(overscrollY) * Math.min(16, Math.pow(Math.abs(overscrollY), 0.72));
        applyElastic(damped, true);
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(releaseElastic, 110);
      } else if (overscrollY !== 0) {
        releaseElastic();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchTracking = true;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchTracking || e.touches.length !== 1) return;
      const maxScrollTop = Math.max(0, scrollElement.scrollHeight - scrollElement.clientHeight);
      const dy = e.touches[0].clientY - touchStartY;
      const atTop = scrollElement.scrollTop <= 0.5;
      const atBottom = scrollElement.scrollTop >= maxScrollTop - 0.5;

      if ((atTop && dy > 0) || (atBottom && dy < 0)) {
        const damped = Math.sign(dy) * Math.min(16, Math.pow(Math.abs(dy), 0.65));
        overscrollY = damped;
        applyElastic(damped, true);
      }
    };

    const onTouchEnd = () => {
      touchTracking = false;
      if (overscrollY !== 0) {
        releaseElastic();
      }
    };

    scrollElement.addEventListener('wheel', onWheel, { passive: true });
    scrollElement.addEventListener('touchstart', onTouchStart, { passive: true });
    scrollElement.addEventListener('touchmove', onTouchMove, { passive: true });
    scrollElement.addEventListener('touchend', onTouchEnd, { passive: true });
    scrollElement.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.clearTimeout(resetTimer);
      scrollElement.removeEventListener('wheel', onWheel);
      scrollElement.removeEventListener('touchstart', onTouchStart);
      scrollElement.removeEventListener('touchmove', onTouchMove);
      scrollElement.removeEventListener('touchend', onTouchEnd);
      scrollElement.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [items.length]);

  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (!scrollElement || !selectedKey) return;
    const activeEl = scrollElement.querySelector<HTMLElement>('[data-selected="true"]');
    if (!activeEl) return;
    const elRect = activeEl.getBoundingClientRect();
    const containerRect = scrollElement.getBoundingClientRect();
    if (elRect.top < containerRect.top) {
      scrollElement.scrollTop = Math.max(
        0,
        scrollElement.scrollTop - (containerRect.top - elRect.top)
      );
    } else if (elRect.bottom > containerRect.bottom) {
      scrollElement.scrollTop += elRect.bottom - containerRect.bottom;
    }
  }, [selectedKey]);

  return (
    <div
      ref={frameRef}
      className={`${className} [--bottom-fade-height:0px] [--top-fade-height:0px] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:z-10 before:h-[var(--top-fade-height)] before:bg-gradient-to-b before:from-[var(--scroll-fade-list-bg)] before:to-transparent before:content-[''] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-10 after:h-[var(--bottom-fade-height)] after:bg-gradient-to-t after:from-[var(--scroll-fade-list-bg)] after:to-transparent after:content-['']`}
    >
      <div className={scrollClassName} style={scrollStyle} ref={scrollRef}>
        {items.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-zinc-400">
            {emptyMessage}
          </div>
        ) : (
          <ul ref={contentRef} className={`${listClassName} will-change-transform`} role={onSelectItem ? 'listbox' : undefined}>
            {items.map((item) => {
              const key = getKey(item);
              const isSelected = selectedKey !== undefined && key === selectedKey;
              return (
                <li
                  key={key}
                  data-selected={isSelected ? 'true' : undefined}
                  role={onSelectItem ? 'option' : undefined}
                  aria-selected={onSelectItem ? isSelected : undefined}
                >
                  {onSelectItem ? (
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={
                        itemClassName ||
                        `bayan-squash-press w-full rounded-lg px-3 py-2 text-start flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#C9963B]/15 dark:bg-[#1E2433] text-slate-900 dark:text-white ring-1 ring-[#B8862D]/50 dark:ring-[#D4A853]/50'
                            : 'text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                        }`
                      }
                    >
                      {renderItem(item, isSelected)}
                    </button>
                  ) : (
                    <div className={itemClassName || 'rounded-lg px-3 py-2'}>
                      {renderItem(item, isSelected)}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
