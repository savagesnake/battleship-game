import type { PlacedShip } from '../schemas/ship';
import type { Shot } from '../schemas/shot';
import { shipCells } from './fleet';

/** A ship is sunk when every one of its cells has been hit (SPEC §5.2). */
export function isSunk(ship: PlacedShip, shotsAgainst: readonly Shot[]): boolean {
  return shipCells(ship).every((cell) =>
    shotsAgainst.some(
      (shot) => shot.result === 'hit' && shot.coord.row === cell.row && shot.coord.col === cell.col,
    ),
  );
}

/** Every ship in the fleet is sunk: the fleet's owner has lost (SPEC §5.3). */
export function allShipsSunk(fleet: readonly PlacedShip[], shotsAgainst: readonly Shot[]): boolean {
  return fleet.length > 0 && fleet.every((ship) => isSunk(ship, shotsAgainst));
}
