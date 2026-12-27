import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from './constants';
import { createSeededRandom } from './random';
import {
  clickCell,
  hasPlacedShips,
  initialPlacement,
  isReady,
  placeAt,
  previewAt,
  randomizePlacement,
  resetPlacement,
  rotate,
  selectShip,
  shipAt,
  type PlacementState,
} from './placementState';

const placeAll = (): PlacementState => {
  // Each ship on its own row, starting at column 0.
  let state = initialPlacement();
  for (let row = 0; state.selected; row += 2) state = placeAt(state, { row, col: 0 }).state;
  return state;
};

describe('initialPlacement', () => {
  it('starts empty, horizontal, with the Carrier selected', () => {
    expect(initialPlacement()).toEqual({ fleet: [], selected: 'Carrier', orientation: 'horizontal' });
  });
});

describe('selectShip', () => {
  it('selects an unplaced ship', () => {
    expect(selectShip(initialPlacement(), 'Cruiser').selected).toBe('Cruiser');
  });

  it('picks a placed ship back up off the board', () => {
    const placed = placeAt(initialPlacement(), { row: 0, col: 0 }).state;
    expect(placed.fleet.map((s) => s.name)).toEqual(['Carrier']);
    const pickedUp = selectShip(placed, 'Carrier');
    expect(pickedUp.fleet).toEqual([]);
    expect(pickedUp.selected).toBe('Carrier');
  });
});

describe('rotate', () => {
  it('toggles orientation and back', () => {
    const once = rotate(initialPlacement());
    expect(once.orientation).toBe('vertical');
    expect(rotate(once).orientation).toBe('horizontal');
  });
});

describe('previewAt', () => {
  it('is valid on an empty spot', () => {
    const preview = previewAt(initialPlacement(), { row: 2, col: 2 });
    expect(preview?.valid).toBe(true);
    expect(preview?.cells).toHaveLength(10); // the 5 × 2 Carrier
  });

  it('is invalid and clipped past the edge', () => {
    const preview = previewAt(initialPlacement(), { row: 0, col: BOARD_SIZE - 2 });
    expect(preview?.valid).toBe(false);
    // Only the on-board part of the 5 × 2 Carrier: 2 columns × 2 rows.
    expect(preview?.cells).toEqual([
      { row: 0, col: BOARD_SIZE - 2 },
      { row: 1, col: BOARD_SIZE - 2 },
      { row: 0, col: BOARD_SIZE - 1 },
      { row: 1, col: BOARD_SIZE - 1 },
    ]);
  });

  it('follows the current orientation', () => {
    // Vertical: 5 rows down, 2 columns wide, so it fits starting one column in from the edge.
    const preview = previewAt(rotate(initialPlacement()), { row: 0, col: BOARD_SIZE - 2 });
    expect(preview?.valid).toBe(true);
    expect(new Set(preview?.cells.map((c) => c.col))).toEqual(new Set([BOARD_SIZE - 2, BOARD_SIZE - 1]));
    expect(new Set(preview?.cells.map((c) => c.row))).toEqual(new Set([0, 1, 2, 3, 4]));
  });

  it('is invalid over another ship', () => {
    const state = placeAt(initialPlacement(), { row: 0, col: 0 }).state; // Carrier A1–E1
    expect(previewAt(rotate(state), { row: 0, col: 2 })?.valid).toBe(false);
  });

  it('is null when no ship is selected', () => {
    expect(previewAt({ ...initialPlacement(), selected: null }, { row: 0, col: 0 })).toBeNull();
  });
});

