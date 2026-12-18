import React, { useEffect, useState } from 'react';

interface BufferedNumberInputProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  decimals?: number;
  onCommit: (next: number) => void;
  className?: string;
  ariaLabel?: string;
}

export const BufferedNumberInput: React.FC<BufferedNumberInputProps> = ({
  value,
  min,
  max,
  step = 1,
  decimals = 0,
  onCommit,
  className = '',
  ariaLabel,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string>(() => String(value));

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const roundVal = (n: number): number => {
    const factor = Math.pow(10, decimals);
    return Math.round(n * factor) / factor;
  };

  const commitValue = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setDraft(String(value));
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = roundVal(Math.max(min, Math.min(max, parsed)));
    setDraft(String(clamped));
    if (clamped !== value) {
      onCommit(clamped);
    }
  };

  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={focused ? draft : String(value)}
      aria-label={ariaLabel}
      onFocus={() => {
        setFocused(true);
        setDraft(String(value));
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw.trim() === '') return;
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
          const rounded = roundVal(parsed);
          if (rounded !== value) {
            onCommit(rounded);
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        commitValue(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setDraft(String(value));
          setFocused(false);
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
};
