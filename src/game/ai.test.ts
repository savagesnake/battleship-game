import { describe, expect, it } from 'vitest';
import type { Shot } from '../schemas/shot';
import { chooseShot } from './ai';
import { createSeededRandom } from './random';

describe('chooseShot', () => {
  it('never repeats a cell and covers the whole board in 100 shots', () => {
    const random = createSeededRandom(11);
    const shots: Shot[] = [];
    for (let i = 0; i < 100; i++) {
      const coord = chooseShot(shots, random);
      expect(shots.some((s) => s.coord.row === coord.row && s.coord.col === coord.col)).toBe(false);
      shots.push({ coord, result: 'miss' });
    }
    expect(new Set(shots.map((s) => `${s.coord.row},${s.coord.col}`)).size).toBe(100);
  });

  it('is deterministic for a seed', () => {
    expect(chooseShot([], createSeededRandom(4))).toEqual(chooseShot([], createSeededRandom(4)));
  });

  it('picks the only remaining cell', () => {
    const shots: Shot[] = [];
    for (let row = 0; row < 10; row++) for (let col = 0; col < 10; col++) if (row !== 7 || col !== 3) shots.push({ coord: { row, col }, result: 'miss' });
    expect(chooseShot(shots, createSeededRandom(1))).toEqual({ row: 7, col: 3 });
  });

  it('throws when the board is full', () => {
    const shots: Shot[] = [];
    for (let row = 0; row < 10; row++) for (let col = 0; col < 10; col++) shots.push({ coord: { row, col }, result: 'miss' });
    expect(() => chooseShot(shots, createSeededRandom(1))).toThrow();
  });
});
