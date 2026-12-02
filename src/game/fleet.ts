import type { Coord } from '../schemas/coord';
import { ShipNameSchema, type PlacedShip, type ShipName } from '../schemas/ship';

/**
 * Ship sizes (SPEC §4.1): length along the ship, width across it. `satisfies` makes a missing, extra
 * or misspelled ship a compile error, so this table and ShipNameSchema can't drift apart.
 */
export const SHIP_SIZE = {
  Carrier: { length: 5, width: 2 },
  Battleship: { length: 4, width: 1 },
  Cruiser: { length: 3, width: 1 },
  Submarine: { length: 3, width: 1 },
  Destroyer: { length: 2, width: 1 },
} as const satisfies Record<ShipName, { length: number; width: number }>;

/** The fleet in placement order (the order of ShipNameSchema). */
export const FLEET: readonly { name: ShipName; length: number; width: number }[] = ShipNameSchema.options.map(
  (name) => ({ name, ...SHIP_SIZE[name] }),
);

export const FLEET_SIZE = FLEET.length;
export const FLEET_CELL_COUNT = FLEET.reduce((sum, ship) => sum + ship.length * ship.width, 0);

/**
 * Cells a ship covers. `start` is its top-left cell. Horizontal ships run `length` cells to the right
 * and `width` rows down; vertical ships run `length` rows down and `width` columns to the right.
 */
export function shipCells(ship: PlacedShip): Coord[] {
  const { length, width } = SHIP_SIZE[ship.name];
  const cells: Coord[] = [];
  for (let along = 0; along < length; along++) {
    for (let across = 0; across < width; across++) {
      cells.push(
        ship.orientation === 'horizontal'
          ? { row: ship.start.row + across, col: ship.start.col + along }
          : { row: ship.start.row + along, col: ship.start.col + across },
      );
    }
  }
  return cells;
}

/** Fleet ships not yet placed, in fleet order. */
export function missingShips(ships: readonly PlacedShip[]): ShipName[] {
  const placed = new Set(ships.map((ship) => ship.name));
  return FLEET.map((ship) => ship.name).filter((name) => !placed.has(name));
}

/** Exactly one of each fleet ship: no duplicates, no extras, nothing missing. Positions are not checked here (§4.2). */
export function isCompleteFleet(ships: readonly PlacedShip[]): boolean {
  return ships.length === FLEET_SIZE && missingShips(ships).length === 0;
}
