import { describe, expect, it } from 'vitest';
import { tokens } from '../theme';
import { THEMES } from '../themes/activeTheme';
import { melody, SOUND_NAMES, soundLength } from './sounds';

const themeSounds = Object.values(THEMES).flatMap(({ id, sounds }) => SOUND_NAMES.map((name) => [id, name, sounds[name]] as const));

describe('theme sounds (SPEC §8.3)', () => {
  it.each(themeSounds)('%s: %s is a short, playable sound', (_theme, _name, recipe) => {
    expect(recipe.length).toBeGreaterThan(0);
    expect(soundLength(recipe)).toBeLessThanOrEqual(3);
    for (const layer of recipe) {
      expect(layer.at ?? 0).toBeGreaterThanOrEqual(0);
      expect(layer.duration).toBeGreaterThan(layer.attack ?? 0.004);
      expect(layer.gain).toBeGreaterThan(0);
      expect(layer.gain).toBeLessThanOrEqual(1);
      for (const frequency of [layer.from, layer.to]) {
        expect(frequency).toBeGreaterThanOrEqual(20);
        expect(frequency).toBeLessThanOrEqual(20000);
      }
    }
  });

  it.each(Object.values(THEMES))('$id: the whistle is over when the shell lands', ({ sounds }) => {
    expect(soundLength(sounds.whistle)).toBeLessThanOrEqual(tokens.timings.shellFlightMs / 1000);
  });

  it('gives the themes different sounds', () => {
    for (const name of SOUND_NAMES) expect(THEMES.classic.sounds[name]).not.toEqual(THEMES.pirate.sounds[name]);
  });
});

describe('volumes', () => {
  it.each(SOUND_NAMES)('%s is audible and within range', (name) => {
    expect(tokens.audio.volumes[name]).toBeGreaterThan(0);
    expect(tokens.audio.volumes[name]).toBeLessThanOrEqual(1);
  });

  it('keeps enemy guns quieter than your own', () => {
    expect(tokens.audio.volumes.enemyGun).toBeLessThan(tokens.audio.volumes.gun);
  });
});

describe('melody', () => {
  it('spaces notes evenly and holds their pitch', () => {
    const notes = melody([400, 500], 0.2, { wave: 'sine', duration: 0.3, gain: 0.5 });
    expect(notes.map(({ at, from, to }) => [at, from, to])).toEqual([[0, 400, 400], [0.2, 500, 500]]);
    expect(soundLength(notes)).toBeCloseTo(0.5);
  });
});

describe('soundLength', () => {
  it('is zero for an empty sound', () => {
    expect(soundLength([])).toBe(0);
  });
});
