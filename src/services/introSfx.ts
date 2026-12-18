// Pure tonal Web Audio UI sound effect for the page-change logo intro.
// Zero noise buffers, zero music — just a clean soft pop + tactile toggle click.

let sharedAudioCtx: AudioContext | null = null;
let activeNodes: Array<{ node: AudioScheduledSourceNode; gain: GainNode }> = [];
let activeCleanupTimer: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay restriction before user interaction
    });
  }
  return sharedAudioCtx;
}

export function stopLogoIntroSfx(): void {
  if (activeCleanupTimer !== null) {
    window.clearTimeout(activeCleanupTimer);
    activeCleanupTimer = null;
  }
  const ctx = sharedAudioCtx;
  const now = ctx ? ctx.currentTime : 0;
  for (const { node, gain } of activeNodes) {
    try {
      if (ctx) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
      }
      node.stop(now + 0.03);
    } catch {
      // Ignore already-stopped nodes
    }
  }
  activeNodes = [];
}

/**
 * Plays a clean, subtle two-part tactile UI sound effect matched to the animated logo:
 * 1) Soft rounded pop as the emblem enters (~140ms)
 * 2) Tactile toggle slide click + soft warm harmonic lock (~480ms)
 */
export function playLogoIntroSfx(playbackRate = 1.65): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  stopLogoIntroSfx();

  const schedule = () => {
    if (ctx.state !== 'running') return;
    const scale = 1 / playbackRate;
    const now = ctx.currentTime;

  // 1. Soft rounded emblem pop
  const popStart = now + 0.14;
  const popOsc = ctx.createOscillator();
  popOsc.type = 'sine';
  popOsc.frequency.setValueAtTime(165, popStart);
  popOsc.frequency.exponentialRampToValueAtTime(260, popStart + 0.055);

  const popGain = ctx.createGain();
  popGain.gain.setValueAtTime(0.0001, popStart);
  popGain.gain.linearRampToValueAtTime(0.045, popStart + 0.012);
  popGain.gain.exponentialRampToValueAtTime(0.0001, popStart + 0.095);

  popOsc.connect(popGain);
  popGain.connect(ctx.destination);
  popOsc.start(popStart);
  popOsc.stop(popStart + 0.1);
  activeNodes.push({ node: popOsc, gain: popGain });

  // 2. Tactile toggle click + delicate crystalline settle aligned with the toggle slide
  const toggleAt = now + Math.max(0.47, 0.8 * scale);

  const clickOsc = ctx.createOscillator();
  clickOsc.type = 'triangle';
  clickOsc.frequency.setValueAtTime(520, toggleAt);
  clickOsc.frequency.exponentialRampToValueAtTime(840, toggleAt + 0.036);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.0001, toggleAt);
  clickGain.gain.linearRampToValueAtTime(0.042, toggleAt + 0.005);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, toggleAt + 0.08);

  clickOsc.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickOsc.start(toggleAt);
  clickOsc.stop(toggleAt + 0.085);
  activeNodes.push({ node: clickOsc, gain: clickGain });

  const lockOsc = ctx.createOscillator();
  lockOsc.type = 'sine';
  lockOsc.frequency.setValueAtTime(1120, toggleAt + 0.018);

  const lockGain = ctx.createGain();
  lockGain.gain.setValueAtTime(0.0001, toggleAt + 0.018);
  lockGain.gain.linearRampToValueAtTime(0.022, toggleAt + 0.028);
  lockGain.gain.exponentialRampToValueAtTime(0.0001, toggleAt + 0.19);

  lockOsc.connect(lockGain);
  lockGain.connect(ctx.destination);
  lockOsc.start(toggleAt + 0.018);
  lockOsc.stop(toggleAt + 0.2);
  activeNodes.push({ node: lockOsc, gain: lockGain });

    activeCleanupTimer = window.setTimeout(() => {
      activeNodes = [];
      activeCleanupTimer = null;
    }, 1500);
  };

  if (ctx.state === 'running') {
    schedule();
  } else {
    void ctx.resume().then(schedule).catch(() => {
      // Ignore browser autoplay restrictions
    });
  }
}
