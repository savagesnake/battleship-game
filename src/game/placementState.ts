import type { Coord } from '../schemas/coord';
import type { Orientation, PlacedShip, ShipName } from '../schemas/ship';
import { BOARD_SIZE } from './constants';
import { missingShips, shipCells } from './fleet';
import { checkPlacement, isValidFleet, placeShip, randomFleet, removeShip, type PlacementError } from './placement';
import type { Random } from './random';

/** Everything the placement screen (SPEC §4.3) needs; the scene renders it and forwards input. */
export interface PlacementState {
  fleet: PlacedShip[];
  selected: ShipName | null;
  orientation: Orientation;
}

export interface PlacementPreview {
  /** Only on-board cells, so an off-edge preview is drawn clipped. */
  cells: Coord[];
  valid: boolean;
}

export function initialPlacement(): PlacementState {
  return { fleet: [], selected: missingShips([])[0] ?? null, orientation: 'horizontal' };
}

/** Selects a ship; if it's already on the board, picks it back up so it can be moved. */
export function selectShip(state: PlacementState, name: ShipName): PlacementState {
  return { ...state, fleet: removeShip(state.fleet, name), selected: name };
}

export function rotate(state: PlacementState): PlacementState {
  return { ...state, orientation: state.orientation === 'horizontal' ? 'vertical' : 'horizontal' };
}

function candidateAt(state: PlacementState, start: Coord): PlacedShip | null {
  return state.selected ? { name: state.selected, start, orientation: state.orientation } : null;
}

export function previewAt(state: PlacementState, coord: Coord): PlacementPreview | null {
  const ship = candidateAt(state, coord);
  if (!ship) return null;
  const cells = shipCells(ship).filter(
    ({ row, col }) => row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE,
  );
  return { cells, valid: checkPlacement(state.fleet, ship) === null };
}

/** Places the selected ship with its top-left at `coord`, then selects the next unplaced ship. */
export function placeAt(
  state: PlacementState,
  coord: Coord,
): { state: PlacementState; error: PlacementError | null } {
  const ship = candidateAt(state, coord);
  if (!ship) return { state, error: null };
  const result = placeShip(state.fleet, ship);
  if (!result.ok) return { state, error: result.error };
  return {
    state: { ...state, fleet: result.fleet, selected: missingShips(result.fleet)[0] ?? null },
    error: null,
  };
}

/** The placed ship covering a cell, if any. */
export function shipAt(state: PlacementState, coord: Coord): ShipName | null {
  const ship = state.fleet.find((placed) =>
    shipCells(placed).some((cell) => cell.row === coord.row && cell.col === coord.col),
  );
  return ship?.name ?? null;
}

/**
 * A click on the grid (SPEC §4.3): places the selected ship, or, when no ship is waiting to be placed,
 * picks up the ship under the pointer (keeping the way it was facing) so it can be moved.
 */
export function clickCell(
  state: PlacementState,
  coord: Coord,
): { state: PlacementState; error: PlacementError | null } {
  if (state.selected) return placeAt(state, coord);
  const name = shipAt(state, coord);
  const ship = state.fleet.find((placed) => placed.name === name);
  if (!ship) return { state, error: null };
  return { state: { ...selectShip(state, ship.name), orientation: ship.orientation }, error: null };
}

export function resetPlacement(): PlacementState {
  return initialPlacement();
}

export function randomizePlacement(state: PlacementState, random: Random): PlacementState {
  return { ...state, fleet: randomFleet(random), selected: null };
}

/** Leaving Placement only needs confirming when there's a placed ship to lose (SPEC §4.3). */
export function hasPlacedShips(state: PlacementState): boolean {
  return state.fleet.length > 0;
}

/** Ready is allowed only once all five ships are legally placed. */
export function isReady(state: PlacementState): boolean {
  return isValidFleet(state.fleet);
}
