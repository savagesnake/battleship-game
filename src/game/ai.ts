import type { Coord } from '../schemas/coord';
import type { Shot } from '../schemas/shot';
import { BOARD_SIZE } from './constants';
import { randomInt, type Random } from './random';

/**
 * Computer's next shot. Placeholder for §6: fires at a random cell it hasn't shot yet ("hunt").
 * Sees only its own shot history, never the human's fleet.
 */
export function chooseShot(ownShots: readonly Shot[], random: Random): Coord {
  const shot = new Set(ownShots.map(({ coord }) => coord.row * BOARD_SIZE + coord.col));
  const open: Coord[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!shot.has(row * BOARD_SIZE + col)) open.push({ row, col });
    }
  }
  const choice = open[randomInt(random, open.length)];
  if (!choice) throw new Error('chooseShot: every cell has already been shot');
  return choice;
}