describe('placeAt', () => {
  it('places the ship and selects the next unplaced one', () => {
    const { state, error } = placeAt(initialPlacement(), { row: 0, col: 0 });
    expect(error).toBeNull();
    expect(state.fleet).toEqual([{ name: 'Carrier', start: { row: 0, col: 0 }, orientation: 'horizontal' }]);
    expect(state.selected).toBe('Battleship');
  });

  it('leaves state unchanged and reports why on an invalid spot', () => {
    const before = initialPlacement();
    expect(placeAt(before, { row: 0, col: BOARD_SIZE - 4 })).toEqual({ state: before, error: 'out-of-bounds' });
    const withCarrier = placeAt(before, { row: 0, col: 0 }).state;
    expect(placeAt(withCarrier, { row: 0, col: 1 })).toEqual({ state: withCarrier, error: 'overlap' });
  });

  it('does nothing when no ship is selected', () => {
    const state = { ...initialPlacement(), selected: null };
    expect(placeAt(state, { row: 0, col: 0 })).toEqual({ state, error: null });
  });

  it('selects nothing once the whole fleet is placed', () => {
    const state = placeAll();
    expect(state.fleet).toHaveLength(5);
    expect(state.selected).toBeNull();
  });
});

describe('isReady', () => {
  it('is false until every ship is placed', () => {
    let state = initialPlacement();
    for (let row = 0; state.selected; row += 2) {
      expect(isReady(state)).toBe(false);
      state = placeAt(state, { row, col: 0 }).state;
    }
    expect(isReady(state)).toBe(true);
  });
});

describe('randomizePlacement / resetPlacement', () => {
  it('randomize places a full valid fleet', () => {
    const state = randomizePlacement(initialPlacement(), createSeededRandom(9));
    expect(isReady(state)).toBe(true);
    expect(state.selected).toBeNull();
  });

  it('keeps the chosen orientation for later moves', () => {
    const state = randomizePlacement(rotate(initialPlacement()), createSeededRandom(9));
    expect(state.orientation).toBe('vertical');
  });

  it('reset clears the board back to the start', () => {
    expect(resetPlacement()).toEqual(initialPlacement());
    expect(isReady(resetPlacement())).toBe(false);
  });
});

describe('hasPlacedShips', () => {
  it('is false at the start and after Reset', () => {
    expect(hasPlacedShips(initialPlacement())).toBe(false);
    expect(hasPlacedShips(resetPlacement())).toBe(false);
  });

  it('is true once any ship is placed, or after Randomize', () => {
    expect(hasPlacedShips(placeAt(initialPlacement(), { row: 0, col: 0 }).state)).toBe(true);
    expect(hasPlacedShips(randomizePlacement(initialPlacement(), createSeededRandom(2)))).toBe(true);
  });

  it('is false again after picking the only placed ship back up', () => {
    const placed = placeAt(initialPlacement(), { row: 0, col: 0 }).state;
    expect(hasPlacedShips(selectShip(placed, 'Carrier'))).toBe(false);
  });
});

describe('shipAt', () => {
  const placed = placeAt(initialPlacement(), { row: 0, col: 0 }).state;

  it('finds the ship on any of its cells', () => {
    expect(shipAt(placed, { row: 0, col: 0 })).toBe('Carrier');
    expect(shipAt(placed, { row: 1, col: 4 })).toBe('Carrier');
  });

  it('is null on open water', () => {
    expect(shipAt(placed, { row: 2, col: 0 })).toBeNull();
  });
});

describe('clickCell', () => {
  it('places the selected ship', () => {
    const { state, error } = clickCell(initialPlacement(), { row: 0, col: 0 });
    expect(error).toBeNull();
    expect(state.fleet.map((s) => s.name)).toEqual(['Carrier']);
  });

  it('reports an overlap instead of picking up while a ship is waiting to be placed', () => {
    const placed = placeAt(initialPlacement(), { row: 0, col: 0 }).state;
    expect(clickCell(placed, { row: 0, col: 0 })).toEqual({ state: placed, error: 'overlap' });
  });

  it('picks up the ship under the pointer once every ship is placed, keeping its direction', () => {
    const full: PlacementState = {
      ...placeAll(),
      orientation: 'vertical',
    };
    const { state, error } = clickCell(full, { row: 0, col: 2 });
    expect(error).toBeNull();
    expect(state.selected).toBe('Carrier');
    expect(state.orientation).toBe('horizontal');
    expect(state.fleet).toHaveLength(4);
  });

  it('does nothing on open water when no ship is selected', () => {
    const full = placeAll();
    expect(clickCell(full, { row: BOARD_SIZE - 1, col: BOARD_SIZE - 1 })).toEqual({ state: full, error: null });
  });
});
