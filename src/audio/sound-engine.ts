import { MUSIC_SRC, MUSIC_VOLUME } from '../app-config.ts';

export type Sfx = 'move' | 'confirm' | 'chime' | 'fanfare' | 'jingle' | 'charge' | 'chargeLong';

type Note = readonly [frequency: number, start: number, length: number];

/** A drum roll that speeds up and rises in pitch over `seconds`, for the suspense. */
function charge(seconds: number): Note[] {
  const notes: Note[] = [];
  for (let t = 0, gap = 0.16; t < seconds; t += gap, gap = Math.max(0.035, gap * 0.9)) {
    notes.push([110 * 2 ** ((t / seconds) * 2), t, 0.03]);
  }
  return notes;
}

/** Square-wave notes per effect: [frequency in Hz, start in s, length in s]. */
const SFX_NOTES: Readonly<Record<Sfx, readonly Note[]>> = {
  /** A soft tick. */
  move: [[880, 0, 0.05]],
  /** A rising chirp. */
  confirm: [
    [660, 0, 0.06],
    [990, 0.06, 0.09],
  ],
  /** Rare and Epic reveal: two bright notes (E6, A6). */
  chime: [
    [1319, 0, 0.1],
    [1760, 0.1, 0.3],
  ],
  /** Legendary reveal: a C major arpeggio held at the top. */
  fanfare: [
    [523, 0, 0.1],
    [659, 0.1, 0.1],
    [784, 0.2, 0.1],
    [1047, 0.3, 0.5],
  ],
  /** Suspense before a Legendary (1.5 s) and a Mythical (2.2 s). */
  charge: charge(1.5),
  chargeLong: charge(2.2),
  /** Mythical reveal: a quick run up, a dip, and a long high note. */
  jingle: [
    [784, 0, 0.07],
    [988, 0.07, 0.07],
    [1175, 0.14, 0.07],
    [1568, 0.21, 0.07],
    [1319, 0.32, 0.1],
    [1568, 0.44, 0.6],
  ],
};

const FADE_IN = 1.2;
const FADE_OUT = 0.6;

/**
 * Music and interface sounds behind one on/off switch.
 *
 * Browsers block audio until the page receives a user gesture, so nothing plays before
 * `unlock()` is called from one. Music and effects go through a Web Audio gain node,
 * which gives smooth fades everywhere (iOS ignores HTMLMediaElement.volume).
 */
export class SoundEngine {
  private context: AudioContext | null = null;
  private music: HTMLAudioElement | null = null;
  private musicGain: GainNode | null = null;
  private stopTimer = 0;
  private unlocked = false;
  private enabled: boolean;

  constructor(enabled: boolean) {
    this.enabled = enabled;
  }

  /** Call from a user gesture (click, key press, tap). */
  unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    this.sync();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.sync();
  }

  playSfx(kind: Sfx): void {
    if (!this.enabled || !this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    for (const [freq, start, length] of SFX_NOTES[kind]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + start;
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + length + 0.02);
    }
  }

  dispose(): void {
    window.clearTimeout(this.stopTimer);
    this.music?.pause();
    void this.context?.close();
    this.context = null;
    this.music = null;
  }

  private sync(): void {
    if (this.enabled && this.unlocked) this.fadeMusicIn();
    else this.fadeMusicOut();
  }

  private ensureContext(): AudioContext | null {
    if (!this.context) {
      try {
        this.context = new AudioContext();
      } catch {
        return null;
      }
    }
    if (this.context.state === 'suspended') void this.context.resume();
    return this.context;
  }

  private fadeMusicIn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.music || !this.musicGain) {
      this.music = new Audio(MUSIC_SRC);
      this.music.loop = true;
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0;
      ctx.createMediaElementSource(this.music).connect(this.musicGain).connect(ctx.destination);
    }
    window.clearTimeout(this.stopTimer);
    const gain = this.musicGain.gain;
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setValueAtTime(gain.value, ctx.currentTime);
    gain.linearRampToValueAtTime(MUSIC_VOLUME, ctx.currentTime + FADE_IN);
    this.music.play().catch(() => {
      // Autoplay refused or file missing: stay silent rather than break the page.
    });
  }

  private fadeMusicOut(): void {
    const ctx = this.context;
    const music = this.music;
    const gainNode = this.musicGain;
    if (!ctx || !music || !gainNode) return;
    const gain = gainNode.gain;
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setValueAtTime(gain.value, ctx.currentTime);
    gain.linearRampToValueAtTime(0, ctx.currentTime + FADE_OUT);
    window.clearTimeout(this.stopTimer);
    this.stopTimer = window.setTimeout(() => {
      music.pause();
    }, FADE_OUT * 1000);
  }
}
