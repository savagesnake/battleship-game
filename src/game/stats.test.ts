import { describe, expect, it } from 'vitest';
import type { GameState } from '../schemas/game';
import { DEMO_VIEW } from './demoView';
import { formatAccuracy, formatStats, statsFor } from './stats';

const withShots = (results: ('hit' | 'miss')[]): GameState => ({
  mode: 'vsComputer',
  players: {
    player1: { fleet: DEMO_VIEW.fleet, shots: results.map((result, i) => ({ coord: { row: 0, col: i }, result })) },
    player2: { fleet: DEMO_VIEW.fleet, shots: [] },
  },
  turn: 'player1',
  winner: null,
});

describe('statsFor', () => {
  it('counts shots and hits and computes accuracy', () => {
    expect(statsFor(withShots(['hit', 'miss', 'miss', 'hit', 'hit']), 'player1')).toEqual({ shots: 5, hits: 3, accuracy: 0.6 });
  });

  it('is zero accuracy with no shots', () => {
    expect(statsFor(withShots([]), 'player2')).toEqual({ shots: 0, hits: 0, accuracy: 0 });
  });
});

describe('formatAccuracy', () => {
  it('rounds to a whole percentage', () => {
    expect(formatAccuracy(0)).toBe('0%');
    expect(formatAccuracy(1)).toBe('100%');
    expect(formatAccuracy(17 / 42)).toBe('40%');
    expect(formatAccuracy(2 / 3)).toBe('67%');
  });
});

describe('formatStats', () => {
  it('formats one line', () => {
    expect(formatStats('You', { shots: 42, hits: 17, accuracy: 17 / 42 })).toBe('You — shots: 42 · hits: 17 · accuracy: 40%');
  });
});
