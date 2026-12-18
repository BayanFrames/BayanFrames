import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface AyahStepperProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (nextValue: number) => void;
  decreaseLabel?: string;
  increaseLabel?: string;
  compact?: boolean;
}

export const AyahStepper: React.FC<AyahStepperProps> = ({
  label,
  value,
  min = 1,
  max,
  onChange,
  decreaseLabel = 'Decrease',
  increaseLabel = 'Increase',
  compact = false,
}) => {
  const inputId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [animDir, setAnimDir] = useState<'up' | 'down' | null>(null);
  const [animSeq, setAnimSeq] = useState(0);

  const valueRef = useRef(value);
  valueRef.current = value;
  const minRef = useRef(min);
  minRef.current = min;
  const maxRef = useRef(max);
  maxRef.current = max;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const tickCountRef = useRef(0);
  const pointerHandledRef = useRef(false);

  useEffect(() => {
    if (!isFocused) {
      setDraft(String(value));
    }
  }, [value, isFocused]);

  const clearHoldTimers = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    tickCountRef.current = 0;
  }, []);

  useEffect(() => {
    return () => clearHoldTimers();
  }, [clearHoldTimers]);

  const stepBy = useCallback((delta: 1 | -1) => {
    const current = valueRef.current;
    const lo = minRef.current;
    const hi = maxRef.current;
    const clamped = Math.max(lo, Math.min(hi, current + delta));
    if (clamped === current) return false;
    setAnimDir(delta > 0 ? 'up' : 'down');
    setAnimSeq((s) => s + 1);
    onChangeRef.current(clamped);
    return true;
  }, []);

  const startHold = (delta: 1 | -1) => {
    clearHoldTimers();
    pointerHandledRef.current = true;
    const moved = stepBy(delta);
    if (!moved) return;

    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        tickCountRef.current += 1;
        const speedJump = tickCountRef.current > 14 ? 5 : tickCountRef.current > 7 ? 2 : 1;
        const current = valueRef.current;
        const lo = minRef.current;
        const hi = maxRef.current;
        const next = Math.max(lo, Math.min(hi, current + delta * speedJump));
        if (next === current) {
          clearHoldTimers();
          return;
        }
        setAnimDir(delta > 0 ? 'up' : 'down');
        setAnimSeq((s) => s + 1);
        onChangeRef.current(next);
      }, 80);
    }, 320);
  };

  const commitDraft = (rawText: string) => {
    const parsed = parseInt(rawText.replace(/[^\d]/g, ''), 10);
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.max(min, Math.min(max, parsed));
    if (clamped !== value) {
      setAnimDir(clamped > value ? 'up' : 'down');
      setAnimSeq((s) => s + 1);
      onChange(clamped);
    }
    setDraft(String(clamped));
  };

  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-1.5 px-0.5">
        <label
          htmlFor={inputId}
          className={`${
            compact ? 'text-[11px]' : 'text-xs'
          } font-medium text-slate-600 dark:text-zinc-400 truncate`}
        >
          {label}
        </label>
        <span
          dir="ltr"
          className="text-[10px] font-mono-tabular text-slate-500 dark:text-zinc-500 shrink-0"
        >
          {min}–{max}
        </span>
      </div>

      <div
        dir="ltr"
        className={`group flex items-center justify-between rounded-xl border transition-all duration-150 ${
          compact ? 'p-1' : 'p-1.5'
        } bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/15 hover:border-slate-300 dark:hover:border-white/25 focus-within:border-[#B8862D] dark:focus-within:border-[#D4A853] focus-within:ring-2 focus-within:ring-[#C9963B]/20 dark:focus-within:ring-[#D4A853]/20 shadow-xs`}
      >
        <button
          type="button"
          disabled={atMin}
          aria-label={`${decreaseLabel} ${label}`}
          onPointerDown={(e) => {
            if (e.button !== 0 || atMin) return;
            e.preventDefault();
            startHold(-1);
          }}
          onPointerUp={clearHoldTimers}
          onPointerLeave={clearHoldTimers}
          onPointerCancel={clearHoldTimers}
          onClick={() => {
            if (pointerHandledRef.current) {
              pointerHandledRef.current = false;
              return;
            }
            stepBy(-1);
          }}
          className={`bayan-squash-press shrink-0 flex items-center justify-center rounded-lg border border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] dark:focus-visible:ring-[#D4A853] ${
            compact ? 'w-7 h-7' : 'w-8 h-8'
          } ${
            atMin
              ? 'text-slate-300 dark:text-zinc-700 cursor-not-allowed'
              : 'bg-slate-100/80 dark:bg-[#161922] text-slate-700 dark:text-zinc-300 hover:bg-[#C9963B]/15 hover:text-[#8C6114] hover:border-[#C9963B]/30 dark:hover:bg-[#D4A853]/15 dark:hover:text-[#D4A853] dark:hover:border-[#D4A853]/30'
          }`}
        >
          <Minus className="w-3.5 h-3.5 stroke-[2.25]" aria-hidden="true" />
        </button>

        <div className="relative flex-1 min-w-0 flex items-center justify-center">
          {!isFocused && (
            <span
              key={animSeq}
              aria-hidden="true"
              className={`pointer-events-none select-none font-mono-tabular font-semibold text-slate-900 dark:text-white tracking-tight ${
                compact ? 'text-[13px]' : 'text-sm'
              } ${
                animDir === 'up'
                  ? 'bayan-count-up'
                  : animDir === 'down'
                  ? 'bayan-count-down'
                  : ''
              }`}
            >
              {value}
            </span>
          )}

          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={isFocused ? draft : String(value)}
            onFocus={(e) => {
              setIsFocused(true);
              setDraft(String(value));
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              const parsed = parseInt(raw, 10);
              if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
                onChange(parsed);
              }
            }}
            onBlur={() => {
              setIsFocused(false);
              commitDraft(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft(draft);
                e.currentTarget.blur();
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const next = Math.min(max, valueRef.current + 1);
                onChange(next);
                setDraft(String(next));
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = Math.max(min, valueRef.current - 1);
                onChange(next);
                setDraft(String(next));
              }
            }}
            aria-label={label}
            className={`bayan-no-spinner w-full text-center font-mono-tabular font-semibold bg-transparent outline-none transition-opacity duration-100 ${
              compact ? 'h-7 text-[13px]' : 'h-8 text-sm'
            } ${
              isFocused
                ? 'opacity-100 text-slate-900 dark:text-white'
                : 'opacity-0 absolute inset-0 cursor-text text-slate-900 dark:text-white'
            }`}
          />
        </div>

        <button
          type="button"
          disabled={atMax}
          aria-label={`${increaseLabel} ${label}`}
          onPointerDown={(e) => {
            if (e.button !== 0 || atMax) return;
            e.preventDefault();
            startHold(1);
          }}
          onPointerUp={clearHoldTimers}
          onPointerLeave={clearHoldTimers}
          onPointerCancel={clearHoldTimers}
          onClick={() => {
            if (pointerHandledRef.current) {
              pointerHandledRef.current = false;
              return;
            }
            stepBy(1);
          }}
          className={`bayan-squash-press shrink-0 flex items-center justify-center rounded-lg border border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] dark:focus-visible:ring-[#D4A853] ${
            compact ? 'w-7 h-7' : 'w-8 h-8'
          } ${
            atMax
              ? 'text-slate-300 dark:text-zinc-700 cursor-not-allowed'
              : 'bg-slate-100/80 dark:bg-[#161922] text-slate-700 dark:text-zinc-300 hover:bg-[#C9963B]/15 hover:text-[#8C6114] hover:border-[#C9963B]/30 dark:hover:bg-[#D4A853]/15 dark:hover:text-[#D4A853] dark:hover:border-[#D4A853]/30'
          }`}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.25]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
