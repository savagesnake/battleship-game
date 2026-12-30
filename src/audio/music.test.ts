import { describe, expect, it } from 'vitest';
import { tokens } from '../theme';
import { THEMES } from '../themes/activeTheme';
import { SONG } from '../themes/assets';
import { soundLength } from './sounds';

const musicOnDisk = Object.keys(import.meta.glob('/public/music/*.mp3'));
const { music, volumes } = tokens.audio;

describe('song (SPEC §8.3)', () => {
  it('exists in public/', () => {
    expect(musicOnDisk).toContain(`/public/${SONG.path}`);
  });

  it('is set below every battle sound', () => {
    const { gun, enemyGun, whistle, splash, explosion, sink } = volumes;
    expect(music.volume).toBeGreaterThan(0);
    expect(music.volume).toBeLessThan(Math.min(gun, enemyGun, whistle, splash, explosion, sink));
  });
});

describe('dip for the win and lose tunes', () => {
  it('is quieter than the music and both tunes', () => {
    expect(music.dip.volume).toBeLessThan(Math.min(music.volume, volumes.win, volumes.lose));
  });

  it.each(Object.values(THEMES).map((theme) => [theme.id, theme.sounds] as const))('outlasts both %s tunes', (_id, sounds) => {
    for (const tune of [sounds.win, sounds.lose]) expect(music.dip.holdMs).toBeGreaterThanOrEqual(soundLength(tune) * 1000);
  });
});
