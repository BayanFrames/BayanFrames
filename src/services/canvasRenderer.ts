import { QuranSlide, StudioProject, VideoFormat } from '../../types';
import { formatCitationLabel, isBismillahOnlyText, toArabicIndicDigits } from '../data/quranLibrary';

export interface RenderFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  project: StudioProject;
  timeSec: number;
  totalDurationSec: number;
  bgImage: HTMLImageElement | null;
  bgVideo: HTMLVideoElement | null;
  bgPosterImage?: HTMLImageElement | null;
  watermarkImage?: HTMLImageElement | null;
  showSafeZone?: boolean;
  safeZoneType?: VideoFormat['safeZone'];
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

let bayanBadgeOffscreen: HTMLCanvasElement | null = null;

function renderBayanEmblemOffscreen(sizePx: number, isBright: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!bayanBadgeOffscreen) {
    bayanBadgeOffscreen = document.createElement('canvas');
  }
  const isMobileLike =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const supersample = isMobileLike ? 2 : 3;
  const targetPx = Math.max(64, Math.round(sizePx * supersample));
  if (bayanBadgeOffscreen.width !== targetPx || bayanBadgeOffscreen.height !== targetPx) {
    bayanBadgeOffscreen.width = targetPx;
    bayanBadgeOffscreen.height = targetPx;
  }
  const octx = bayanBadgeOffscreen.getContext('2d');
  if (!octx) return null;

  octx.clearRect(0, 0, targetPx, targetPx);
  octx.save();

  // 1. Crisp rounded-square tile rendered at 100% internal opacity so layers never bleed through
  const strokeW = Math.max(2, targetPx * 0.025);
  const inset = strokeW / 2;
  const tileSize = targetPx - strokeW;
  const emblemRadius = tileSize * 0.22;

  octx.beginPath();
  octx.roundRect(inset, inset, tileSize, tileSize, emblemRadius);
  octx.fillStyle = isBright ? 'rgba(248, 249, 253, 0.84)' : 'rgba(17, 21, 32, 0.82)';
  octx.fill();
  octx.lineWidth = strokeW;
  octx.strokeStyle = isBright ? 'rgba(217, 223, 236, 0.88)' : 'rgba(212, 168, 83, 0.45)';
  octx.stroke();

  // 2. Inner 86% emblem (120x120 viewBox matching BrandLogo.tsx exactly)
  const innerPad = targetPx * 0.07;
  const u = (targetPx - innerPad * 2) / 120;
  octx.translate(innerPad, innerPad);
  octx.scale(u, u);

  // Two horizontal rounded capsules
  octx.strokeStyle = isBright ? '#1A1C28' : '#F2F2F4';
  octx.lineWidth = 9.5;
  octx.beginPath();
  octx.roundRect(20.75, 23.9, 78.5, 27.8, 13.9);
  octx.stroke();
  octx.beginPath();
  octx.roundRect(20.75, 68.3, 78.5, 27.8, 13.9);
  octx.stroke();

  // Top-right gold circle (r=14.7 matches BrandLogo's 32px-box r=14.7 -> crisp bold toggle dot)
  octx.fillStyle = isBright ? '#C9953F' : '#D8AE5A';
  octx.beginPath();
  octx.arc(85.35, 37.8, 14.7, 0, Math.PI * 2);
  octx.fill();

  // Bottom 8-point Rub el Hizb octagram centered at (60, 82.2)
  octx.save();
  octx.translate(60, 82.2);
  octx.beginPath();
  octx.moveTo(0, -17.45);
  octx.lineTo(5.11, -12.34);
  octx.lineTo(12.34, -12.34);
  octx.lineTo(12.34, -5.11);
  octx.lineTo(17.45, 0);
  octx.lineTo(12.34, 5.11);
  octx.lineTo(12.34, 12.34);
  octx.lineTo(5.11, 12.34);
  octx.lineTo(0, 17.45);
  octx.lineTo(-5.11, 12.34);
  octx.lineTo(-12.34, 12.34);
  octx.lineTo(-12.34, 5.11);
  octx.lineTo(-17.45, 0);
  octx.lineTo(-12.34, -5.11);
  octx.lineTo(-12.34, -12.34);
  octx.lineTo(-5.11, -12.34);
  octx.closePath();
  octx.moveTo(5.95, 0);
  octx.arc(0, 0, 5.95, 0, Math.PI * 2, true);
  octx.fill('evenodd');
  octx.restore();

  octx.restore();
  return bayanBadgeOffscreen;
}

function resolveArabicFontWeight(_fontFamily: string): number {
  return 400;
}

export function resolveCitationFontSpec(
  typography: Pick<StudioProject['typography'], 'arabicFont' | 'translationFont'>,
  citationFormat: StudioProject['typography']['referenceFormat'],
  hasRtlScriptInLabel: boolean
): { fontFamily: string; fontWeight: number } {
  if (citationFormat === 'arabic') {
    return {
      fontFamily: `"${typography.arabicFont}", "Noto Naskh Arabic", "Amiri", "Plus Jakarta Sans", sans-serif`,
      fontWeight: resolveArabicFontWeight(typography.arabicFont),
    };
  }
  if (hasRtlScriptInLabel) {
    return {
      fontFamily: `"${typography.translationFont}", "${typography.arabicFont}", "Noto Naskh Arabic", "Amiri", "Plus Jakarta Sans", sans-serif`,
      fontWeight: 600,
    };
  }
  return {
    fontFamily: `"${typography.translationFont}", "Plus Jakarta Sans", sans-serif`,
    fontWeight: 600,
  };
}

const LIGHT_DESIGN_IDS = new Set<StudioProject['background']['designId']>([
  'archival-parchment',
  'dawn-alabaster',
  'silk-calligraphy-ivory',
  'parchment-emerald',
  'pearl-marble-veins',
]);

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  isRtl: boolean
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLine = words[0] || '';

    for (let i = 1; i < words.length; i++) {
      const testLine = `${currentLine} ${words[i]}`;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = words[i];
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);
  }

  // Ensure direction context doesn't break anything when measuring
  void isRtl;
  return lines;
}

