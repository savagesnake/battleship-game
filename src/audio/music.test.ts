import { describe, expect, it } from 'vitest';
import { tokens } from '../theme';
import { BATTLE_SONG } from '../themes/assets';

const musicOnDisk = Object.keys(import.meta.glob('/public/music/*.mp3'));

describe('battle song (SPEC §8.3)', () => {
  it('exists in public/', () => {
    expect(musicOnDisk).toContain(`/public/${BATTLE_SONG.path}`);
  });
});

describe('music level', () => {
  const { music, volumes } = tokens.audio;

  it('is set below every battle sound', () => {
    const { gun, enemyGun, whistle, splash, explosion, sink } = volumes;
    expect(music.volume).toBeGreaterThan(0);
    expect(music.volume).toBeLessThan(Math.min(gun, enemyGun, whistle, splash, explosion, sink));
  });

  it('has faded out before the game-over tune', () => {
    const { gameOverDelayMs, surrenderRevealMs } = tokens.timings;
    expect(music.fadeOutMs).toBeLessThanOrEqual(Math.min(gameOverDelayMs, surrenderRevealMs));
  });
});
