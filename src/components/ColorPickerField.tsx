import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Palette, SlidersHorizontal, X } from 'lucide-react';
import { Translations } from '../data/i18n';

interface ColorPickerFieldProps {
  label: string;
  value: string;
  quickSwatches: string[];
  modalSwatches: string[];
  onChange: (hex: string) => void;
  t: Translations;
}

interface HsvColor {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex) || '#FFFFFF';
  const raw = norm.slice(1);
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

function hexToHsv(hex: string): HsvColor {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToHex({ h, s, v }: HsvColor): string {
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const vNorm = Math.max(0, Math.min(100, v)) / 100;
  const c = vNorm * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vNorm - c;
  let r = 0;
  let g = 0;
  let b = 0;

  const hue = ((h % 360) + 360) % 360;
  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function isLightHex(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export const ColorPickerField: React.FC<ColorPickerFieldProps> = ({
  label,
  value,
  quickSwatches,
  modalSwatches,
  onChange,
  t,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [draftHex, setDraftHex] = useState(() => normalizeHex(value) || '#F8F5EE');
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(value));
  const [hexInput, setHexInput] = useState(() => normalizeHex(value) || '#F8F5EE');
  const [isCustomExpanded, setIsCustomExpanded] = useState(true);

  const svPadRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);

  const normalizedCurrent = useMemo(() => normalizeHex(value) || value.toUpperCase(), [value]);
  const isPresetMatch = quickSwatches.some((hex) => hex.toUpperCase() === normalizedCurrent);

  const openModal = () => {
    const startHex = normalizeHex(value) || '#F8F5EE';
    setDraftHex(startHex);
    setHsv(hexToHsv(startHex));
    setHexInput(startHex);
    setIsCustomExpanded(true);
    setIsOpen(true);
  };

  const closeModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const applyAndClose = useCallback(() => {
    onChange(draftHex);
    setIsOpen(false);
  }, [draftHex, onChange]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeModal]);

  const updateFromHsv = useCallback((nextHsv: HsvColor) => {
    setHsv(nextHsv);
    const nextHex = hsvToHex(nextHsv);
    setDraftHex(nextHex);
    setHexInput(nextHex);
  }, []);

  const updateSvFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const pad = svPadRef.current;
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const s = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const v = Math.max(0, Math.min(100, (1 - (clientY - rect.top) / rect.height) * 100));
      updateFromHsv({ h: hsv.h, s, v });
    },
    [hsv.h, updateFromHsv]
  );

  const updateHueFromPointer = useCallback(
    (clientX: number) => {
      const bar = hueBarRef.current;
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const h = ratio * 360;
      updateFromHsv({ h, s: hsv.s, v: hsv.v });
    },
    [hsv.s, hsv.v, updateFromHsv]
  );

  const handleHexFieldChange = (raw: string) => {
    setHexInput(raw);
    const valid = normalizeHex(raw);
    if (valid) {
      setDraftHex(valid);
      setHsv(hexToHsv(valid));
    }
  };

  const selectModalSwatch = (hex: string) => {
    const norm = normalizeHex(hex) || hex;
    setDraftHex(norm);
    setHsv(hexToHsv(norm));
    setHexInput(norm);
  };

  const pureHueHex = useMemo(() => hsvToHex({ h: hsv.h, s: 100, v: 100 }), [hsv.h]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500 dark:text-zinc-400">{label}</span>
        <button
          type="button"
          onClick={openModal}
          className="font-mono-tabular text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-white/10 hover:border-[#B8862D] dark:hover:border-[#D4A853] transition-colors"
          dir="ltr"
        >
          {normalizedCurrent}
        </button>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {quickSwatches.map((hex) => {
          const active = normalizedCurrent === hex.toUpperCase();
          const light = isLightHex(hex);
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onChange(hex)}
              aria-label={`${label}: ${hex}`}
              aria-pressed={active}
              className={`bayan-squash-press relative w-8 h-8 rounded-lg border flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
                active
                  ? 'border-[#B8862D] dark:border-[#D4A853] ring-2 ring-[#D4A853]/35 scale-105'
                  : 'border-slate-300 dark:border-white/20 hover:scale-105 hover:border-slate-400 dark:hover:border-white/40'
              }`}
              style={{ backgroundColor: hex }}
            >
              {active && (
                <Check
                  className={`w-3.5 h-3.5 stroke-[2.6] ${
                    light ? 'text-slate-900' : 'text-white'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={openModal}
          aria-label={`${t.selectColorTitle} — ${label}`}
          title={t.selectColorTitle}
          className={`bayan-squash-press relative w-8 h-8 rounded-lg p-[2px] flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
            !isPresetMatch
              ? 'ring-2 ring-[#D4A853]/50 scale-105'
              : 'hover:scale-105 opacity-90 hover:opacity-100'
          }`}
          style={{
            background:
              'conic-gradient(from 0deg, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #d946ef, #ef4444)',
          }}
        >
          <span
            className="w-full h-full rounded-[6px] border border-white/80 dark:border-[#0D0F14]/80 flex items-center justify-center"
            style={{ backgroundColor: !isPresetMatch ? normalizedCurrent : undefined }}
          >
            {isPresetMatch && (
              <span className="w-full h-full rounded-[6px] bg-white/90 dark:bg-[#161922]/90 flex items-center justify-center">
                <Palette
                  className="w-3.5 h-3.5 text-slate-700 dark:text-zinc-200"
                  aria-hidden="true"
                />
              </span>
            )}
          </span>
        </button>
      </div>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.selectColorTitle}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="bayan-dropdown-down w-full max-w-[336px] rounded-2xl bg-white dark:bg-[#1E2129] border border-slate-200 dark:border-white/12 shadow-2xl overflow-hidden text-slate-900 dark:text-zinc-100">
              {/* Header */}
              <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-slate-900 dark:text-white leading-tight">
                    {t.selectColorTitle}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                    {label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label={t.cancelBtn}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* 4x2 Curated Swatch Grid */}
              <div className="px-5 pb-4">
                <div className="grid grid-cols-4 gap-3">
                  {modalSwatches.slice(0, 8).map((hex) => {
                    const norm = normalizeHex(hex) || hex;
                    const selected = draftHex === norm;
                    const light = isLightHex(norm);
                    return (
                      <button
                        key={norm}
                        type="button"
                        onClick={() => selectModalSwatch(norm)}
                        aria-label={norm}
                        aria-pressed={selected}
                        className={`bayan-squash-press relative h-11 rounded-xl border transition-all duration-150 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
                          selected
                            ? 'border-[#C9963B] dark:border-[#D4A853] ring-2 ring-[#C9963B]/40 scale-[1.03]'
                            : 'border-slate-300/90 dark:border-white/20 hover:scale-[1.03] hover:border-slate-400 dark:hover:border-white/40'
                        }`}
                        style={{ backgroundColor: norm }}
                      >
                        {selected && (
                          <Check
                            className={`w-4 h-4 stroke-[2.6] ${
                              light ? 'text-slate-900' : 'text-white'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Expandable Smooth Custom HSV Picker */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isCustomExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-5 pb-4 space-y-3" dir="ltr">
                    {/* 2D Saturation & Value Pad */}
                    <div
                      ref={svPadRef}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        updateSvFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerMove={(e) => {
                        if (e.buttons !== 1) return;
                        updateSvFromPointer(e.clientX, e.clientY);
                      }}
                      className="relative h-32 w-full rounded-xl overflow-hidden cursor-crosshair select-none touch-none border border-black/10 dark:border-white/15"
                      style={{ backgroundColor: pureHueHex }}
                    >
                      <div
                        className="absolute inset-0"
                        style={{
                          background: 'linear-gradient(to right, #ffffff, rgba(255,255,255,0))',
                        }}
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.45)]"
                        style={{
                          left: `${hsv.s}%`,
                          top: `${100 - hsv.v}%`,
                          backgroundColor: draftHex,
                        }}
                      />
                    </div>

                    {/* Smooth Hue Slider */}
                    <div
                      ref={hueBarRef}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        updateHueFromPointer(e.clientX);
                      }}
                      onPointerMove={(e) => {
                        if (e.buttons !== 1) return;
                        updateHueFromPointer(e.clientX);
                      }}
                      className="relative h-3.5 w-full rounded-full cursor-pointer select-none touch-none border border-black/10 dark:border-white/15"
                      style={{
                        background:
                          'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
                        style={{
                          left: `${(hsv.h / 360) * 100}%`,
                          backgroundColor: pureHueHex,
                        }}
                      />
                    </div>

                    {/* Hex Input */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        HEX
                      </span>
                      <input
                        type="text"
                        value={hexInput}
                        maxLength={7}
                        onChange={(e) => handleHexFieldChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            applyAndClose();
                          }
                        }}
                        placeholder="#F8F5EE"
                        className="flex-1 rounded-lg bg-slate-100 dark:bg-[#14171F] border border-slate-200 dark:border-white/15 px-2.5 py-1.5 text-xs font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-[#C9963B] dark:focus:border-[#D4A853]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Customised Toggle & Chosen Colour Preview Row */}
              <div className="px-5 py-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#181B22]">
                <button
                  type="button"
                  onClick={() => setIsCustomExpanded((v) => !v)}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                    isCustomExpanded
                      ? 'text-[#B8862D] dark:text-[#D4A853]'
                      : 'text-sky-600 dark:text-sky-300 hover:text-sky-700 dark:hover:text-sky-200'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.customisedColorBtn}</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <div className="text-end leading-tight">
                    <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                      {t.chosenColorLabel}
                    </div>
                    <div
                      dir="ltr"
                      className="text-[10px] font-mono-tabular text-slate-400 dark:text-zinc-400"
                    >
                      {draftHex}
                    </div>
                  </div>
                  <div
                    className="w-9 h-9 rounded-xl border-2 border-slate-300 dark:border-white/30 shadow-inner transition-colors duration-150"
                    style={{ backgroundColor: draftHex }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Footer Actions: Cancel & Set */}
              <div className="px-5 py-3.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-end gap-2 bg-white dark:bg-[#1E2129]">
                <button
                  type="button"
                  onClick={closeModal}
                  className="bayan-squash-press px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={applyAndClose}
                  className="bayan-cta-anticipation px-5 py-2 rounded-xl text-xs font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] shadow-sm transition-colors"
                >
                  {t.setColorBtn}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