export function drawProceduralDesign(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  designId: StudioProject['background']['designId'],
  timeSec: number,
  isThumbnail = false
) {
  const minDim = Math.min(width, height);
  const cx = width / 2;
  const cy = height / 2;
  const thumbStrokeBoost = isThumbnail ? 4.2 : 1;
  const thumbAlphaBoost = isThumbnail ? 2.4 : 1;

  if (designId === 'geometric-khatam') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#071510');
    grad.addColorStop(0.5, '#0C2119');
    grad.addColorStop(1, '#06100D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle rotating 8-fold Islamic geometric lattice
    ctx.save();
    ctx.translate(cx, cy);
    const angle = timeSec * 0.035;
    ctx.strokeStyle = `rgba(212, 168, 83, ${Math.min(0.65, 0.12 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.2, minDim * 0.0018 * thumbStrokeBoost);

    const rings = [0.22, 0.36, 0.52, 0.7];
    rings.forEach((rFrac, idx) => {
      const r = minDim * rFrac;
      const rot = angle * (idx % 2 === 0 ? 1 : -0.7);
      ctx.save();
      ctx.rotate(rot);

      // Two overlapping squares forming an 8-point Khatam star
      for (let s = 0; s < 2; s++) {
        ctx.save();
        ctx.rotate((s * Math.PI) / 4);
        const side = r * Math.SQRT2;
        ctx.strokeRect(-side / 2, -side / 2, side, side);
        ctx.restore();
      }

      // Outer subtle circle
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(212, 168, 83, ${Math.min(0.42, 0.06 * thumbAlphaBoost).toFixed(2)})`;
      ctx.stroke();
      ctx.strokeStyle = `rgba(212, 168, 83, ${Math.min(0.65, 0.12 * thumbAlphaBoost).toFixed(2)})`;

      ctx.restore();
    });
    ctx.restore();
  } else if (designId === 'celestial-dusk') {
    ctx.fillStyle = isThumbnail ? '#11162B' : '#0A0D18';
    ctx.fillRect(0, 0, width, height);

    const drift1X = cx + Math.sin(timeSec * 0.25) * width * 0.18;
    const drift1Y = cy * 0.75 + Math.cos(timeSec * 0.2) * height * 0.12;
    const r1 = minDim * 0.85;
    const g1 = ctx.createRadialGradient(drift1X, drift1Y, 0, drift1X, drift1Y, r1);
    g1.addColorStop(0, isThumbnail ? 'rgba(224, 152, 74, 0.72)' : 'rgba(180, 118, 52, 0.36)');
    g1.addColorStop(0.55, isThumbnail ? 'rgba(98, 68, 134, 0.45)' : 'rgba(66, 48, 88, 0.22)');
    g1.addColorStop(1, 'rgba(10, 13, 24, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const drift2X = cx - Math.cos(timeSec * 0.22) * width * 0.2;
    const drift2Y = cy * 1.25 + Math.sin(timeSec * 0.18) * height * 0.1;
    const r2 = minDim * 0.75;
    const g2 = ctx.createRadialGradient(drift2X, drift2Y, 0, drift2X, drift2Y, r2);
    g2.addColorStop(0, isThumbnail ? 'rgba(62, 118, 198, 0.65)' : 'rgba(32, 68, 118, 0.35)');
    g2.addColorStop(1, 'rgba(10, 13, 24, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);
  } else if (designId === 'archival-parchment') {
    const grad = ctx.createRadialGradient(cx, cy, minDim * 0.1, cx, cy, Math.max(width, height) * 0.85);
    grad.addColorStop(0, '#F3EDE0');
    grad.addColorStop(0.7, '#E8DFCC');
    grad.addColorStop(1, '#DACDB3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle archival manuscript grid lines
    ctx.strokeStyle = isThumbnail ? 'rgba(140, 104, 38, 0.42)' : 'rgba(120, 96, 52, 0.07)';
    ctx.lineWidth = Math.max(1, minDim * 0.0012 * thumbStrokeBoost);
    const inset = minDim * (isThumbnail ? 0.11 : 0.055);
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  } else if (designId === 'lantern-dust') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#07090F');
    grad.addColorStop(0.6, '#0F1522');
    grad.addColorStop(1, '#181E2B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Deterministic gentle ascending motes
    const moteCount = 34;
    for (let i = 0; i < moteCount; i++) {
      const seed = i * 137.508;
      const xNorm = ((Math.sin(seed) * 0.5 + 0.5) + Math.sin(timeSec * 0.2 + i) * 0.015);
      const speed = 0.025 + (i % 5) * 0.008;
      const yNorm = 1 - (((i * 0.07 + timeSec * speed) % 1.15) - 0.075);
      const radius = minDim * (0.002 + (i % 4) * 0.0013) * (isThumbnail ? 2.4 : 1);
      const alpha = Math.min(0.95, (0.15 + 0.35 * (0.5 + 0.5 * Math.sin(timeSec * 1.1 + i))) * thumbAlphaBoost);

      const px = xNorm * width;
      const py = yNorm * height;
      const mg = ctx.createRadialGradient(px, py, 0, px, py, radius * 4);
      mg.addColorStop(0, `rgba(228, 183, 107, ${alpha})`);
      mg.addColorStop(1, 'rgba(228, 183, 107, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(px, py, radius * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (designId === 'arabesque-wave') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#051116');
    grad.addColorStop(0.5, '#0C242C');
    grad.addColorStop(1, '#040C10');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    const waveCount = 7;
    for (let w = 0; w < waveCount; w++) {
      const yBase = height * (0.18 + w * 0.11);
      const amp = minDim * (0.032 + (w % 3) * 0.012);
      const phase = timeSec * (0.28 + w * 0.035) + w * 0.9;
      ctx.beginPath();
      const steps = 42;
      for (let s = 0; s <= steps; s++) {
        const x = (s / steps) * width;
        const y =
          yBase +
          Math.sin((s / steps) * Math.PI * 3 + phase) * amp +
          Math.cos((s / steps) * Math.PI * 1.5 - phase * 0.6) * amp * 0.45;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        w % 2 === 0
          ? `rgba(212, 168, 83, ${Math.min(0.75, 0.16 * thumbAlphaBoost).toFixed(2)})`
          : `rgba(125, 211, 252, ${Math.min(0.55, 0.09 * thumbAlphaBoost).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.2, minDim * 0.0022 * thumbStrokeBoost);
      ctx.stroke();
    }
    ctx.restore();
  } else if (designId === 'starfield-zenith') {
    const grad = ctx.createRadialGradient(cx, cy * 0.4, 0, cx, cy, Math.max(width, height) * 0.95);
    grad.addColorStop(0, isThumbnail ? '#1C326B' : '#122044');
    grad.addColorStop(0.55, '#080F24');
    grad.addColorStop(1, '#040711');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 0.015);
    const span = Math.max(width, height) * 1.4;
    for (let i = 0; i < 64; i++) {
      const s1 = Math.sin(i * 19.37 + 1.1);
      const s2 = Math.cos(i * 43.13 + 2.7);
      const sx = s1 * span * 0.48;
      const sy = s2 * span * 0.48;
      const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(timeSec * (0.9 + (i % 5) * 0.3) + i));
      const r = minDim * (0.0014 + (i % 4) * 0.0007) * (isThumbnail ? 3.2 : 1);
      ctx.fillStyle =
        i % 7 === 0
          ? `rgba(228, 183, 107, ${(Math.min(1, twinkle * 0.95)).toFixed(2)})`
          : `rgba(241, 245, 249, ${(Math.min(1, twinkle * 0.85)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (designId === 'mihrab-light') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#172820');
    grad.addColorStop(0.45, '#0D1914');
    grad.addColorStop(1, '#060B09');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Soft breathing sanctuary ray from top center
    const pulse = (0.26 + 0.08 * Math.sin(timeSec * 0.65)) * (isThumbnail ? 2.1 : 1);
    const beam = ctx.createRadialGradient(cx, height * 0.06, 0, cx, height * 0.38, Math.max(width, height) * 0.78);
    beam.addColorStop(0, `rgba(226, 180, 90, ${Math.min(0.85, pulse).toFixed(2)})`);
    beam.addColorStop(0.5, isThumbnail ? 'rgba(212, 168, 83, 0.24)' : 'rgba(212, 168, 83, 0.08)');
    beam.addColorStop(1, 'rgba(8, 14, 11, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, width, height);

    // Subtle concentric sanctuary arch outlines
    ctx.save();
    ctx.strokeStyle = `rgba(226, 180, 90, ${Math.min(0.75, 0.14 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.2, minDim * 0.0018 * thumbStrokeBoost);
    for (let k = 0; k < 3; k++) {
      const wFrac = 0.56 + k * 0.14;
      const archW = width * wFrac;
      const archX = (width - archW) / 2;
      const archTop = height * (0.14 - k * 0.04);
      ctx.beginPath();
      ctx.moveTo(archX, height * 0.92);
      ctx.lineTo(archX, archTop + archW * 0.35);
      ctx.quadraticCurveTo(cx, archTop - archW * 0.12, archX + archW, archTop + archW * 0.35);
      ctx.lineTo(archX + archW, height * 0.92);
      ctx.stroke();
    }
    ctx.restore();
  } else if (designId === 'dawn-alabaster') {
    const grad = ctx.createRadialGradient(cx * 0.9, cy * 0.65, minDim * 0.08, cx, cy, Math.max(width, height) * 0.9);
    grad.addColorStop(0, '#FFFDF8');
    grad.addColorStop(0.55, '#F4EDE0');
    grad.addColorStop(1, '#E6D9C0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Gentle sunlit silk sweep
    const sweep = ((timeSec * 0.06) % 1.4 - 0.2) * width;
    const beam = ctx.createLinearGradient(sweep - width * 0.35, 0, sweep + width * 0.35, height);
    beam.addColorStop(0, 'rgba(255, 255, 255, 0)');
    beam.addColorStop(0.5, isThumbnail ? 'rgba(212, 168, 83, 0.38)' : 'rgba(212, 168, 83, 0.12)');
    beam.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = isThumbnail ? 'rgba(140, 104, 38, 0.42)' : 'rgba(140, 104, 38, 0.1)';
    ctx.lineWidth = Math.max(1, minDim * 0.0014 * thumbStrokeBoost);
    const inset = minDim * (isThumbnail ? 0.1 : 0.05);
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  } else if (designId === 'emerald-girih') {
    const grad = ctx.createRadialGradient(cx, cy, minDim * 0.05, cx, cy, Math.max(width, height) * 0.9);
    grad.addColorStop(0, isThumbnail ? '#144D38' : '#0E3325');
    grad.addColorStop(0.6, '#071E16');
    grad.addColorStop(1, '#04100C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = `rgba(212, 168, 83, ${Math.min(0.75, 0.14 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.1, minDim * 0.0016 * thumbStrokeBoost);
    [0.24, 0.44, 0.68].forEach((frac, ringIdx) => {
      const r = minDim * frac;
      ctx.save();
      ctx.rotate(timeSec * 0.025 * (ringIdx % 2 === 0 ? 1 : -0.8));
      const sides = 10;
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * 0.72;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  } else if (designId === 'crescent-eclipse') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#050712');
    grad.addColorStop(0.55, isThumbnail ? '#101836' : '#0B1024');
    grad.addColorStop(1, '#12182B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const glowY = height * (isThumbnail ? 0.46 : 0.28) + Math.sin(timeSec * 0.35) * minDim * 0.015;
    const halo = ctx.createRadialGradient(cx, glowY, minDim * 0.06, cx, glowY, minDim * 0.55);
    halo.addColorStop(0, isThumbnail ? 'rgba(228, 183, 107, 0.58)' : 'rgba(228, 183, 107, 0.28)');
    halo.addColorStop(0.45, isThumbnail ? 'rgba(212, 168, 83, 0.22)' : 'rgba(212, 168, 83, 0.08)');
    halo.addColorStop(1, 'rgba(5, 7, 18, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.strokeStyle = `rgba(228, 183, 107, ${Math.min(0.95, 0.24 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.4, minDim * 0.002 * thumbStrokeBoost);
    ctx.beginPath();
    ctx.arc(cx, glowY, minDim * (isThumbnail ? 0.28 : 0.16), 0.3, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
  } else if (designId === 'silk-calligraphy-ivory') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#FCF9F2');
    grad.addColorStop(0.5, '#F3ECDC');
    grad.addColorStop(1, '#E8DEC7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const drift = Math.sin(timeSec * 0.22) * width * 0.12;
    const wash = ctx.createRadialGradient(cx + drift, cy * 0.85, 0, cx + drift, cy * 0.85, Math.max(width, height) * 0.7);
    wash.addColorStop(0, isThumbnail ? 'rgba(212, 168, 83, 0.32)' : 'rgba(212, 168, 83, 0.11)');
    wash.addColorStop(1, 'rgba(243, 236, 220, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = isThumbnail ? 'rgba(140, 104, 38, 0.45)' : 'rgba(140, 104, 38, 0.16)';
    ctx.lineWidth = Math.max(1, minDim * 0.0014 * thumbStrokeBoost);
    const i1 = minDim * (isThumbnail ? 0.09 : 0.045);
    const i2 = minDim * (isThumbnail ? 0.16 : 0.062);
    ctx.strokeRect(i1, i1, width - i1 * 2, height - i1 * 2);
    ctx.strokeRect(i2, i2, width - i2 * 2, height - i2 * 2);
  } else if (designId === 'andalusian-muqarnas') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, isThumbnail ? '#2E131E' : '#1B0C12');
    grad.addColorStop(0.55, '#12080D');
    grad.addColorStop(1, '#090407');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.strokeStyle = `rgba(226, 180, 90, ${Math.min(0.68, 0.11 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1, minDim * 0.0014 * thumbStrokeBoost);
    const cols = isThumbnail ? 4 : 6;
    const rows = isThumbnail ? 5 : 8;
    const cellW = width / cols;
    const cellH = height / rows;
    const offset = Math.sin(timeSec * 0.3) * minDim * 0.01;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cellW + (r % 2 === 0 ? 0 : cellW * 0.5);
        const y = r * cellH + offset;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cellW * 0.5, y + cellH * 0.65);
        ctx.lineTo(x + cellW, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (designId === 'rain-on-obsidian') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#0C1017');
    grad.addColorStop(1, isThumbnail ? '#1C2838' : '#151C26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 42; i++) {
      const rx = ((Math.sin(i * 78.233) * 0.5 + 0.5) * width);
      const speed = 0.25 + (i % 5) * 0.07;
      const ry = ((i * 0.13 + timeSec * speed) % 1.2 - 0.1) * height;
      const len = minDim * (0.04 + (i % 4) * 0.02) * (isThumbnail ? 2.2 : 1);
      ctx.strokeStyle = `rgba(148, 197, 255, ${(Math.min(0.8, (0.08 + (i % 3) * 0.04) * thumbAlphaBoost)).toFixed(2)})`;
      ctx.lineWidth = Math.max(1, minDim * 0.0014 * thumbStrokeBoost);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.12, ry + len);
      ctx.stroke();
    }
    ctx.restore();
  } else if (designId === 'sapphire-aurora') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#050A18');
    grad.addColorStop(0.55, isThumbnail ? '#0E294C' : '#09182E');
    grad.addColorStop(1, '#040812');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    for (let b = 0; b < 3; b++) {
      const yMid = height * (0.28 + b * 0.18) + Math.sin(timeSec * 0.35 + b) * height * 0.05;
      const ag = ctx.createLinearGradient(0, yMid - height * 0.18, width, yMid + height * 0.18);
      ag.addColorStop(0, 'rgba(16, 185, 129, 0)');
      ag.addColorStop(
        0.45,
        b === 1
          ? isThumbnail
            ? 'rgba(212, 168, 83, 0.45)'
            : 'rgba(212, 168, 83, 0.13)'
          : isThumbnail
          ? 'rgba(52, 211, 153, 0.48)'
          : 'rgba(52, 211, 153, 0.16)'
      );
      ag.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = ag;
      ctx.fillRect(0, yMid - height * 0.2, width, height * 0.4);
    }
  } else if (designId === 'sandstone-dunes') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, isThumbnail ? '#4A2C1B' : '#2B1B12');
    grad.addColorStop(0.5, '#1D120C');
    grad.addColorStop(1, '#0F0906');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const layers = [
      { y: 0.48, color: isThumbnail ? 'rgba(224, 158, 92, 0.45)' : 'rgba(196, 134, 72, 0.14)', amp: 0.045, spd: 0.18 },
      { y: 0.62, color: isThumbnail ? 'rgba(196, 124, 64, 0.52)' : 'rgba(166, 104, 52, 0.18)', amp: 0.055, spd: -0.14 },
      { y: 0.78, color: isThumbnail ? 'rgba(148, 88, 42, 0.65)' : 'rgba(118, 70, 34, 0.24)', amp: 0.04, spd: 0.12 },
    ];
    layers.forEach((layer, idx) => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += Math.max(8, Math.round(width / 28))) {
        const y =
          height * layer.y +
          Math.sin((x / width) * Math.PI * 2.2 + timeSec * layer.spd + idx) * height * layer.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();
    });
  } else if (designId === 'jade-courtyard-tile') {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.9);
    grad.addColorStop(0, isThumbnail ? '#12544F' : '#0D3B38');
    grad.addColorStop(0.55, '#072423');
    grad.addColorStop(1, '#041414');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 0.02);
    ctx.strokeStyle = `rgba(167, 243, 208, ${Math.min(0.65, 0.12 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.1, minDim * 0.0015 * thumbStrokeBoost);
    for (let k = 0; k < 12; k++) {
      ctx.rotate(Math.PI / 6);
      ctx.strokeRect(-minDim * 0.28, -minDim * 0.28, minDim * 0.56, minDim * 0.56);
    }
    ctx.restore();
  } else if (designId === 'amber-sunbeams') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, isThumbnail ? '#2F1F10' : '#1D140B');
    grad.addColorStop(0.55, '#120C07');
    grad.addColorStop(1, '#090604');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    for (let s = 0; s < 4; s++) {
      const offset = Math.sin(timeSec * 0.22 + s * 1.4) * width * 0.14;
      const xStart = width * (0.15 + s * 0.22) + offset;
      const beam = ctx.createLinearGradient(xStart, 0, xStart + width * 0.2, height);
      beam.addColorStop(0, isThumbnail ? 'rgba(226, 180, 90, 0.52)' : 'rgba(226, 180, 90, 0.14)');
      beam.addColorStop(0.6, isThumbnail ? 'rgba(212, 168, 83, 0.22)' : 'rgba(212, 168, 83, 0.05)');
      beam.addColorStop(1, 'rgba(18, 12, 7, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(xStart - width * 0.08, 0);
      ctx.lineTo(xStart + width * 0.1, 0);
      ctx.lineTo(xStart + width * 0.34, height);
      ctx.lineTo(xStart + width * 0.08, height);
      ctx.closePath();
      ctx.fill();
    }
  } else if (designId === 'moonlit-ripples') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#070E1F');
    grad.addColorStop(1, isThumbnail ? '#162D54' : '#0E1C36');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    for (let r = 0; r < 6; r++) {
      const prog = ((timeSec * 0.12 + r / 6) % 1);
      const rad = minDim * (0.08 + prog * 0.65);
      const alpha = Math.min(0.85, (1 - prog) * 0.22 * thumbAlphaBoost);
      ctx.strokeStyle = `rgba(186, 214, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, minDim * 0.002 * thumbStrokeBoost);
      ctx.beginPath();
      ctx.ellipse(cx, cy * 1.05, rad * 1.15, rad * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (designId === 'parchment-emerald') {
    const grad = ctx.createRadialGradient(cx, cy, minDim * 0.1, cx, cy, Math.max(width, height) * 0.85);
    grad.addColorStop(0, '#F2F6F1');
    grad.addColorStop(0.65, '#E4ECE2');
    grad.addColorStop(1, '#D2DFCF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = isThumbnail ? 'rgba(22, 101, 52, 0.45)' : 'rgba(22, 101, 52, 0.11)';
    ctx.lineWidth = Math.max(1, minDim * 0.0014 * thumbStrokeBoost);
    const inset = minDim * (isThumbnail ? 0.12 : 0.052);
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  } else if (designId === 'velvet-crimson-gold') {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.85);
    grad.addColorStop(0, isThumbnail ? '#4A1526' : '#2B0C16');
    grad.addColorStop(0.6, '#18070D');
    grad.addColorStop(1, '#0C0307');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 0.02);
    ctx.strokeStyle = `rgba(228, 183, 107, ${Math.min(0.7, 0.14 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.1, minDim * 0.0016 * thumbStrokeBoost);
    for (let p = 0; p < 12; p++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.ellipse(minDim * 0.22, 0, minDim * 0.18, minDim * 0.07, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (designId === 'misty-mountains-ink') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, isThumbnail ? '#2B3647' : '#1B222D');
    grad.addColorStop(0.55, '#121821');
    grad.addColorStop(1, '#090C12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    [0.54, 0.67, 0.8].forEach((level, idx) => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      const drift = Math.sin(timeSec * 0.12 + idx) * width * 0.04;
      for (let x = 0; x <= width; x += Math.max(8, Math.round(width / 24))) {
        const ridge =
          Math.sin(((x + drift) / width) * Math.PI * (2 + idx) + idx * 1.4) * height * 0.06 +
          Math.cos(((x - drift) / width) * Math.PI * 4.5) * height * 0.025;
        ctx.lineTo(x, height * level + ridge);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle =
        idx === 0
          ? isThumbnail
            ? 'rgba(186, 200, 220, 0.32)'
            : 'rgba(148, 163, 184, 0.10)'
          : idx === 1
          ? isThumbnail
            ? 'rgba(148, 163, 184, 0.42)'
            : 'rgba(100, 116, 139, 0.16)'
          : 'rgba(15, 23, 42, 0.65)';
      ctx.fill();
    });
  } else if (designId === 'golden-astrolabe') {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.88);
    grad.addColorStop(0, isThumbnail ? '#18243F' : '#101829');
    grad.addColorStop(0.6, '#090E1A');
    grad.addColorStop(1, '#04070E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = `rgba(212, 168, 83, ${Math.min(0.8, 0.16 * thumbAlphaBoost).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.1, minDim * 0.0015 * thumbStrokeBoost);
    [0.2, 0.34, 0.48, 0.62].forEach((rf, i) => {
      ctx.save();
      ctx.rotate(timeSec * 0.03 * (i % 2 === 0 ? 1 : -1));
      ctx.beginPath();
      ctx.arc(0, 0, minDim * rf, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.restore();
    });
    ctx.beginPath();
    ctx.moveTo(-minDim * 0.5, 0);
    ctx.lineTo(minDim * 0.5, 0);
    ctx.moveTo(0, -minDim * 0.5);
    ctx.lineTo(0, minDim * 0.5);
    ctx.strokeStyle = `rgba(212, 168, 83, ${Math.min(0.45, 0.08 * thumbAlphaBoost).toFixed(2)})`;
    ctx.stroke();
    ctx.restore();
  } else if (designId === 'pearl-marble-veins') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#FAFAFA');
    grad.addColorStop(0.5, '#F1F0EC');
    grad.addColorStop(1, '#E5E2DA');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      const y0 = height * (0.15 + v * 0.18);
      for (let x = 0; x <= width; x += Math.max(8, Math.round(width / 24))) {
        const y =
          y0 +
          Math.sin((x / width) * Math.PI * 2.4 + timeSec * 0.15 + v) * height * 0.045;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        v % 2 === 0
          ? isThumbnail
            ? 'rgba(180, 134, 45, 0.48)'
            : 'rgba(180, 134, 45, 0.14)'
          : isThumbnail
          ? 'rgba(100, 116, 139, 0.32)'
          : 'rgba(100, 116, 139, 0.09)';
      ctx.lineWidth = Math.max(1, minDim * 0.0018 * thumbStrokeBoost);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // obsidian-sheen
    const baseGrad = ctx.createLinearGradient(0, 0, width, height);
    baseGrad.addColorStop(0, '#0C0E14');
    baseGrad.addColorStop(0.5, isThumbnail ? '#181D29' : '#090A0E');
    baseGrad.addColorStop(1, '#08090D');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);

    const sweepX = ((timeSec * 0.08) % 1.4 - 0.2) * width;
    const g = ctx.createLinearGradient(sweepX - width * 0.4, 0, sweepX + width * 0.4, height);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, isThumbnail ? 'rgba(212,168,83,0.34)' : 'rgba(212,168,83,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
}

const LAST_VIDEO_FRAME_CACHE = new WeakMap<
  HTMLVideoElement,
  { canvas: HTMLCanvasElement; capturedAt: number }
>();

function cacheVideoFrame(video: HTMLVideoElement): HTMLCanvasElement | null {
  if (!video.videoWidth || !video.videoHeight || video.readyState < 2) return null;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const existing = LAST_VIDEO_FRAME_CACHE.get(video);
  // Capture first frame immediately and refresh near loop edges / every ~220ms
  const nearLoopEdge =
    Number.isFinite(video.duration) &&
    video.duration > 0.4 &&
    (video.currentTime < 0.25 || video.currentTime > video.duration - 0.35);
  if (existing && !nearLoopEdge && now - existing.capturedAt < 220) {
    return existing.canvas;
  }
  const cacheCanvas = existing?.canvas || document.createElement('canvas');
  if (cacheCanvas.width !== video.videoWidth || cacheCanvas.height !== video.videoHeight) {
    cacheCanvas.width = video.videoWidth;
    cacheCanvas.height = video.videoHeight;
  }
  const cctx = cacheCanvas.getContext('2d');
  if (cctx) {
    cctx.drawImage(video, 0, 0, cacheCanvas.width, cacheCanvas.height);
    LAST_VIDEO_FRAME_CACHE.set(video, { canvas: cacheCanvas, capturedAt: now });
    return cacheCanvas;
  }
  return existing?.canvas ?? null;
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  mediaW: number,
  mediaH: number,
  canvasW: number,
  canvasH: number,
  motion: StudioProject['background']['motion'],
  progress: number,
  blurPx: number
) {
  if (!mediaW || !mediaH) return;

  const scaleToCover = Math.max(canvasW / mediaW, canvasH / mediaH);
  let zoom = 1;
  let panX = 0;
  let panY = 0;

  if (motion === 'zoom-in') {
    zoom = 1 + progress * 0.12;
  } else if (motion === 'zoom-out') {
    zoom = 1.12 - progress * 0.12;
  } else if (motion === 'drift') {
    zoom = 1.1;
    panX = (progress - 0.5) * canvasW * 0.06;
    panY = Math.sin(progress * Math.PI) * canvasH * 0.025;
  }

  const drawW = mediaW * scaleToCover * zoom;
  const drawH = mediaH * scaleToCover * zoom;
  const dx = (canvasW - drawW) / 2 + panX;
  const dy = (canvasH - drawH) / 2 + panY;

  ctx.save();
  if (blurPx > 0) {
    // Scale blur proportionally to canvas size
    const scaledBlur = blurPx * (Math.min(canvasW, canvasH) / 1080);
    ctx.filter = `blur(${scaledBlur.toFixed(1)}px)`;
    // Expand slightly to avoid dark blurred edges
    const pad = scaledBlur * 2;
    ctx.drawImage(media, dx - pad, dy - pad, drawW + pad * 2, drawH + pad * 2);
  } else {
    ctx.drawImage(media, dx, dy, drawW, drawH);
  }
  ctx.restore();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accentColor: string
) {
  const minDim = Math.min(width, height);
  const margin = minDim * 0.055;
  const arm = minDim * 0.05;

  ctx.save();
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.5, minDim * 0.0022);

  // Top-left
  ctx.beginPath();
  ctx.moveTo(margin, margin + arm);
  ctx.lineTo(margin, margin);
  ctx.lineTo(margin + arm, margin);
  ctx.stroke();

  // Top-right
  ctx.beginPath();
  ctx.moveTo(width - margin - arm, margin);
  ctx.lineTo(width - margin, margin);
  ctx.lineTo(width - margin, margin + arm);
  ctx.stroke();

  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(margin, height - margin - arm);
  ctx.lineTo(margin, height - margin);
  ctx.lineTo(margin + arm, height - margin);
  ctx.stroke();

  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(width - margin - arm, height - margin);
  ctx.lineTo(width - margin, height - margin);
  ctx.lineTo(width - margin, height - margin - arm);
  ctx.stroke();

  ctx.restore();
}

function drawSafeZoneGuide(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  safeZone: VideoFormat['safeZone']
) {
  if (!safeZone || safeZone === 'none') return;

  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = Math.max(1.5, Math.min(width, height) * 0.002);
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.7)';

  if (safeZone === 'vertical-social') {
    // Top bar & bottom caption/action zone + right icon column for TikTok / Reels / YT Shorts
    const topMargin = height * 0.11;
    const bottomMargin = height * 0.22;
    const sideMargin = width * 0.06;
    const rightActionMargin = width * 0.15;

    ctx.strokeRect(
      sideMargin,
      topMargin,
      width - sideMargin - rightActionMargin,
      height - topMargin - bottomMargin
    );

    // Subtle shaded forbidden zones
    ctx.fillStyle = 'rgba(212, 168, 83, 0.08)';
    ctx.fillRect(0, height - bottomMargin, width, bottomMargin);
    ctx.fillRect(width - rightActionMargin, topMargin, rightActionMargin, height - topMargin - bottomMargin);
  } else {
    const padX = width * 0.07;
    const padY = height * 0.08;
    ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);
  }

  ctx.restore();
}

export function getActiveSlideAtTime(
  slides: QuranSlide[],
  timeSec: number
): {
  slide: QuranSlide | null;
  slideIndex: number;
  slideElapsed: number;
  slideDuration: number;
} {
  if (!slides.length) {
    return { slide: null, slideIndex: -1, slideElapsed: 0, slideDuration: 1 };
  }
  let acc = 0;
  for (let i = 0; i < slides.length; i++) {
    const dur = Math.max(0.5, slides[i].durationSec || 5);
    if (timeSec < acc + dur || i === slides.length - 1) {
      return {
        slide: slides[i],
        slideIndex: i,
        slideElapsed: Math.max(0, Math.min(dur, timeSec - acc)),
        slideDuration: dur,
      };
    }
    acc += dur;
  }
  const last = slides[slides.length - 1];
  return {
    slide: last,
    slideIndex: slides.length - 1,
    slideElapsed: last.durationSec,
    slideDuration: last.durationSec,
  };
}

export function getTotalDuration(slides: QuranSlide[]): number {
  if (!slides.length) return 5;
  return slides.reduce((sum, s) => sum + Math.max(0.5, s.durationSec || 5), 0);
}

export function renderStudioFrame(opts: RenderFrameOptions) {
  const {
    ctx,
    width,
    height,
    project,
    timeSec,
    totalDurationSec,
    bgImage,
    bgVideo,
    bgPosterImage,
    watermarkImage,
    showSafeZone,
    safeZoneType,
  } = opts;
  const minDim = Math.min(width, height);
  const progress = totalDurationSec > 0 ? Math.max(0, Math.min(1, timeSec / totalDurationSec)) : 0;

  ctx.clearRect(0, 0, width, height);

  // 1. Background layer
  if ((project.background.kind === 'photo' || project.background.kind === 'custom-image') && bgImage && bgImage.naturalWidth > 0) {
    drawCoverMedia(
      ctx,
      bgImage,
      bgImage.naturalWidth,
      bgImage.naturalHeight,
      width,
      height,
      project.background.motion,
      progress,
      project.background.blurPx
    );
  } else if ((project.background.kind === 'video' || project.background.kind === 'custom-video') && bgVideo && bgVideo.videoWidth > 0 && bgVideo.readyState >= 2) {
    cacheVideoFrame(bgVideo);
    drawCoverMedia(
      ctx,
      bgVideo,
      bgVideo.videoWidth,
      bgVideo.videoHeight,
      width,
      height,
      project.background.motion,
      progress,
      project.background.blurPx
    );
  } else if ((project.background.kind === 'video' || project.background.kind === 'custom-video') && bgVideo && LAST_VIDEO_FRAME_CACHE.get(bgVideo)) {
    const cachedCanvas = LAST_VIDEO_FRAME_CACHE.get(bgVideo)!.canvas;
    drawCoverMedia(
      ctx,
      cachedCanvas,
      cachedCanvas.width,
      cachedCanvas.height,
      width,
      height,
      project.background.motion,
      progress,
      project.background.blurPx
    );
  } else if ((project.background.kind === 'video' || project.background.kind === 'custom-video') && bgPosterImage && bgPosterImage.naturalWidth > 0) {
    drawCoverMedia(
      ctx,
      bgPosterImage,
      bgPosterImage.naturalWidth,
      bgPosterImage.naturalHeight,
      width,
      height,
      project.background.motion,
      progress,
      project.background.blurPx
    );
  } else if (project.background.kind === 'video' || project.background.kind === 'custom-video' || project.background.kind === 'photo' || project.background.kind === 'custom-image') {
    ctx.fillStyle = '#0D0F14';
    ctx.fillRect(0, 0, width, height);
  } else {
    drawProceduralDesign(ctx, width, height, project.background.designId, timeSec);
  }

  // 2. Scrim overlay for text contrast
  if (project.background.scrimOpacity > 0) {
    ctx.fillStyle = `rgba(8, 10, 14, ${project.background.scrimOpacity})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 3. Vignette overlay
  if (project.background.vignette > 0) {
    const outerR = Math.hypot(width / 2, height / 2);
    const vGrad = ctx.createRadialGradient(width / 2, height / 2, outerR * 0.35, width / 2, height / 2, outerR);
    vGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vGrad.addColorStop(1, `rgba(0,0,0,${(project.background.vignette * 0.8).toFixed(2)})`);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 4. Lower-third atmospheric gradient when layout === 'lower-third'
  if (project.ornaments.layout === 'lower-third') {
    const lGrad = ctx.createLinearGradient(0, height * 0.38, 0, height);
    lGrad.addColorStop(0, 'rgba(8, 10, 14, 0)');
    lGrad.addColorStop(0.45, 'rgba(8, 10, 14, 0.55)');
    lGrad.addColorStop(1, 'rgba(8, 10, 14, 0.88)');
    ctx.fillStyle = lGrad;
    ctx.fillRect(0, height * 0.38, width, height * 0.62);
  }

  // 5. Optional corner brackets
  if (project.ornaments.showFrame) {
    drawCornerBrackets(ctx, width, height, project.typography.accentColor);
  }

  // 6. Active Slide Typography & Animation
  const { slide, slideIndex, slideElapsed, slideDuration } = getActiveSlideAtTime(
    project.slides,
    timeSec
  );
  if (slide) {
    const fadeInWindow = Math.min(0.18, slideDuration * 0.11);
    const fadeOutWindow = Math.min(0.19, slideDuration * 0.11);

    let alpha = 1;
    let yOffset = 0;

    if (project.ornaments.animation !== 'static') {
      if (slideElapsed < fadeInWindow) {
        const p = easeOutCubic(slideElapsed / fadeInWindow);
        alpha = p;
        if (project.ornaments.animation === 'fade-float') {
          yOffset = (1 - p) * minDim * 0.022;
        } else if (project.ornaments.animation === 'slide-up') {
          yOffset = (1 - p) * minDim * 0.05;
        }
      } else if (slideElapsed > slideDuration - fadeOutWindow) {
        const remaining = Math.max(0, slideDuration - slideElapsed);
        const p = easeOutCubic(remaining / fadeOutWindow);
        alpha = p;
        if (project.ornaments.animation === 'fade-float') {
          yOffset = -(1 - p) * minDim * 0.015;
        }
      }
    }

    const isWide = width / height > 1.35;
    const isUltraWide = width / height > 1.85;
    const contentWidth = isWide ? width * 0.78 : width * 0.82;

    // Authentic Quranic Bismillah rules:
    // 1. Surah At-Tawbah (9) has NO Bismillah.
    // 2. Surah Al-Fatiha 1:1 IS Bismillah itself, so never duplicate it above 1:1.
    // 3. Only display on opening slide or Ayah 1, never repeating above Ayah 2, 3, etc.
    // 4. Never duplicate if the slide's Arabic text already begins with Bismillah.
    const isSurahTawbah =
      slide.surahNumber === 9 || /tawba|تَّوۡبَ|التوبة/i.test(slide.referenceLabel || '');
    const isFatihaAyah1 = slide.surahNumber === 1 && slide.ayahNumber === 1;
    const isOpeningContext = slideIndex === 0 || slide.ayahNumber === 1 || !slide.ayahNumber;
    const startsWithBismillah = /^\uFEFF?\s*ب[\u0650\u0651]+س[\u0652\u06E1]+مِ\s+ٱلل[\u0651\u064e\u064f\u0650\u0670]*هِ/.test(
      slide.arabicText || ''
    );
    const shouldShowBismillah =
      project.typography.showBismillah &&
      isOpeningContext &&
      !isSurahTawbah &&
      !isFatihaAyah1 &&
      !startsWithBismillah;

    const rawArabicText = (slide.arabicText || '').trim();
    const isBismillahSlide = isBismillahOnlyText(rawArabicText);
    const citationFormat = project.typography.referenceFormat || 'english';
    const citationStyle = project.typography.referenceStyle || 'minimal';
    const citationPosition = project.typography.referencePosition || 'below-verse';
    const citationScale = Math.max(0.75, Math.min(1.4, project.typography.referenceScale ?? 1));
    const displayReferenceLabel = formatCitationLabel(slide, citationFormat);
    const hasVisibleCitation = Boolean(project.typography.showReference && displayReferenceLabel);

    const shouldAppendAyahMark =
      project.typography.showAyahNumber !== false &&
      !isBismillahSlide &&
      typeof slide.ayahNumber === 'number' &&
      slide.ayahNumber > 0 &&
      !rawArabicText.includes('﴿') &&
      !rawArabicText.includes('\u06DD');
    const formattedArabicText = shouldAppendAyahMark
      ? `${rawArabicText}\u00A0﴿${toArabicIndicDigits(slide.ayahNumber!)}﴾`
      : rawArabicText;
    const arabicFontWeight = resolveArabicFontWeight(project.typography.arabicFont);

    // Proportional font sizing that adapts naturally across 9:16, 4:5, 1:1, 16:9, 21:9
    let baseArabicSize =
      (isUltraWide ? height * 0.095 : isWide ? height * 0.068 : width * 0.062) *
      project.typography.arabicScale;
    let baseTransSize =
      (isUltraWide ? height * 0.044 : isWide ? height * 0.032 : width * 0.032) *
      project.typography.translationScale;
    let refSize = Math.max(
      13,
      (isWide ? height * 0.024 : width * 0.024) * citationScale
    );
    let gapBetweenBlocks = minDim * 0.032;

    const isTranslationRtl =
      /[\u0600-\u06FF\u0750-\u077F\u0780-\u07BF\u08A0-\u08FF]/.test(
        slide.translationText || ''
      );
    const translationFontStack = isTranslationRtl
      ? `"${project.typography.translationFont}", "Noto Naskh Arabic", "Amiri", "Plus Jakarta Sans", sans-serif`
      : `"${project.typography.translationFont}", "Plus Jakarta Sans", sans-serif`;

    const computeRefBlockHeight = (size: number) => {
      if (!hasVisibleCitation) return 0;
      return citationStyle === 'pill' ? size * 2.05 : size * 1.55;
    };

    const measureBlock = () => {
      ctx.direction = 'rtl';
      ctx.font = `${arabicFontWeight} ${Math.round(baseArabicSize)}px "${project.typography.arabicFont}", "KFGQPC Uthmanic Script HAFS", "Amiri Quran", "Amiri", serif`;
      const arLines = wrapLines(ctx, formattedArabicText, contentWidth, true);
      const arLH = baseArabicSize * 1.74;

      ctx.direction = isTranslationRtl ? 'rtl' : 'ltr';
      ctx.font = `400 ${Math.round(baseTransSize)}px ${translationFontStack}`;
      const trLines =
        project.typography.showTranslation && slide.translationText
          ? wrapLines(ctx, slide.translationText, contentWidth * 0.92, isTranslationRtl)
          : [];
      const trLH = baseTransSize * 1.48;

      const bismH = shouldShowBismillah ? baseArabicSize * 0.95 : 0;
      const refH = computeRefBlockHeight(refSize);
      const inlineRefGap =
        refH > 0 && citationPosition !== 'bottom-footer'
          ? gapBetweenBlocks * (citationPosition === 'above-verse' ? 0.65 : 0.75)
          : 0;
      const inlineRefH = citationPosition !== 'bottom-footer' ? refH + inlineRefGap : 0;

      const totalH =
        inlineRefH +
        bismH +
        arLines.length * arLH +
        (trLines.length > 0 ? gapBetweenBlocks + trLines.length * trLH : 0);

      return { arLines, arLH, trLines, trLH, bismH, refH, totalH };
    };

    // Auto-fit long complete Ayahs (e.g. Ayat al-Kursi 2:255 or Al-Baqarah 2:286) so nothing clips
    const maxSafeHeight = height * (project.ornaments.layout === 'lower-third' ? 0.62 : 0.78);
    let layout = measureBlock();
    for (let pass = 0; pass < 3 && layout.totalH > maxSafeHeight; pass++) {
      const shrink = Math.max(0.45, Math.sqrt(maxSafeHeight / layout.totalH));
      baseArabicSize *= shrink;
      baseTransSize *= shrink;
      refSize = Math.max(11, refSize * shrink);
      gapBetweenBlocks *= shrink;
      layout = measureBlock();
    }

    const {
      arLines: arabicLines,
      arLH: arabicLineHeight,
      trLines: transLines,
      trLH: transLineHeight,
      bismH: bismillahHeight,
      refH: refHeight,
      totalH: totalTextBlockHeight,
    } = layout;

    ctx.save();
    ctx.globalAlpha = alpha;

    const footerBottomClearance =
      citationPosition === 'bottom-footer' && refHeight > 0
        ? refHeight + minDim * 0.055
        : 0;

    let startY = height / 2 - totalTextBlockHeight / 2;
    if (project.ornaments.layout === 'lower-third') {
      startY = height - minDim * 0.11 - footerBottomClearance - totalTextBlockHeight;
      startY = Math.max(minDim * 0.12, startY);
    } else if (project.ornaments.layout === 'poster') {
      startY = height * 0.48 - totalTextBlockHeight / 2;
    }

    startY += yOffset;

    const isLightDesignSurface =
      project.background.kind === 'design' &&
      LIGHT_DESIGN_IDS.has(project.background.designId);

    // Optional Glass Card backdrop
    if (project.ornaments.layout === 'glass-card') {
      const padX = contentWidth * 0.07;
      const padY = minDim * 0.055;
      const cardX = width / 2 - contentWidth / 2 - padX;
      const cardY = startY - padY;
      const cardW = contentWidth + padX * 2;
      const cardH = totalTextBlockHeight + padY * 2;
      const radius = minDim * 0.024;

      ctx.save();
      ctx.fillStyle = isLightDesignSurface
        ? 'rgba(255, 252, 244, 0.72)'
        : 'rgba(12, 15, 22, 0.62)';
      ctx.strokeStyle = project.typography.accentColor;
      ctx.lineWidth = Math.max(1.2, minDim * 0.0018);

      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, radius);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.45;
      ctx.stroke();
      ctx.restore();
    }

    let cursorY = startY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Subtle text shadow for legibility on photography
    if (!isLightDesignSurface) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = Math.max(6, minDim * 0.015);
      ctx.shadowOffsetY = Math.max(2, minDim * 0.003);
    }

    const hasRtlScript = (text: string) =>
      /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u0780-\u07BF\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(
        text
      );

    const drawCitationAt = (topY: number) => {
      if (!hasVisibleCitation || refHeight <= 0) return;
      ctx.save();
      const isRtlCitation = hasRtlScript(displayReferenceLabel);
      const isPureArabicCitation = citationFormat === 'arabic';
      ctx.direction = isPureArabicCitation ? 'rtl' : 'ltr';
      const citationFont = resolveCitationFontSpec(
        project.typography,
        citationFormat,
        isRtlCitation
      );
      ctx.font = `${citationFont.fontWeight} ${Math.round(refSize)}px ${citationFont.fontFamily}`;

      const centerY = topY + refHeight / 2;
      const measuredW = ctx.measureText(displayReferenceLabel).width;

      if (citationStyle === 'pill') {
        const pillPadX = Math.max(14, refSize * 0.95);
        const pillW = Math.min(contentWidth * 0.96, measuredW + pillPadX * 2);
        const pillH = refHeight;
        const pillX = width / 2 - pillW / 2;

        ctx.save();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.fillStyle = isLightDesignSurface
          ? 'rgba(255, 252, 244, 0.8)'
          : 'rgba(10, 14, 22, 0.56)';
        ctx.beginPath();
        ctx.roundRect(pillX, topY, pillW, pillH, pillH / 2);
        ctx.fill();

        ctx.strokeStyle = project.typography.accentColor;
        ctx.globalAlpha = alpha * 0.52;
        ctx.lineWidth = Math.max(1.1, minDim * 0.0016);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = project.typography.accentColor;
        ctx.globalAlpha = alpha * 0.96;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayReferenceLabel, width / 2, centerY, pillW - pillPadX * 1.2);
      } else if (citationStyle === 'ornamented') {
        const textMaxW = contentWidth * 0.78;
        const clampedTextW = Math.min(textMaxW, measuredW);
        const lineGap = Math.max(10, refSize * 0.65);
        const availableWing = (contentWidth * 0.92 - clampedTextW) / 2 - lineGap;
        const ruleLen = Math.min(width * 0.1, Math.max(0, availableWing));

        if (ruleLen >= 10) {
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.strokeStyle = project.typography.accentColor;
          ctx.globalAlpha = alpha * 0.5;
          ctx.lineWidth = Math.max(1.2, minDim * 0.0016);
          const leftEnd = width / 2 - clampedTextW / 2 - lineGap;
          const rightStart = width / 2 + clampedTextW / 2 + lineGap;
          ctx.beginPath();
          ctx.moveTo(leftEnd - ruleLen, centerY);
          ctx.lineTo(leftEnd, centerY);
          ctx.moveTo(rightStart, centerY);
          ctx.lineTo(rightStart + ruleLen, centerY);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = project.typography.accentColor;
        ctx.globalAlpha = alpha * 0.96;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayReferenceLabel, width / 2, centerY, textMaxW);
      } else {
        ctx.fillStyle = project.typography.accentColor;
        ctx.globalAlpha = alpha * 0.95;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayReferenceLabel, width / 2, centerY, contentWidth * 0.96);
      }
      ctx.restore();
    };

    // Citation Above Verse
    if (hasVisibleCitation && citationPosition === 'above-verse') {
      drawCitationAt(cursorY);
      cursorY += refHeight + gapBetweenBlocks * 0.65;
    }

    // Authentic Bismillah Header (never on Surah 9, never duplicated on 1:1)
    if (shouldShowBismillah) {
      ctx.fillStyle = project.typography.accentColor;
      ctx.font = `400 ${Math.round(baseArabicSize * 0.56)}px "${project.typography.arabicFont}", "KFGQPC Uthmanic Script HAFS", "Amiri Quran", serif`;
      ctx.direction = 'rtl';
      ctx.fillText('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', width / 2, cursorY);
      cursorY += bismillahHeight;
    }

    // Arabic Verse Lines
    ctx.fillStyle = project.typography.textColor;
    ctx.font = `${arabicFontWeight} ${Math.round(baseArabicSize)}px "${project.typography.arabicFont}", "KFGQPC Uthmanic Script HAFS", "Amiri Quran", "Amiri", serif`;
    ctx.direction = 'rtl';
    for (const line of arabicLines) {
      ctx.fillText(line, width / 2, cursorY);
      cursorY += arabicLineHeight;
    }

    // Ornamental divider line between Arabic & translation
    if (transLines.length > 0) {
      cursorY += gapBetweenBlocks * 0.35;
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = project.typography.accentColor;
      ctx.globalAlpha = alpha * 0.65;
      ctx.lineWidth = Math.max(1.5, minDim * 0.002);
      const ruleW = Math.min(width * 0.14, 140);
      ctx.beginPath();
      ctx.moveTo(width / 2 - ruleW / 2, cursorY);
      ctx.lineTo(width / 2 + ruleW / 2, cursorY);
      ctx.stroke();
      ctx.restore();
      cursorY += gapBetweenBlocks * 0.65;

      // Translation Lines
      ctx.direction = isTranslationRtl ? 'rtl' : 'ltr';
      ctx.fillStyle = project.typography.textColor;
      ctx.globalAlpha = alpha * 0.9;
      ctx.font = `400 ${Math.round(baseTransSize)}px ${translationFontStack}`;
      for (const line of transLines) {
        ctx.fillText(line, width / 2, cursorY);
        cursorY += transLineHeight;
      }
    }

    // Citation Below Verse
    if (hasVisibleCitation && citationPosition === 'below-verse') {
      cursorY += gapBetweenBlocks * 0.75;
      drawCitationAt(cursorY);
    }

    // Citation Pinned to Bottom Footer
    if (hasVisibleCitation && citationPosition === 'bottom-footer') {
      const progressPad = project.ornaments.showProgressBar ? Math.max(8, minDim * 0.015) : 0;
      const hasBottomTextWatermark = Boolean(project.ornaments.watermark.trim());
      const bottomReserved = hasBottomTextWatermark
        ? Math.max(32, minDim * 0.068)
        : minDim * (project.ornaments.showFrame ? 0.068 : 0.045);
      const footerTopY = Math.max(
        startY + totalTextBlockHeight + minDim * 0.025,
        height - progressPad - bottomReserved - refHeight
      );
      drawCitationAt(footerTopY);
    }

    ctx.restore();
  }

  // 7. Optional Channel Text Watermark & Custom Creator Logo Watermark
  const trimmedWatermark = project.ornaments.watermark.trim();
  if (trimmedWatermark) {
    ctx.save();
    ctx.direction =
      /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u0780-\u07BF\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(
        trimmedWatermark
      )
        ? 'rtl'
        : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = project.typography.textColor;
    ctx.globalAlpha = 0.55;
    const wmSize = Math.max(13, minDim * 0.02);
    ctx.font = `500 ${Math.round(wmSize)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(trimmedWatermark, width / 2, height - minDim * 0.038);
    ctx.restore();
  }

  let customLogoReservedHeight = 0;
  let customLogoCornerMatch: string | null = null;

  if (watermarkImage && watermarkImage.naturalWidth > 0 && watermarkImage.naturalHeight > 0) {
    const pos = project.ornaments.watermarkLogoPosition || 'bottom-right';
    const opacity = Math.max(0.1, Math.min(1, project.ornaments.watermarkLogoOpacity ?? 0.45));
    const scale = Math.max(0.06, Math.min(0.28, project.ornaments.watermarkLogoScale ?? 0.12));
    const aspect = watermarkImage.naturalWidth / Math.max(1, watermarkImage.naturalHeight);
    const baseSize = minDim * scale;
    const drawW =
      aspect >= 1
        ? Math.min(width * 0.36, baseSize * Math.min(1.8, Math.sqrt(aspect)))
        : baseSize * aspect;
    const drawH = drawW / aspect;

    const edgePad = minDim * (project.ornaments.showFrame ? 0.072 : 0.048);
    const progressPad = project.ornaments.showProgressBar ? Math.max(8, minDim * 0.015) : 0;
    const bottomTextClearance =
      pos === 'bottom-center' && trimmedWatermark ? Math.max(24, minDim * 0.046) : 0;

    let logoX = edgePad;
    if (pos.endsWith('center')) {
      logoX = (width - drawW) / 2;
    } else if (pos.endsWith('right')) {
      logoX = width - edgePad - drawW;
    }

    const logoY = pos.startsWith('top')
      ? edgePad
      : height - edgePad - progressPad - bottomTextClearance - drawH;

    customLogoReservedHeight = drawH + minDim * 0.014;
    customLogoCornerMatch = pos;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(watermarkImage, logoX, logoY, drawW, drawH);
    ctx.restore();
  }

  if (project.ornaments.showBayanBadge) {
    const corner = project.ornaments.bayanBadgeCorner || 'bottom-left';
    const mode = project.ornaments.bayanBadgeMode || 'both';
    const variant = project.ornaments.bayanBadgeVariant || 'dark';
    const isBright = variant === 'light';
    const badgeScale = Math.max(0.7, Math.min(1.6, project.ornaments.bayanBadgeScale ?? 1));
    const badgeOpacity = Math.max(0.2, Math.min(1, project.ornaments.bayanBadgeOpacity ?? 0.5));
    const showEmblem = mode !== 'text';
    const showText = mode !== 'logo';

    const edgePad = minDim * (project.ornaments.showFrame ? 0.072 : 0.048);
    const progressPad = project.ornaments.showProgressBar ? Math.max(8, minDim * 0.015) : 0;
    const iconSize = Math.max(20, Math.round(minDim * 0.036 * badgeScale));
    const fontSize = Math.max(11, Math.round(minDim * 0.021 * badgeScale));
    const gap = showEmblem && showText ? Math.max(6, Math.round(iconSize * 0.3)) : 0;

    ctx.save();
    ctx.direction = 'ltr';
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const labelText = 'BayanFrames';
    const textWidth = showText ? ctx.measureText(labelText).width : 0;
    const totalW = (showEmblem ? iconSize : 0) + gap + textWidth;
    const totalH = showEmblem
      ? Math.max(iconSize, showText ? fontSize * 1.2 : iconSize)
      : fontSize * 1.25;
    const cornerOffsetY = customLogoCornerMatch === corner ? customLogoReservedHeight : 0;

    const badgeX = corner.endsWith('right') ? width - edgePad - totalW : edgePad;
    const badgeY = corner.startsWith('top')
      ? edgePad + cornerOffsetY
      : height - edgePad - progressPad - cornerOffsetY - totalH;

    ctx.globalAlpha = badgeOpacity;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
    ctx.shadowBlur = Math.max(4, minDim * 0.01);
    ctx.shadowOffsetY = Math.max(1, minDim * 0.0025);

    if (showEmblem) {
      const iconY = badgeY + (totalH - iconSize) / 2;
      const offscreenEmblem = renderBayanEmblemOffscreen(iconSize, isBright);
      if (offscreenEmblem) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(offscreenEmblem, badgeX, iconY, iconSize, iconSize);
      }
    }

    if (showText) {
      const textX = showEmblem ? badgeX + iconSize + gap : badgeX;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = Math.max(4, minDim * 0.009);
      ctx.shadowOffsetY = Math.max(1, minDim * 0.002);
      ctx.fillStyle = isBright ? '#FFFFFF' : '#F8F5EE';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, textX, badgeY + totalH / 2);
    }
    ctx.restore();
  }

  // 8. Optional Progress Bar
  if (project.ornaments.showProgressBar && totalDurationSec > 0) {
    const barH = Math.max(4, minDim * 0.005);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, height - barH, width, barH);
    ctx.fillStyle = project.typography.accentColor;
    ctx.fillRect(0, height - barH, width * progress, barH);
    ctx.restore();
  }

  // 9. Editor Safe Zone Guide (never rendered during export)
  if (showSafeZone && safeZoneType) {
    drawSafeZoneGuide(ctx, width, height, safeZoneType);
  }
}
