import { describe, expect, it } from 'vitest';
import { GameOverSchema, PlayerStatsSchema } from './gameOver';

const stats = { shots: 42, hits: 17, accuracy: 17 / 42 };
const valid = { mode: 'vsComputer', winner: 'player1', endReason: 'allSunk', stats: { player1: stats, player2: { shots: 41, hits: 12, accuracy: 12 / 41 } } };

describe('PlayerStatsSchema', () => {
  it('accepts valid stats, including zero shots', () => {
    expect(PlayerStatsSchema.safeParse(stats).success).toBe(true);
    expect(PlayerStatsSchema.safeParse({ shots: 0, hits: 0, accuracy: 0 }).success).toBe(true);
  });

  it.each([
    ['more hits than shots', { shots: 3, hits: 4, accuracy: 1 }],
    ['negative shots', { shots: -1, hits: 0, accuracy: 0 }],
    ['accuracy over 1', { shots: 2, hits: 2, accuracy: 1.5 }],
    ['fractional hits', { shots: 2, hits: 1.5, accuracy: 0.75 }],
  ])('rejects %s', (_label, value) => {
    expect(PlayerStatsSchema.safeParse(value).success).toBe(false);
  });
});

describe('GameOverSchema', () => {
  it('accepts a valid result, including a surrender', () => {
    expect(GameOverSchema.safeParse(valid).success).toBe(true);
    expect(GameOverSchema.safeParse({ ...valid, winner: 'player2', endReason: 'surrender' }).success).toBe(true);
  });

  it.each([
    ['bad winner', { ...valid, winner: 'draw' }],
    ['missing stats', { mode: 'vsComputer', winner: 'player1' }],
    ['bad mode', { ...valid, mode: 'hotSeat' }],
    ['bad end reason', { ...valid, endReason: 'quit' }],
    ['missing end reason', { mode: 'vsComputer', winner: 'player1', stats: valid.stats }],
  ])('rejects %s', (_label, value) => {
    expect(GameOverSchema.safeParse(value).success).toBe(false);
  });
});
