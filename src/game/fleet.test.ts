import { describe, expect, it } from 'vitest';
import type { PlacedShip, ShipName } from '../schemas/ship';
import { DEMO_VIEW } from './demoView';
import {
  FLEET,
  SHIP_SIZE,
  FLEET_CELL_COUNT,
  FLEET_SIZE,
  isCompleteFleet,
  missingShips,
  shipCells,
} from './fleet';

const at = (name: ShipName, row = 0): PlacedShip => ({ name, start: { row, col: 0 }, orientation: 'horizontal' });
const fullFleet: PlacedShip[] = DEMO_VIEW.fleet;

describe('FLEET', () => {
  it('matches SPEC §4.1 in order, length and width', () => {
    expect(FLEET).toEqual([
      { name: 'Carrier', length: 5, width: 2 },
      { name: 'Battleship', length: 4, width: 1 },
      { name: 'Cruiser', length: 3, width: 1 },
      { name: 'Submarine', length: 3, width: 1 },
      { name: 'Destroyer', length: 2, width: 1 },
    ]);
    expect(SHIP_SIZE.Carrier).toEqual({ length: 5, width: 2 });
    expect(SHIP_SIZE.Destroyer).toEqual({ length: 2, width: 1 });
  });

  it('has 5 ships covering 22 cells (the Carrier is 5 × 2)', () => {
    expect(FLEET_SIZE).toBe(5);
    expect(FLEET_CELL_COUNT).toBe(22);
  });
});

describe('shipCells', () => {
  it('extends right for horizontal ships', () => {
    expect(shipCells({ name: 'Cruiser', start: { row: 2, col: 3 }, orientation: 'horizontal' })).toEqual([
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
    ]);
  });

  it('extends down for vertical ships', () => {
    expect(shipCells({ name: 'Destroyer', start: { row: 7, col: 0 }, orientation: 'vertical' })).toEqual([
      { row: 7, col: 0 },
      { row: 8, col: 0 },
    ]);
  });

  it('returns length × width cells for every ship', () => {
    for (const { name, length, width } of FLEET) {
      expect(shipCells({ name, start: { row: 0, col: 0 }, orientation: 'vertical' })).toHaveLength(length * width);
    }
  });

  it('lays a horizontal Carrier out as 5 columns × 2 rows from its top-left cell', () => {
    const cells = shipCells({ name: 'Carrier', start: { row: 3, col: 4 }, orientation: 'horizontal' });
    expect(new Set(cells.map((c) => c.row))).toEqual(new Set([3, 4]));
    expect(new Set(cells.map((c) => c.col))).toEqual(new Set([4, 5, 6, 7, 8]));
  });

  it('lays a vertical Carrier out as 5 rows × 2 columns from its top-left cell', () => {
    const cells = shipCells({ name: 'Carrier', start: { row: 3, col: 4 }, orientation: 'vertical' });
    expect(new Set(cells.map((c) => c.row))).toEqual(new Set([3, 4, 5, 6, 7]));
    expect(new Set(cells.map((c) => c.col))).toEqual(new Set([4, 5]));
  });
});

describe('missingShips', () => {
  it('lists the whole fleet in order when nothing is placed', () => {
    expect(missingShips([])).toEqual(['Carrier', 'Battleship', 'Cruiser', 'Submarine', 'Destroyer']);
  });

  it('lists only unplaced ships for a partial fleet', () => {
    expect(missingShips([at('Cruiser'), at('Carrier', 2)])).toEqual(['Battleship', 'Submarine', 'Destroyer']);
  });

  it('is empty for a full fleet', () => {
    expect(missingShips(fullFleet)).toEqual([]);
  });
});

describe('isCompleteFleet', () => {
  it('accepts a full fleet in any order', () => {
    expect(isCompleteFleet(fullFleet)).toBe(true);
    expect(isCompleteFleet([...fullFleet].reverse())).toBe(true);
  });

  it('rejects an empty or partial fleet', () => {
    expect(isCompleteFleet([])).toBe(false);
    expect(isCompleteFleet(fullFleet.slice(0, 4))).toBe(false);
  });

  it('rejects a duplicate standing in for a missing ship', () => {
    const withTwoCruisers = fullFleet.map((ship) => (ship.name === 'Submarine' ? { ...ship, name: 'Cruiser' as const } : ship));
    expect(isCompleteFleet(withTwoCruisers)).toBe(false);
  });

  it('rejects an extra ship', () => {
    expect(isCompleteFleet([...fullFleet, at('Destroyer', 9)])).toBe(false);
  });
});
