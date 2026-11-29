import type { Coord } from '../schemas/coord';
import type { PlayerView } from '../schemas/playerView';
import { BOARD_SIZE } from './constants';
import { shipCells } from './fleet';
import { randomInt, type Random } from './random';

/**
 * Everything the computer is allowed to know (SPEC §6): its own shots and results, and the ships it has
 * sunk (announced with "You sank my …!" and revealed as an outline). The human's fleet is not in this type,
 * so the AI cannot peek at it.
 */
export type AiKnowledge = Pick<PlayerView, 'outgoingShots' | 'sunkEnemyShips'>;

const key = ({ row, col }: Coord) => row * BOARD_SIZE + col;
const onBoard = ({ row, col }: Coord) => row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
const ORTHOGONAL = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
] as const;

function shotKeys(knowledge: AiKnowledge): Set<number> {
  return new Set(knowledge.outgoingShots.map((shot) => key(shot.coord)));
}

/** Hits on ships that aren't sunk yet: the ones still worth following up. */
export function unresolvedHits(knowledge: AiKnowledge): Coord[] {
  const sunkCells = new Set(knowledge.sunkEnemyShips.flatMap(shipCells).map(key));
  return knowledge.outgoingShots
    .filter((shot) => shot.result === 'hit' && !sunkCells.has(key(shot.coord)))
    .map((shot) => shot.coord);
}

/** Open cells at either end of each run of 2+ adjacent hits in a row or column. */
function lineEnds(hits: readonly Coord[], shot: Set<number>): Coord[] {
  const hitKeys = new Set(hits.map(key));
  const ends: Coord[] = [];
  for (const hit of hits) {
    for (const [dRow, dCol] of [
      [0, 1],
      [1, 0],
    ] as const) {
      const next = { row: hit.row + dRow, col: hit.col + dCol };
      const prev = { row: hit.row - dRow, col: hit.col - dCol };
      // Start only at the first cell of a run, so each run is walked once.
      if (!hitKeys.has(key(next)) || (onBoard(prev) && hitKeys.has(key(prev)))) continue;
      let end = next;
      while (onBoard(end) && hitKeys.has(key(end))) end = { row: end.row + dRow, col: end.col + dCol };
      for (const cell of [prev, end]) if (onBoard(cell) && !shot.has(key(cell))) ends.push(cell);
    }
  }
  return ends;
}

/**
 * Target mode (SPEC §6): unshot orthogonal neighbours of unresolved hits. When hits line up,
 * only the open ends of the line are offered, since the ship must continue in that direction.
 */
export function targetCandidates(knowledge: AiKnowledge): Coord[] {
  const shot = shotKeys(knowledge);
  const hits = unresolvedHits(knowledge);
  const preferred = lineEnds(hits, shot);
  if (preferred.length > 0) return dedupe(preferred);

  const neighbours = hits.flatMap((hit) =>
    ORTHOGONAL.map((d) => ({ row: hit.row + d.row, col: hit.col + d.col })),
  );
  return dedupe(neighbours.filter((cell) => onBoard(cell) && !shot.has(key(cell))));
}

function dedupe(cells: readonly Coord[]): Coord[] {
  const seen = new Set<number>();
  return cells.filter((cell) => !seen.has(key(cell)) && seen.add(key(cell)));
}

/** Hunt mode (SPEC §6): a random cell not shot yet. */
export function huntShot(knowledge: AiKnowledge, random: Random): Coord {
  const shot = shotKeys(knowledge);
  const open: Coord[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!shot.has(key({ row, col }))) open.push({ row, col });
    }
  }
  const choice = open[randomInt(random, open.length)];
  if (!choice) throw new Error('chooseShot: every cell has already been shot');
  return choice;
}

/** The computer's next shot: follow up unresolved hits, otherwise hunt. Never repeats a cell. */
export function chooseShot(knowledge: AiKnowledge, random: Random): Coord {
  const candidates = targetCandidates(knowledge);
  const target = candidates[randomInt(random, candidates.length)];
  return target ?? huntShot(knowledge, random);
}
