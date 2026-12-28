import type { SoundRecipe, ThemeSounds } from '../audio/sounds';

/** A ship's bell: a fundamental with the uneven overtones that make it ring like metal. */
function bell(frequency: number, at: number, duration: number, gain: number): SoundRecipe {
  return [
    { kind: 'tone', wave: 'sine', from: frequency, to: frequency, at, duration, gain },
    { kind: 'tone', wave: 'sine', from: frequency * 2.76, to: frequency * 2.76, at, duration: duration * 0.5, gain: gain * 0.45 },
    { kind: 'tone', wave: 'sine', from: frequency * 5.4, to: frequency * 5.4, at, duration: duration * 0.2, gain: gain * 0.25 },
  ];
}

/** A knuckle on a plank. */
function knock(pitch: number, at: number, gain: number): SoundRecipe {
  return [
    { kind: 'tone', wave: 'triangle', from: pitch, to: pitch * 0.45, at, duration: 0.08, gain },
    { kind: 'noise', filter: 'bandpass', from: pitch * 2.6, to: pitch * 1.6, q: 3, at, duration: 0.05, gain: gain * 0.8 },
  ];
}

/** Black-powder cannon, timber and a ship's bell. */
export const pirateSounds: ThemeSounds = {
  gun: [
    { kind: 'noise', filter: 'lowpass', from: 1200, to: 90, duration: 0.85, gain: 1, attack: 0.008 },
    { kind: 'tone', wave: 'sine', from: 84, to: 28, duration: 0.7, gain: 1 },
    { kind: 'noise', filter: 'bandpass', from: 700, to: 220, at: 0.1, duration: 0.7, gain: 0.4, attack: 0.05 },
  ],
  enemyGun: [
    { kind: 'noise', filter: 'lowpass', from: 300, to: 70, duration: 0.95, gain: 1, attack: 0.03 },
    { kind: 'tone', wave: 'sine', from: 58, to: 28, duration: 0.75, gain: 0.7, attack: 0.03 },
  ],
  whistle: [
    { kind: 'noise', filter: 'bandpass', from: 1500, to: 420, q: 3, duration: 0.42, gain: 1, attack: 0.14 },
    { kind: 'tone', wave: 'sine', from: 820, to: 330, duration: 0.42, gain: 0.22, attack: 0.14 },
  ],
  splash: [
    { kind: 'tone', wave: 'sine', from: 150, to: 48, duration: 0.24, gain: 0.8 },
    { kind: 'noise', filter: 'lowpass', from: 2000, to: 300, duration: 0.7, gain: 0.8, attack: 0.03 },
    { kind: 'noise', filter: 'bandpass', from: 3000, to: 1100, at: 0.12, duration: 0.85, gain: 0.35, attack: 0.1 },
  ],
  explosion: [
    { kind: 'noise', filter: 'lowpass', from: 1700, to: 80, duration: 0.9, gain: 1 },
    { kind: 'tone', wave: 'sine', from: 78, to: 27, duration: 0.7, gain: 0.9 },
    // Planks splintering.
    ...knock(520, 0.05, 0.6),
    ...knock(390, 0.13, 0.5),
    ...knock(610, 0.2, 0.4),
  ],
  sink: [
    { kind: 'noise', filter: 'lowpass', from: 1700, to: 110, duration: 0.55, gain: 0.7 },
    ...knock(480, 0.12, 0.6),
    ...knock(350, 0.26, 0.6),
    { kind: 'noise', filter: 'lowpass', from: 1900, to: 50, at: 0.36, duration: 2, gain: 1 },
    { kind: 'tone', wave: 'sine', from: 72, to: 24, at: 0.36, duration: 1.6, gain: 1 },
    // The hull creaking, then the sea closing over it.
    { kind: 'noise', filter: 'bandpass', from: 420, to: 170, q: 14, at: 0.7, duration: 1.2, gain: 0.8, attack: 0.3 },
    { kind: 'noise', filter: 'bandpass', from: 1400, to: 380, at: 1.2, duration: 1.4, gain: 0.35, attack: 0.5 },
  ],
  place: [...knock(300, 0, 1), ...knock(220, 0.09, 0.7)],
  rotate: [
    { kind: 'noise', filter: 'bandpass', from: 480, to: 820, q: 12, duration: 0.18, gain: 1, attack: 0.05 },
    ...knock(420, 0.13, 0.4),
  ],
  invalid: [...knock(150, 0, 1), ...knock(120, 0.12, 1)],
  click: knock(440, 0, 0.9),
  win: [...bell(659.25, 0, 0.9, 0.6), ...bell(659.25, 0.24, 0.9, 0.6), ...bell(880, 0.6, 1.8, 0.7)],
  lose: [...bell(293.66, 0, 1.6, 0.7), ...bell(246.94, 0.9, 2, 0.7)],
};
