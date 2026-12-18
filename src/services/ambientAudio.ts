import { AmbientSoundId } from '../../types';

import { AppLanguage } from '../data/i18n';
import { getAmbientLabelLocalized, getAmbientSubtitleLocalized } from '../data/ambientI18n';

export interface AmbientSoundMeta {
  id: AmbientSoundId;
  labelEn: string;
  labelAr: string;
  labelFr: string;
  subtitleEn: string;
  subtitleAr: string;
  subtitleFr: string;
  category: 'none' | 'weather' | 'water' | 'nature';
}

// Strictly non-musical real-life nature and environmental soundscapes with numbered acoustic versions
export const AMBIENT_SOUNDS: AmbientSoundMeta[] = [
  { id: 'none', labelEn: 'No', labelAr: 'بدون', labelFr: 'Aucun', subtitleEn: 'Silent background', subtitleAr: 'صامت', subtitleFr: 'Arrière-plan silencieux', category: 'none' },

  // Rain versions (1–4)
  { id: 'rain', labelEn: 'Rain 1', labelAr: 'مطر ١', labelFr: 'Pluie 1', subtitleEn: 'Gentle drizzle', subtitleAr: 'رذاذ لطيف', subtitleFr: 'Bruine douce', category: 'weather' },
  { id: 'heavy_rain', labelEn: 'Rain 2', labelAr: 'مطر ٢', labelFr: 'Pluie 2', subtitleEn: 'Steady downpour', subtitleAr: 'مطر غزير', subtitleFr: 'Averse régulière', category: 'weather' },
  { id: 'rain_leaves', labelEn: 'Rain 3', labelAr: 'مطر ٣', labelFr: 'Pluie 3', subtitleEn: 'Rain on leaves', subtitleAr: 'على الشجر', subtitleFr: 'Pluie sur feuillage', category: 'weather' },
  { id: 'rain_lake', labelEn: 'Rain 4', labelAr: 'مطر ٤', labelFr: 'Pluie 4', subtitleEn: 'Rain on calm lake', subtitleAr: 'على البحيرة', subtitleFr: 'Pluie sur lac calme', category: 'water' },

  // Thunder versions (1–2)
  { id: 'thunder', labelEn: 'Thunder 1', labelAr: 'رعد ١', labelFr: 'Orage 1', subtitleEn: 'Distant rolling thunder', subtitleAr: 'رعد بعيد', subtitleFr: 'Tonnerre lointain', category: 'weather' },
  { id: 'thunder_2', labelEn: 'Thunder 2', labelAr: 'رعد ٢', labelFr: 'Orage 2', subtitleEn: 'Close storm & heavy rain', subtitleAr: 'عاصفة رعدية', subtitleFr: 'Orage proche & pluie', category: 'weather' },

  // Wind versions (1–4)
  { id: 'wind', labelEn: 'Wind 1', labelAr: 'رياح ١', labelFr: 'Vent 1', subtitleEn: 'Soft valley breeze', subtitleAr: 'نسيم هادئ', subtitleFr: 'Brise de vallée', category: 'weather' },
  { id: 'wind_2', labelEn: 'Wind 2', labelAr: 'رياح ٢', labelFr: 'Vent 2', subtitleEn: 'Sweeping canyon gusts', subtitleAr: 'هبات قوية', subtitleFr: 'Rafales en canyon', category: 'weather' },
  { id: 'snow_wind', labelEn: 'Wind 3', labelAr: 'رياح ٣', labelFr: 'Vent 3', subtitleEn: 'Alpine winter wind', subtitleAr: 'رياح شتوية', subtitleFr: 'Vent d’hiver alpin', category: 'weather' },
  { id: 'desert_wind', labelEn: 'Wind 4', labelAr: 'رياح ٤', labelFr: 'Vent 4', subtitleEn: 'Warm desert dusk air', subtitleAr: 'نسيم الصحراء', subtitleFr: 'Air chaud du désert', category: 'weather' },

  // Water versions (Waves 1–2, River 1–2, Brook, Waterfall 1–2)
  { id: 'waves', labelEn: 'Waves 1', labelAr: 'أمواج ١', labelFr: 'Vagues 1', subtitleEn: 'Slow deep ocean surf', subtitleAr: 'أمواج هادئة', subtitleFr: 'Houle océanique douce', category: 'water' },
  { id: 'waves_2', labelEn: 'Waves 2', labelAr: 'أمواج ٢', labelFr: 'Vagues 2', subtitleEn: 'Crisp shoreline tide', subtitleAr: 'تلاطم الساحل', subtitleFr: 'Marée sur le rivage', category: 'water' },
  { id: 'river', labelEn: 'River 1', labelAr: 'نهر ١', labelFr: 'Rivière 1', subtitleEn: 'Broad flowing river', subtitleAr: 'نهر جاري', subtitleFr: 'Large rivière calme', category: 'water' },
  { id: 'river_2', labelEn: 'River 2', labelAr: 'نهر ٢', labelFr: 'Rivière 2', subtitleEn: 'Rocky mountain rapids', subtitleAr: 'مياه سريعة', subtitleFr: 'Rapides de montagne', category: 'water' },
  { id: 'brook', labelEn: 'Brook', labelAr: 'جدول ماء', labelFr: 'Ruisseau', subtitleEn: 'Pebble forest stream', subtitleAr: 'جدول الغابة', subtitleFr: 'Ruisseau forestier', category: 'water' },
  { id: 'waterfall', labelEn: 'Waterfall 1', labelAr: 'شلال ١', labelFr: 'Cascade 1', subtitleEn: 'Tall misty cascade', subtitleAr: 'شلال هادئ', subtitleFr: 'Grande chute brumeuse', category: 'water' },
  { id: 'waterfall_2', labelEn: 'Waterfall 2', labelAr: 'شلال ٢', labelFr: 'Cascade 2', subtitleEn: 'Deep canyon falls', subtitleAr: 'شلال قوي', subtitleFr: 'Chute de canyon', category: 'water' },

  // Birds versions (1–3 + coastal)
  { id: 'birds', labelEn: 'Birds 1', labelAr: 'طيور ١', labelFr: 'Oiseaux 1', subtitleEn: 'Dawn songbirds', subtitleAr: 'عصافير الفجر', subtitleFr: 'Oiseaux de l’aube', category: 'nature' },
  { id: 'morning_forest', labelEn: 'Birds 2', labelAr: 'طيور ٢', labelFr: 'Oiseaux 2', subtitleEn: 'Deep forest morning', subtitleAr: 'غابة الصباح', subtitleFr: 'Matin en forêt', category: 'nature' },
  { id: 'birds_3', labelEn: 'Birds 3', labelAr: 'طيور ٣', labelFr: 'Oiseaux 3', subtitleEn: 'Soft garden doves', subtitleAr: 'هديل هادئ', subtitleFr: 'Colombes de jardin', category: 'nature' },
  { id: 'seagulls', labelEn: 'Sea Birds', labelAr: 'نوارس البحر', labelFr: 'Mouettes', subtitleEn: 'Coastal breeze & gulls', subtitleAr: 'طيور الساحل', subtitleFr: 'Brise côtière & mouettes', category: 'nature' },

  // Leaves, Night, Owl, Frogs, Fire versions
  { id: 'leaves', labelEn: 'Leaves 1', labelAr: 'أوراق ١', labelFr: 'Feuilles 1', subtitleEn: 'Rustling branches', subtitleAr: 'حفيف الشجر', subtitleFr: 'Branches frémissantes', category: 'nature' },
  { id: 'leaves_2', labelEn: 'Leaves 2', labelAr: 'أوراق ٢', labelFr: 'Feuilles 2', subtitleEn: 'Dense canopy breeze', subtitleAr: 'غابة كثيفة', subtitleFr: 'Brise sous canopée', category: 'nature' },
  { id: 'cricket', labelEn: 'Crickets 1', labelAr: 'ليل ١', labelFr: 'Grillons 1', subtitleEn: 'Quiet midnight meadow', subtitleAr: 'صوت الليل', subtitleFr: 'Prairie nocturne', category: 'nature' },
  { id: 'cricket_2', labelEn: 'Crickets 2', labelAr: 'ليل ٢', labelFr: 'Grillons 2', subtitleEn: 'Warm summer dusk chorus', subtitleAr: 'ليل صيفي', subtitleFr: 'Soirée d’été', category: 'nature' },
  { id: 'owl', labelEn: 'Owl 1', labelAr: 'بومة ١', labelFr: 'Hibou 1', subtitleEn: 'Distant pine forest', subtitleAr: 'بومة الليل', subtitleFr: 'Forêt de pins', category: 'nature' },
  { id: 'owl_2', labelEn: 'Owl 2', labelAr: 'بومة ٢', labelFr: 'Hibou 2', subtitleEn: 'Cool night wind', subtitleAr: 'نداء الليل', subtitleFr: 'Vent frais nocturne', category: 'nature' },
  { id: 'frogs', labelEn: 'Night Marsh', labelAr: 'ضفادع الليل', labelFr: 'Étang nocturne', subtitleEn: 'Still dusk pond', subtitleAr: 'مستنقع هادئ', subtitleFr: 'Étang au crépuscule', category: 'nature' },
  { id: 'fire', labelEn: 'Fire 1', labelAr: 'نار ١', labelFr: 'Feu 1', subtitleEn: 'Gentle hearth embers', subtitleAr: 'جمر هادئ', subtitleFr: 'Braises douces', category: 'nature' },
  { id: 'fire_2', labelEn: 'Fire 2', labelAr: 'نار ٢', labelFr: 'Feu 2', subtitleEn: 'Crackling campfire', subtitleAr: 'نار المخيم', subtitleFr: 'Feu de camp', category: 'nature' },
];

