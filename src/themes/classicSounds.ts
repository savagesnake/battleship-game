import { melody, type ThemeSounds } from '../audio/sounds';

/** Heavy naval guns, steel and sonar. */
export const classicSounds: ThemeSounds = {
  gun: [
    { kind: 'noise', filter: 'highpass', from: 3200, to: 2000, duration: 0.07, gain: 0.4 },
    { kind: 'noise', filter: 'lowpass', from: 2000, to: 110, duration: 0.6, gain: 1 },
    { kind: 'tone', wave: 'sine', from: 115, to: 32, duration: 0.5, gain: 0.9 },
  ],
  enemyGun: [
    { kind: 'noise', filter: 'lowpass', from: 420, to: 80, duration: 0.75, gain: 1, attack: 0.02 },
    { kind: 'tone', wave: 'sine', from: 70, to: 32, duration: 0.6, gain: 0.7, attack: 0.02 },
  ],
  whistle: [
    { kind: 'tone', wave: 'sine', from: 1500, to: 520, duration: 0.42, gain: 0.35, attack: 0.1 },
    { kind: 'noise', filter: 'bandpass', from: 2600, to: 900, q: 4, duration: 0.42, gain: 0.7, attack: 0.12 },
  ],
  splash: [
    { kind: 'tone', wave: 'sine', from: 190, to: 60, duration: 0.18, gain: 0.6 },
    { kind: 'noise', filter: 'lowpass', from: 2800, to: 400, duration: 0.55, gain: 0.8, attack: 0.02 },
    { kind: 'noise', filter: 'bandpass', from: 3800, to: 1500, at: 0.08, duration: 0.75, gain: 0.4, attack: 0.08 },
  ],
  explosion: [
    { kind: 'noise', filter: 'lowpass', from: 2600, to: 70, duration: 1.1, gain: 1 },
    { kind: 'tone', wave: 'sine', from: 92, to: 27, duration: 0.85, gain: 1 },
    { kind: 'noise', filter: 'bandpass', from: 1400, to: 300, at: 0.09, duration: 0.6, gain: 0.45 },
  ],
  sink: [
    { kind: 'noise', filter: 'lowpass', from: 2200, to: 120, duration: 0.5, gain: 0.7 },
    { kind: 'noise', filter: 'lowpass', from: 1900, to: 110, at: 0.16, duration: 0.5, gain: 0.7 },
    { kind: 'noise', filter: 'lowpass', from: 2600, to: 50, at: 0.36, duration: 2.1, gain: 1 },
    { kind: 'tone', wave: 'sine', from: 80, to: 24, at: 0.36, duration: 1.7, gain: 1 },
    // Steel groaning as she goes down.
    { kind: 'tone', wave: 'sawtooth', from: 130, to: 48, at: 0.7, duration: 1.7, gain: 0.14, attack: 0.4 },
  ],
  place: [
    { kind: 'tone', wave: 'triangle', from: 230, to: 95, duration: 0.16, gain: 0.9 },
    { kind: 'noise', filter: 'bandpass', from: 1300, to: 700, q: 2, duration: 0.09, gain: 0.7 },
  ],
  rotate: [
    { kind: 'tone', wave: 'triangle', from: 320, to: 460, duration: 0.09, gain: 0.7 },
    { kind: 'noise', filter: 'bandpass', from: 1600, to: 2600, q: 3, duration: 0.09, gain: 0.5 },
  ],
  invalid: [
    { kind: 'tone', wave: 'square', from: 112, to: 88, duration: 0.2, gain: 0.35 },
    { kind: 'tone', wave: 'sine', from: 90, to: 60, duration: 0.22, gain: 0.9 },
  ],
  click: [
    { kind: 'tone', wave: 'sine', from: 1240, to: 1180, duration: 0.16, gain: 0.7 },
    { kind: 'tone', wave: 'sine', from: 1220, to: 1170, at: 0.12, duration: 0.2, gain: 0.18 },
  ],
  win: [
    ...melody([392, 523.25, 659.25, 783.99], 0.16, { wave: 'triangle', duration: 0.5, gain: 0.6, attack: 0.02 }),
    { kind: 'tone', wave: 'triangle', from: 523.25, to: 523.25, at: 0.64, duration: 1.2, gain: 0.4, attack: 0.03 },
    { kind: 'tone', wave: 'triangle', from: 1046.5, to: 1046.5, at: 0.64, duration: 1.2, gain: 0.45, attack: 0.03 },
  ],
  lose: [
    ...melody([392, 349.23, 311.13], 0.28, { wave: 'triangle', duration: 0.55, gain: 0.6, attack: 0.03 }),
    { kind: 'tone', wave: 'triangle', from: 261.63, to: 246.94, at: 0.84, duration: 1.5, gain: 0.6, attack: 0.04 },
    { kind: 'tone', wave: 'sine', from: 65.41, to: 61.74, at: 0.84, duration: 1.5, gain: 0.6, attack: 0.04 },
  ],
};
