import type { BoardView } from '../game/boardCells';
import { shipCells } from '../game/fleet';
import type { ShipName } from '../schemas/ship';

const cellKey = (row: number, col: number) => `${row},${col}`;

/**
 * Cells whose hit marker should not be drawn: every cell of a sunk ship that's drawn with the theme's
 * damaged art, since the art itself shows the damage (SPEC §5.2, §8). Ships still afloat, ships without
 * damaged art, and ships only revealed at game end keep their markers. Misses are never affected.
 */
export function hiddenHitCells(board: BoardView, hasSunkArt: (ship: ShipName) => boolean): Set<string> {
  const hidden = new Set<string>();
  for (const { ship, sunk } of board.ships) {
    if (!sunk || !hasSunkArt(ship.name)) continue;
    for (const { row, col } of shipCells(ship)) hidden.add(cellKey(row, col));
  }
  return hidden;
}

export function isHitHidden(hidden: Set<string>, row: number, col: number): boolean {
  return hidden.has(cellKey(row, col));
}
