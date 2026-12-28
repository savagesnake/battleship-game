/** Every sound in the game (SPEC §8.3). Each theme says how its own version is built. */
export const SOUND_NAMES = [
  'gun',
  'enemyGun',
  'whistle',
  'splash',
  'explosion',
  'sink',
  'place',
  'rotate',
  'invalid',
  'click',
  'win',
  'lose',
] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

interface LayerBase {
  /** Seconds after the sound starts. */
  at?: number;
  /** Seconds, attack included; the layer fades out over what's left after the attack. */
  duration: number;
  /** Loudness against the sound's other layers, 0 to 1. */
  gain: number;
  /** Seconds to reach full loudness. Short is a bang, long is a swell. */
  attack?: number;
}

/** A pitched layer that slides between two frequencies (Hz). */
export interface ToneLayer extends LayerBase {
  kind: 'tone';
  wave: 'sine' | 'triangle' | 'square' | 'sawtooth';
  from: number;
  to: number;
}

/** Filtered noise, for blasts, water and wood; the filter slides between two frequencies (Hz). */
export interface NoiseLayer extends LayerBase {
  kind: 'noise';
  filter: 'lowpass' | 'bandpass' | 'highpass';
  from: number;
  to: number;
  /** Filter sharpness: higher is more pitched. */
  q?: number;
}

export type SoundLayer = ToneLayer | NoiseLayer;
export type SoundRecipe = readonly SoundLayer[];
export type ThemeSounds = Readonly<Record<SoundName, SoundRecipe>>;

/** Notes played one after another, `step` seconds apart. */
export function melody(
  frequencies: readonly number[],
  step: number,
  note: Omit<ToneLayer, 'kind' | 'from' | 'to' | 'at'>,
): ToneLayer[] {
  return frequencies.map((frequency, i) => ({ kind: 'tone', ...note, from: frequency, to: frequency, at: i * step }));
}

/** When the last layer has faded out, in seconds. */
export function soundLength(recipe: SoundRecipe): number {
  return Math.max(0, ...recipe.map(({ at = 0, duration }) => at + duration));
}
