import { describe, expect, it } from 'vitest';
import type { PlacedShip } from '../schemas/ship';
import { allShipsSunk, isSunk } from './sunk';

const destroyer: PlacedShip = { name: 'Destroyer', start: { row: 4, col: 4 }, orientation: 'horizontal' };

describe('isSunk', () => {
  it('is false with no shots', () => {
    expect(isSunk(destroyer, [])).toBe(false);
  });

  it('is false when only partly hit', () => {
    expect(isSunk(destroyer, [{ coord: { row: 4, col: 4 }, result: 'hit' }])).toBe(false);
  });

  it('is true when every cell is hit', () => {
    expect(
      isSunk(destroyer, [
        { coord: { row: 4, col: 4 }, result: 'hit' },
        { coord: { row: 4, col: 5 }, result: 'hit' },
      ]),
    ).toBe(true);
  });

  it('ignores misses on the same cells', () => {
    expect(
      isSunk(destroyer, [
        { coord: { row: 4, col: 4 }, result: 'hit' },
        { coord: { row: 4, col: 5 }, result: 'miss' },
      ]),
    ).toBe(false);
  });
});

describe('allShipsSunk', () => {
  const cruiser: PlacedShip = { name: 'Cruiser', start: { row: 0, col: 0 }, orientation: 'vertical' };
  const hits = (cells: [number, number][]) => cells.map(([row, col]) => ({ coord: { row, col }, result: 'hit' as const }));

  it('is false while any ship is afloat', () => {
    expect(allShipsSunk([destroyer, cruiser], hits([[4, 4], [4, 5]]))).toBe(false);
  });

  it('is true once every ship is sunk', () => {
    expect(allShipsSunk([destroyer, cruiser], hits([[4, 4], [4, 5], [0, 0], [1, 0], [2, 0]]))).toBe(true);
  });

  it('is false for an empty fleet', () => {
    expect(allShipsSunk([], [])).toBe(false);
  });
});

describe('isSunk: the 5 × 2 Carrier', () => {
  const carrier: PlacedShip = { name: 'Carrier', start: { row: 0, col: 0 }, orientation: 'horizontal' };
  const hitsOn = (cells: [number, number][]) => cells.map(([row, col]) => ({ coord: { row, col }, result: 'hit' as const }));
  const topRow: [number, number][] = [0, 1, 2, 3, 4].map((col) => [0, col]);
  const bottomRow: [number, number][] = [0, 1, 2, 3, 4].map((col) => [1, col]);

  it('stays afloat with one full row of hits', () => {
    expect(isSunk(carrier, hitsOn(topRow))).toBe(false);
  });

  it('sinks only when all 10 cells are hit', () => {
    expect(isSunk(carrier, hitsOn([...topRow, ...bottomRow.slice(0, 4)]))).toBe(false);
    expect(isSunk(carrier, hitsOn([...topRow, ...bottomRow]))).toBe(true);
  });
});