export function getAmbientLabel(meta: AmbientSoundMeta, lang: AppLanguage): string {
  return getAmbientLabelLocalized(meta.id, lang, meta.labelEn, meta.labelAr, meta.labelFr);
}

export function getAmbientSubtitle(meta: AmbientSoundMeta, lang: AppLanguage): string {
  return getAmbientSubtitleLocalized(meta.id, lang, meta.subtitleEn, meta.subtitleAr, meta.subtitleFr);
}

export interface AmbientEngineHandle {
  setVolume: (vol: number) => void;
  stop: () => void;
}

function createNoiseBuffer(
  ctx: AudioContext,
  seconds: number,
  color: 'white' | 'pink' | 'brown'
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * seconds));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let lastBrown = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (color === 'white') {
        out[i] = white * 0.45;
      } else if (color === 'pink') {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.065;
        b6 = white * 0.115926;
      } else {
        lastBrown = (lastBrown + 0.02 * white) / 1.02;
        out[i] = lastBrown * 2.4;
      }
    }

    // 120ms end crossfade for clickless seamless looping
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.12), Math.floor(length / 4));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      const blended = out[i] * t + out[tailIdx] * (1 - t);
      out[i] = blended;
      out[tailIdx] = blended;
    }
  }

  return buffer;
}

function createFireCrackleBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      low = (low + 0.018 * white) / 1.018;
      out[i] += low * 1.4;

      if (Math.random() < 0.001) {
        const popAmp = 0.28 + Math.random() * 0.6;
        const decaySamples = Math.floor(sampleRate * (0.004 + Math.random() * 0.014));
        for (let k = 0; k < decaySamples && i + k < length; k++) {
          out[i + k] += (Math.random() * 2 - 1) * popAmp * Math.exp(-k / (decaySamples * 0.28));
        }
      }
    }
  }
  return buffer;
}

/**
 * Starts a non-musical real-life environmental soundscape routed into `destination`.
 * Works identically for live preview AudioContext and video export AudioContext.
 */
export function startAmbientSoundEngine(
  ctx: AudioContext,
  destination: AudioNode,
  soundId: AmbientSoundId,
  volume: number
): AmbientEngineHandle {
  const clampedVol = Math.max(0, Math.min(1, volume));
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(soundId === 'none' ? 0 : clampedVol * 0.55, ctx.currentTime);
  masterGain.connect(destination);

  if (soundId === 'none') {
    return {
      setVolume: () => {},
      stop: () => {
        try {
          masterGain.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  const sources: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  let stopped = false;

  const addLoopingNoise = (
    color: 'white' | 'pink' | 'brown',
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    gainVal: number,
    customBuf?: AudioBuffer
  ) => {
    const buf = customBuf || createNoiseBuffer(ctx, 5.5, color);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.value = gainVal;

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(ctx.currentTime + 0.01);
    sources.push(src);
    return { filter, gain: g };
  };

  const spawnDrop = (minFreq: number, maxFreq: number, minDelayMs: number, maxDelayMs: number, amp = 0.055) => {
    const tick = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const buf = createNoiseBuffer(ctx, 0.048, 'white');
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = minFreq + Math.random() * (maxFreq - minFreq);
      bp.Q.value = 4.2;
      const g = ctx.createGain();
      const peak = amp * (0.65 + Math.random() * 0.7);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.044);
      src.connect(bp);
      bp.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + 0.048);
      timers.push(window.setTimeout(tick, minDelayMs + Math.random() * (maxDelayMs - minDelayMs)));
    };
    tick();
  };

  const spawnBirds = (minFreq: number, maxFreq: number, intervalMin: number, intervalMax: number, peakGain = 0.075) => {
    const scheduleChirp = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const burstCount = 2 + Math.floor(Math.random() * 3);
      for (let b = 0; b < burstCount; b++) {
        const t0 = now + b * (0.09 + Math.random() * 0.08);
        const dur = 0.055 + Math.random() * 0.05;
        const osc = ctx.createOscillator();
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        const g = ctx.createGain();

        const baseFreq = minFreq + Math.random() * (maxFreq - minFreq);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, t0);
        osc.frequency.exponentialRampToValueAtTime(
          baseFreq * (Math.random() > 0.45 ? 1.32 : 0.76),
          t0 + dur
        );

        mod.type = 'sine';
        mod.frequency.value = 32 + Math.random() * 26;
        modGain.gain.value = 170;
        mod.connect(modGain);
        modGain.connect(osc.frequency);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        osc.connect(g);
        g.connect(masterGain);
        osc.start(t0);
        mod.start(t0);
        osc.stop(t0 + dur + 0.01);
        mod.stop(t0 + dur + 0.01);
      }
      timers.push(window.setTimeout(scheduleChirp, intervalMin + Math.random() * (intervalMax - intervalMin)));
    };
    timers.push(window.setTimeout(scheduleChirp, 180));
  };

  if (soundId === 'rain') {
    addLoopingNoise('pink', 'bandpass', 1850, 0.55, 0.85);
    addLoopingNoise('brown', 'lowpass', 380, 0.7, 0.45);
    spawnDrop(1600, 4200, 90, 310, 0.055);
  } else if (soundId === 'heavy_rain') {
    addLoopingNoise('pink', 'bandpass', 1500, 0.45, 1.05);
    addLoopingNoise('white', 'highpass', 2800, 0.5, 0.25);
    addLoopingNoise('brown', 'lowpass', 340, 0.7, 0.68);
    spawnDrop(1200, 3800, 40, 140, 0.07);
  } else if (soundId === 'rain_leaves') {
    addLoopingNoise('pink', 'bandpass', 2100, 0.65, 0.65);
    addLoopingNoise('brown', 'lowpass', 260, 0.6, 0.35);
    spawnDrop(2200, 5200, 55, 190, 0.065);
  } else if (soundId === 'rain_lake') {
    addLoopingNoise('pink', 'bandpass', 1450, 0.6, 0.68);
    addLoopingNoise('brown', 'lowpass', 240, 0.6, 0.48);
    // Water-plop droplets (ascending resonant sine blips like raindrops hitting a still lake)
    const tickPlop = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const f0 = 750 + Math.random() * 900;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + 0.035);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.055, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.045);
      timers.push(window.setTimeout(tickPlop, 120 + Math.random() * 340));
    };
    timers.push(window.setTimeout(tickPlop, 100));
  } else if (soundId === 'wind') {
    const { filter, gain } = addLoopingNoise('pink', 'bandpass', 380, 1.8, 0.7);
    addLoopingNoise('brown', 'lowpass', 220, 0.6, 0.5);
    const lfo = ctx.createOscillator();
    const lfoFreqGain = ctx.createGain();
    const lfoAmpGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoFreqGain.gain.value = 210;
    lfoAmpGain.gain.value = 0.25;
    lfo.connect(lfoFreqGain);
    lfoFreqGain.connect(filter.frequency);
    lfo.connect(lfoAmpGain);
    lfoAmpGain.connect(gain.gain);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'wind_2') {
    // Sweeping canyon gusts with dual non-harmonic modulation
    const { filter, gain } = addLoopingNoise('pink', 'bandpass', 520, 2.3, 0.68);
    addLoopingNoise('brown', 'lowpass', 280, 0.65, 0.62);
    const lfo1 = ctx.createOscillator();
    const lfo2 = ctx.createOscillator();
    const fMod = ctx.createGain();
    const aMod = ctx.createGain();
    lfo1.type = 'sine';
    lfo1.frequency.value = 0.21;
    lfo2.type = 'sine';
    lfo2.frequency.value = 0.085;
    fMod.gain.value = 340;
    aMod.gain.value = 0.36;
    lfo1.connect(fMod);
    lfo2.connect(aMod);
    fMod.connect(filter.frequency);
    aMod.connect(gain.gain);
    lfo1.start();
    lfo2.start();
    sources.push(lfo1, lfo2);
  } else if (soundId === 'snow_wind') {
    const { filter, gain } = addLoopingNoise('pink', 'bandpass', 580, 2.8, 0.62);
    addLoopingNoise('brown', 'lowpass', 180, 0.55, 0.6);
    const lfo = ctx.createOscillator();
    const lfoFreq = ctx.createGain();
    const lfoAmp = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.19;
    lfoFreq.gain.value = 340;
    lfoAmp.gain.value = 0.34;
    lfo.connect(lfoFreq);
    lfoFreq.connect(filter.frequency);
    lfo.connect(lfoAmp);
    lfoAmp.connect(gain.gain);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'desert_wind') {
    const { filter, gain } = addLoopingNoise('pink', 'bandpass', 260, 1.4, 0.52);
    addLoopingNoise('brown', 'lowpass', 140, 0.6, 0.42);
    const lfo = ctx.createOscillator();
    const lfoFreq = ctx.createGain();
    const lfoAmp = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    lfoFreq.gain.value = 120;
    lfoAmp.gain.value = 0.22;
    lfo.connect(lfoFreq);
    lfoFreq.connect(filter.frequency);
    lfo.connect(lfoAmp);
    lfoAmp.connect(gain.gain);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'waves') {
    const { filter, gain } = addLoopingNoise('pink', 'lowpass', 620, 0.7, 0.65);
    addLoopingNoise('brown', 'lowpass', 180, 0.5, 0.55);
    const lfo = ctx.createOscillator();
    const lfoAmp = ctx.createGain();
    const lfoCutoff = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    lfoAmp.gain.value = 0.42;
    lfoCutoff.gain.value = 460;
    lfo.connect(lfoAmp);
    lfoAmp.connect(gain.gain);
    lfo.connect(lfoCutoff);
    lfoCutoff.connect(filter.frequency);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'waves_2') {
    // Faster shoreline tide with bright pebble/foam wash on each wave crest
    const { filter, gain } = addLoopingNoise('pink', 'lowpass', 920, 0.65, 0.58);
    const foam = addLoopingNoise('white', 'bandpass', 2600, 0.9, 0.18);
    addLoopingNoise('brown', 'lowpass', 170, 0.5, 0.5);
    const lfo = ctx.createOscillator();
    const lfoAmp = ctx.createGain();
    const lfoFoam = ctx.createGain();
    const lfoCutoff = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.18;
    lfoAmp.gain.value = 0.36;
    lfoFoam.gain.value = 0.14;
    lfoCutoff.gain.value = 620;
    lfo.connect(lfoAmp);
    lfoAmp.connect(gain.gain);
    lfo.connect(lfoFoam);
    lfoFoam.connect(foam.gain.gain);
    lfo.connect(lfoCutoff);
    lfoCutoff.connect(filter.frequency);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'river') {
    const { filter } = addLoopingNoise('pink', 'bandpass', 920, 0.65, 0.75);
    addLoopingNoise('brown', 'lowpass', 420, 0.6, 0.65);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.35;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'river_2') {
    // Rushing rocky mountain rapids with frothy foam + splash droplets
    const { filter } = addLoopingNoise('pink', 'bandpass', 1300, 0.55, 0.82);
    addLoopingNoise('brown', 'lowpass', 320, 0.6, 0.75);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.65;
    lfoGain.gain.value = 310;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    sources.push(lfo);
    spawnDrop(850, 2600, 80, 220, 0.048);
  } else if (soundId === 'brook') {
    const { filter } = addLoopingNoise('pink', 'bandpass', 1350, 0.9, 0.55);
    addLoopingNoise('brown', 'lowpass', 360, 0.6, 0.35);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 1.6;
    lfoGain.gain.value = 380;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    sources.push(lfo);
    spawnDrop(900, 2200, 140, 380, 0.04);
  } else if (soundId === 'waterfall') {
    addLoopingNoise('pink', 'lowpass', 1450, 0.5, 0.85);
    addLoopingNoise('brown', 'lowpass', 240, 0.7, 0.7);
  } else if (soundId === 'waterfall_2') {
    // Deep canyon falls: heavier sub-bass cascade + wide spray mist
    addLoopingNoise('brown', 'lowpass', 175, 0.65, 0.95);
    addLoopingNoise('pink', 'bandpass', 1800, 0.45, 0.85);
    addLoopingNoise('white', 'highpass', 3200, 0.5, 0.22);
  } else if (soundId === 'fire') {
    const crackleBuf = createFireCrackleBuffer(ctx, 6);
    addLoopingNoise('brown', 'bandpass', 750, 0.5, 0.9, crackleBuf);
    addLoopingNoise('brown', 'lowpass', 200, 0.6, 0.5);
  } else if (soundId === 'fire_2') {
    // Open desert campfire: livelier snap & crackle + subtle night breeze
    const crackleBuf = createFireCrackleBuffer(ctx, 4.5);
    addLoopingNoise('brown', 'bandpass', 1100, 0.55, 1.05, crackleBuf);
    addLoopingNoise('pink', 'lowpass', 280, 0.6, 0.62);
    addLoopingNoise('pink', 'bandpass', 340, 1.6, 0.22);
  } else if (soundId === 'leaves') {
    const { filter, gain } = addLoopingNoise('pink', 'highpass', 1650, 0.8, 0.48);
    addLoopingNoise('brown', 'lowpass', 240, 0.6, 0.25);
    const lfo = ctx.createOscillator();
    const gMod = ctx.createGain();
    const fMod = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.22;
    gMod.gain.value = 0.26;
    fMod.gain.value = 500;
    lfo.connect(gMod);
    gMod.connect(gain.gain);
    lfo.connect(fMod);
    fMod.connect(filter.frequency);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'leaves_2') {
    // Dense woodland canopy rustle with slower deeper air gusts
    const { filter, gain } = addLoopingNoise('pink', 'bandpass', 1200, 0.55, 0.62);
    addLoopingNoise('brown', 'lowpass', 260, 0.6, 0.42);
    const lfo = ctx.createOscillator();
    const gMod = ctx.createGain();
    const fMod = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.15;
    gMod.gain.value = 0.3;
    fMod.gain.value = 650;
    lfo.connect(gMod);
    gMod.connect(gain.gain);
    lfo.connect(fMod);
    fMod.connect(filter.frequency);
    lfo.start();
    sources.push(lfo);
  } else if (soundId === 'thunder') {
    addLoopingNoise('pink', 'bandpass', 1500, 0.6, 0.42);
    const triggerRumble = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const rumbleBuf = createNoiseBuffer(ctx, 3.8, 'brown');
      const src = ctx.createBufferSource();
      src.buffer = rumbleBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(175, now);
      lp.frequency.exponentialRampToValueAtTime(55, now + 3.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(1.15, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + 3.7);
      src.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + 3.8);
      timers.push(window.setTimeout(triggerRumble, 5500 + Math.random() * 6500));
    };
    timers.push(window.setTimeout(triggerRumble, 500));
  } else if (soundId === 'thunder_2') {
    // Close storm: steady heavy rain + sharp thunderclap decay
    addLoopingNoise('pink', 'bandpass', 1600, 0.5, 0.72);
    addLoopingNoise('brown', 'lowpass', 280, 0.7, 0.55);
    const triggerCrack = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const buf = createNoiseBuffer(ctx, 4.2, 'brown');
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, now);
      lp.frequency.exponentialRampToValueAtTime(48, now + 3.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(1.35, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 4.1);
      src.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + 4.2);
      timers.push(window.setTimeout(triggerCrack, 4200 + Math.random() * 4800));
    };
    timers.push(window.setTimeout(triggerCrack, 250));
  } else if (soundId === 'birds') {
    addLoopingNoise('pink', 'bandpass', 1100, 0.6, 0.14);
    spawnBirds(2650, 4550, 900, 2900, 0.075);
  } else if (soundId === 'morning_forest') {
    const { gain } = addLoopingNoise('pink', 'highpass', 1500, 0.7, 0.22);
    addLoopingNoise('brown', 'lowpass', 220, 0.6, 0.22);
    const lfo = ctx.createOscillator();
    const gMod = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.18;
    gMod.gain.value = 0.12;
    lfo.connect(gMod);
    gMod.connect(gain.gain);
    lfo.start();
    sources.push(lfo);
    spawnBirds(2400, 4600, 750, 2200, 0.07);
  } else if (soundId === 'birds_3') {
    // Warm garden doves (gentle coos) + soft distant finches
    addLoopingNoise('pink', 'bandpass', 900, 0.7, 0.12);
    const scheduleDove = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const coos = [
        { offset: 0, dur: 0.32, f1: 495, f2: 430 },
        { offset: 0.45, dur: 0.24, f1: 455, f2: 410 },
        { offset: 0.82, dur: 0.44, f1: 440, f2: 375 },
      ];
      for (const c of coos) {
        const t0 = now + c.offset;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(c.f1, t0);
        osc.frequency.exponentialRampToValueAtTime(c.f2, t0 + c.dur);
        lp.type = 'lowpass';
        lp.frequency.value = 850;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.075, t0 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + c.dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + c.dur + 0.02);
      }
      timers.push(window.setTimeout(scheduleDove, 3600 + Math.random() * 3400));
    };
    timers.push(window.setTimeout(scheduleDove, 300));
    spawnBirds(3100, 4800, 1500, 3600, 0.045);
  } else if (soundId === 'seagulls') {
    // Distant surf wash + occasional distant coastal gull calls
    const { gain } = addLoopingNoise('pink', 'lowpass', 480, 0.6, 0.45);
    const lfo = ctx.createOscillator();
    const lfoAmp = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.12;
    lfoAmp.gain.value = 0.28;
    lfo.connect(lfoAmp);
    lfoAmp.connect(gain.gain);
    lfo.start();
    sources.push(lfo);

    const scheduleGull = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const calls = 1 + Math.floor(Math.random() * 2);
      for (let c = 0; c < calls; c++) {
        const t0 = now + c * 0.45;
        const dur = 0.28;
        const osc = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        const startF = 1150 + Math.random() * 250;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(startF, t0);
        osc.frequency.exponentialRampToValueAtTime(startF * 1.28, t0 + 0.09);
        osc.frequency.exponentialRampToValueAtTime(startF * 0.72, t0 + dur);
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 1.6;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      }
      timers.push(window.setTimeout(scheduleGull, 3200 + Math.random() * 4200));
    };
    timers.push(window.setTimeout(scheduleGull, 450));
  } else if (soundId === 'cricket') {
    addLoopingNoise('brown', 'lowpass', 240, 0.6, 0.18);
    const scheduleCricket = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      for (let p = 0; p < 4; p++) {
        const t0 = now + p * 0.042;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = 4350 + Math.random() * 140;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.055, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.032);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + 0.035);
      }
      timers.push(window.setTimeout(scheduleCricket, 650 + Math.random() * 550));
    };
    timers.push(window.setTimeout(scheduleCricket, 150));
  } else if (soundId === 'cricket_2') {
    // Rich summer dusk insect chorus (dual alternating pitches + soft field air)
    addLoopingNoise('pink', 'bandpass', 500, 0.7, 0.16);
    const scheduleLayer = (baseFreq: number, pulses: number, delayBase: number) => {
      const tick = () => {
        if (stopped) return;
        const now = ctx.currentTime;
        for (let p = 0; p < pulses; p++) {
          const t0 = now + p * 0.038;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = baseFreq + Math.random() * 120;
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.045, t0 + 0.007);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.028);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(t0);
          osc.stop(t0 + 0.032);
        }
        timers.push(window.setTimeout(tick, delayBase + Math.random() * 480));
      };
      timers.push(window.setTimeout(tick, Math.random() * 350));
    };
    scheduleLayer(3820, 5, 520);
    scheduleLayer(4720, 3, 780);
  } else if (soundId === 'frogs') {
    // Still marsh air + low textured pond frog croaks
    addLoopingNoise('brown', 'lowpass', 210, 0.6, 0.22);
    const scheduleFrog = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const croaks = 2 + Math.floor(Math.random() * 2);
      for (let c = 0; c < croaks; c++) {
        const t0 = now + c * 0.18;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160 + Math.random() * 40, t0);
        osc.frequency.exponentialRampToValueAtTime(110, t0 + 0.12);
        lp.type = 'lowpass';
        lp.frequency.value = 480;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.06, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        osc.connect(lp);
        lp.connect(g);
        g.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + 0.14);
      }
      timers.push(window.setTimeout(scheduleFrog, 2200 + Math.random() * 3200));
    };
    timers.push(window.setTimeout(scheduleFrog, 300));
  } else if (soundId === 'owl') {
    addLoopingNoise('pink', 'bandpass', 650, 0.8, 0.16);
    const scheduleOwl = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const hoots = [
        { offset: 0, dur: 0.28, f1: 390, f2: 365 },
        { offset: 0.42, dur: 0.58, f1: 375, f2: 340 },
      ];
      for (const h of hoots) {
        const t0 = now + h.offset;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(h.f1, t0);
        osc.frequency.linearRampToValueAtTime(h.f2, t0 + h.dur);
        filter.type = 'lowpass';
        filter.frequency.value = 700;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.11, t0 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + h.dur);
        osc.connect(filter);
        filter.connect(g);
        g.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + h.dur + 0.02);
      }
      timers.push(window.setTimeout(scheduleOwl, 3800 + Math.random() * 3400));
    };
    timers.push(window.setTimeout(scheduleOwl, 400));
  } else if (soundId === 'owl_2') {
    // Cool night breeze + triple-note woodland owl call
    addLoopingNoise('pink', 'bandpass', 420, 1.4, 0.24);
    const scheduleOwl2 = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const hoots = [
        { offset: 0, dur: 0.24, f1: 470, f2: 445 },
        { offset: 0.34, dur: 0.22, f1: 460, f2: 435 },
        { offset: 0.68, dur: 0.55, f1: 445, f2: 395 },
      ];
      for (const h of hoots) {
        const t0 = now + h.offset;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(h.f1, t0);
        osc.frequency.linearRampToValueAtTime(h.f2, t0 + h.dur);
        filter.type = 'lowpass';
        filter.frequency.value = 780;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.095, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + h.dur);
        osc.connect(filter);
        filter.connect(g);
        g.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + h.dur + 0.02);
      }
      timers.push(window.setTimeout(scheduleOwl2, 4200 + Math.random() * 3800));
    };
    timers.push(window.setTimeout(scheduleOwl2, 350));
  }

  return {
    setVolume: (nextVol: number) => {
      if (stopped) return;
      const safe = Math.max(0, Math.min(1, nextVol));
      masterGain.gain.setTargetAtTime(safe * 0.55, ctx.currentTime, 0.05);
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      for (const id of timers) clearTimeout(id);
      for (const src of sources) {
        try {
          src.stop();
        } catch {
          // ignore
        }
      }
      try {
        masterGain.disconnect();
      } catch {
        // ignore
      }
    },
  };
}
