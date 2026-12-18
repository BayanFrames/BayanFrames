import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { ScrollFadeList } from './ScrollFadeList';

export interface ScrollFadeSelectOption {
  value: string;
  label: string;
  arabicLabel?: string;
  badge?: string;
  description?: string;
  searchText?: string;
}

interface ScrollFadeSelectProps {
  value: string;
  options: readonly ScrollFadeSelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  prefixIcon?: React.ReactNode;
  prefixLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  variant?: 'default' | 'compact';
  compactCodeOnSmall?: boolean;
  align?: 'start' | 'end';
  maxHeightClassName?: string;
}

interface PopoverLayout {
  isSheetMode: boolean;
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
  originX: number;
}

export const ScrollFadeSelect: React.FC<ScrollFadeSelectProps> = ({
  value,
  options,
  onChange,
  ariaLabel,
  prefixIcon,
  prefixLabel,
  searchable = true,
  searchPlaceholder = 'Search...',
  variant = 'default',
  compactCodeOnSmall = false,
  align = 'start',
  maxHeightClassName = 'max-h-64',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const [query, setQuery] = useState('');
  const [layout, setLayout] = useState<PopoverLayout>({
    isSheetMode: false,
    top: 0,
    left: 8,
    width: 300,
    maxHeight: 340,
    openUpward: false,
    originX: 150,
  });

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const closeTimeoutRef = useRef<number>(0);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) || options[0],
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const haystack = [
        o.label,
        o.arabicLabel || '',
        o.badge || '',
        o.description || '',
        o.searchText || '',
        o.value,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [options, query]);

  useEffect(() => {
    window.clearTimeout(closeTimeoutRef.current);
    if (isOpen) {
      setIsRendered(true);
    } else {
      closeTimeoutRef.current = window.setTimeout(() => {
        setIsRendered(false);
        setQuery('');
      }, 150);
    }
    return () => window.clearTimeout(closeTimeoutRef.current);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const updatePosition = () => {
      const vv = window.visualViewport;
      const vw = vv ? vv.width : window.innerWidth;
      const vh = vv ? vv.height : window.innerHeight;
      const vvTop = vv ? vv.offsetTop : 0;
      const vvLeft = vv ? vv.offsetLeft : 0;

      // On touch/mobile or compact viewports (e.g. virtual keyboard open), use a spacious
      // full-viewport picker sheet so users have ample room to scroll and tap with their hand.
      const isSheetMode = vw < 768 || vh < 520;
      if (isSheetMode) {
        const marginX = vw < 420 ? 10 : 16;
        const marginY = 12;
        const sheetW = Math.min(520, Math.max(260, vw - marginX * 2));
        const sheetLeft = vvLeft + Math.round((vw - sheetW) / 2);
        const maxH = Math.max(200, vh - marginY * 2);
        setLayout({
          isSheetMode: true,
          top: vvTop + marginY,
          left: sheetLeft,
          width: sheetW,
          maxHeight: maxH,
          openUpward: false,
          originX: Math.round(sheetW / 2),
        });
        return;
      }

      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const desiredW = Math.min(
        vw - 24,
        Math.max(rect.width, variant === 'compact' ? 320 : 300)
      );

      const spaceBelow = vh - (rect.bottom - vvTop) - 14;
      const spaceAbove = rect.top - vvTop - 14;
      const openUpward = spaceBelow < 230 && spaceAbove > spaceBelow;
      const availableSpace = openUpward ? spaceAbove : spaceBelow;
      const maxH = Math.max(190, Math.min(380, availableSpace));

      let left = align === 'end' ? rect.right - desiredW : rect.left;
      left = Math.max(vvLeft + 12, Math.min(vvLeft + vw - desiredW - 12, left));

      const top = openUpward
        ? Math.max(vvTop + 12, rect.top - Math.min(maxH, 340) - 6)
        : Math.min(vvTop + vh - maxH - 12, rect.bottom + 6);

      const triggerCenterX = rect.left + rect.width / 2;
      const originX = Math.max(20, Math.min(desiredW - 20, Math.round(triggerCenterX - left)));

      setLayout({
        isSheetMode: false,
        top,
        left,
        width: desiredW,
        maxHeight: maxH,
        openUpward,
        originX,
      });
    };

    updatePosition();

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.visualViewport?.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('scroll', updatePosition);

    // Only auto-focus search on fine-pointer desktop so mobile screens don't immediately lose half the viewport to the keyboard
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const timer = window.setTimeout(() => {
      if (!isCoarsePointer) {
        searchInputRef.current?.focus();
      }
    }, 30);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      window.visualViewport?.removeEventListener('resize', updatePosition);
      window.visualViewport?.removeEventListener('scroll', updatePosition);
    };
  }, [isOpen, align, searchable, variant]);

  const handleSelect = (opt: ScrollFadeSelectOption) => {
    onChange(opt.value);
    setIsOpen(false);
  };

  const popoverNode =
    isRendered && typeof document !== 'undefined'
      ? createPortal(
          <>
            {layout.isSheetMode && (
              <div
                aria-hidden="true"
                onClick={() => setIsOpen(false)}
                className={`fixed inset-0 z-[119] bg-black/45 backdrop-blur-[2px] transition-opacity duration-150 ${
                  isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />
            )}
            <div
              ref={popoverRef}
              role="dialog"
              aria-modal={layout.isSheetMode ? true : undefined}
              aria-label={ariaLabel || searchPlaceholder}
              style={
                {
                  position: 'fixed',
                  top: `${layout.top}px`,
                  left: `${layout.left}px`,
                  width: `${layout.width}px`,
                  maxHeight: `${layout.maxHeight}px`,
                  '--origin-x': `${layout.originX}px`,
                  transformOrigin: `${layout.originX}px ${layout.openUpward ? 'bottom' : 'top'}`,
                } as React.CSSProperties
              }
              className={`z-[120] flex flex-col rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#14171F] shadow-2xl overflow-hidden transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isOpen
                  ? layout.openUpward && !layout.isSheetMode
                    ? 'bayan-dropdown-up opacity-100 scale-100'
                    : 'bayan-dropdown-down opacity-100 scale-100'
                  : 'opacity-0 scale-95 pointer-events-none'
              }`}
            >
              {layout.isSheetMode && (
                <div className="shrink-0 px-3.5 py-2.5 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0F1218] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {ariaLabel || searchPlaceholder}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {searchable && (
                <div className="shrink-0 p-2 border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0F1218]">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={searchPlaceholder}
                      className="w-full ps-8 pe-7 py-2 rounded-md bg-white dark:bg-[#0D0F14] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#B8862D] dark:focus:border-[#D4A853]"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Clear search"
                        className="absolute end-1.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <ScrollFadeList
                items={filteredOptions}
                getKey={(item) => item.value}
                selectedKey={value}
                onSelectItem={handleSelect}
                maxFadeHeight={56}
                className="relative flex-1 min-h-0 overflow-hidden bg-white dark:bg-[#14171F] [--scroll-fade-list-bg:#ffffff] dark:[--scroll-fade-list-bg:#14171F] [--scrollbar-gutter-width:8px]"
                scrollClassName="overflow-y-auto overscroll-contain [scrollbar-gutter:stable]"
                scrollStyle={{
                  maxHeight: `${Math.max(
                    130,
                    layout.maxHeight -
                      (layout.isSheetMode ? (searchable ? 104 : 48) : searchable ? 56 : 8)
                  )}px`,
                }}
                renderItem={(opt, isSelected) => (
                  <>
                    <div className="min-w-0 flex-1 py-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-900 dark:text-white truncate">
                          {opt.label}
                        </span>
                        {opt.arabicLabel && (
                          <span
                            dir="rtl"
                            className="font-arabic-uthmanic text-sm text-[#B8862D] dark:text-[#D4A853] shrink-0"
                          >
                            {opt.arabicLabel}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                          {opt.description}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-[10px] font-medium text-slate-600 dark:text-zinc-300">
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && (
                        <Check
                          className="bayan-pop-check w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </>
                )}
              />
            </div>
          </>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className="relative">
      {variant === 'compact' ? (
        <button
          ref={triggerRef}
          type="button"
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className="bayan-squash-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#B8862D]/50 dark:border-[#D4A853]/45 bg-[#C9963B]/10 hover:bg-[#C9963B]/15 text-xs font-medium text-slate-900 dark:text-zinc-100 max-w-full sm:max-w-[290px]"
        >
          {prefixIcon}
          {prefixLabel && (
            <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-zinc-400 shrink-0">
              {prefixLabel}:
            </span>
          )}
          {compactCodeOnSmall ? (
            <>
              <span className="font-semibold xl:hidden">
                {selectedOption?.badge || selectedOption?.label}
              </span>
              <span className="hidden xl:inline font-semibold truncate">
                {selectedOption?.label}
                {selectedOption?.badge ? ` (${selectedOption.badge})` : ''}
              </span>
            </>
          ) : (
            <span className="font-semibold truncate">
              {selectedOption?.label}
              {selectedOption?.badge ? ` (${selectedOption.badge})` : ''}
            </span>
          )}
          <span className="bayan-arrow-bob inline-flex items-center justify-center shrink-0">
            <ChevronDown
              className={`w-3.5 h-3.5 transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                isOpen
                  ? 'rotate-180 text-[#C9963B] dark:text-[#D4A853]'
                  : 'rotate-0 text-slate-500 dark:text-zinc-400'
              }`}
              aria-hidden="true"
            />
          </span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`bayan-squash-press w-full rounded-lg bg-slate-50 dark:bg-[#0D0F14] border px-2.5 py-2 text-xs text-slate-900 dark:text-white flex items-center justify-between gap-2 text-start ${
            isOpen
              ? 'border-[#B8862D] dark:border-[#D4A853] ring-1 ring-[#B8862D]/40 dark:ring-[#D4A853]/40'
              : 'border-slate-200 dark:border-white/15 hover:border-slate-300 dark:hover:border-white/30'
          }`}
        >
          <div className="min-w-0 flex-1 flex items-center gap-2">
            {prefixIcon}
            <span className="truncate font-medium">{selectedOption?.label}</span>
            {selectedOption?.arabicLabel && (
              <span
                dir="rtl"
                className="font-arabic-uthmanic text-sm text-slate-600 dark:text-zinc-300 shrink-0"
              >
                {selectedOption.arabicLabel}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {selectedOption?.badge && (
              <span className="px-1.5 py-0.5 rounded bg-[#C9963B]/15 text-[10px] font-medium text-[#B8862D] dark:text-[#D4A853]">
                {selectedOption.badge}
              </span>
            )}
            <span className="bayan-arrow-bob inline-flex items-center justify-center shrink-0">
              <ChevronDown
                className={`w-3.5 h-3.5 transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  isOpen
                    ? 'rotate-180 text-[#C9963B] dark:text-[#D4A853]'
                    : 'rotate-0 text-slate-400 dark:text-zinc-400'
                }`}
                aria-hidden="true"
              />
            </span>
          </div>
        </button>
      )}

      {popoverNode}
    </div>
  );
};
