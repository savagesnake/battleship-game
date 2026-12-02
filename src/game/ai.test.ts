import { describe, expect, it } from 'vitest';
import type { Coord } from '../schemas/coord';
import type { PlacedShip } from '../schemas/ship';
import type { Shot } from '../schemas/shot';
import { chooseShot, huntShot, targetCandidates, unresolvedHits, type AiKnowledge } from './ai';
import { BOARD_SIZE } from './constants';
import { formatCoord, parseCoord } from './coordLabel';
import { shipCells } from './fleet';
import { randomFleet } from './placement';
import { createSeededRandom } from './random';
import { isSunk } from './sunk';

const at = (label: string): Coord => {
  const coord = parseCoord(label);
  if (!coord) throw new Error(`bad label ${label}`);
  return coord;
};
const hit = (label: string): Shot => ({ coord: at(label), result: 'hit' });
const miss = (label: string): Shot => ({ coord: at(label), result: 'miss' });
const knowing = (outgoingShots: Shot[], sunkEnemyShips: PlacedShip[] = []): AiKnowledge => ({
  outgoingShots,
  sunkEnemyShips,
});
const labels = (cells: Coord[]) => cells.map(formatCoord).sort();

/** Every choice over many seeds, as sorted labels. */
const choicesOver = (knowledge: AiKnowledge, seeds = 50): string[] =>
  [...new Set(Array.from({ length: seeds }, (_, s) => formatCoord(chooseShot(knowledge, createSeededRandom(s)))))].sort();

describe('hunt mode', () => {
  it('fires at an unshot cell when there are no hits', () => {
    const knowledge = knowing([miss('A1'), miss('B2')]);
    for (let seed = 0; seed < 50; seed++) {
      expect(['A1', 'B2']).not.toContain(formatCoord(chooseShot(knowledge, createSeededRandom(seed))));
    }
  });

  it('is deterministic for a seed', () => {
    expect(chooseShot(knowing([]), createSeededRandom(4))).toEqual(chooseShot(knowing([]), createSeededRandom(4)));
  });

  it('never repeats a cell over every shot on the board', () => {
    const random = createSeededRandom(11);
    const shots: Shot[] = [];
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      const coord = huntShot(knowing(shots), random);
      expect(shots.some((s) => s.coord.row === coord.row && s.coord.col === coord.col)).toBe(false);
      shots.push({ coord, result: 'miss' });
    }
    expect(() => huntShot(knowing(shots), random)).toThrow();
  });
});

describe('target mode', () => {
  it('targets the orthogonal neighbours of a hit', () => {
    expect(choicesOver(knowing([hit('E5')]))).toEqual(['D5', 'E4', 'E6', 'F5']);
  });

  it('stays on the board at a corner', () => {
    expect(labels(targetCandidates(knowing([hit('A1')])))).toEqual(['A2', 'B1']);
  });

  it('skips neighbours already shot', () => {
    expect(choicesOver(knowing([hit('E5'), miss('E4'), miss('E6')]))).toEqual(['D5', 'F5']);
  });

  it('extends a line of hits from its ends', () => {
    expect(choicesOver(knowing([hit('E5'), hit('F5')]))).toEqual(['D5', 'G5']);
    expect(choicesOver(knowing([hit('C3'), hit('C4'), hit('C5')]))).toEqual(['C2', 'C6']);
  });

  it('takes the other end when one end is blocked', () => {
    expect(choicesOver(knowing([hit('E5'), hit('F5'), miss('D5')]))).toEqual(['G5']);
    expect(choicesOver(knowing([hit('M1'), hit('N1')]))).toEqual(['L1']);
  });

  it('falls back to all neighbours when both line ends are blocked', () => {
    // Two ships side by side can make a "line" that isn't one ship.
    const candidates = labels(targetCandidates(knowing([hit('E5'), hit('F5'), miss('D5'), miss('G5')])));
    expect(candidates).toEqual(['E4', 'E6', 'F4', 'F6']);
  });
});

describe('after a sink', () => {
  const destroyer: PlacedShip = { name: 'Destroyer', start: at('E5'), orientation: 'horizontal' };

  it('ignores hits on sunk ships and goes back to hunting', () => {
    const knowledge = knowing([hit('E5'), hit('E6')], [destroyer]);
    expect(unresolvedHits(knowledge)).toEqual([]);
    expect(targetCandidates(knowledge)).toEqual([]);
  });

  it('keeps targeting a second ship hit next to the sunk one', () => {
    // Destroyer E5–E6 sunk; F5 (the row below) was a hit on another ship.
    const knowledge = knowing([hit('E5'), hit('E6'), hit('F5')], [destroyer]);
    expect(labels(unresolvedHits(knowledge))).toEqual(['F5']);
    expect(choicesOver(knowledge)).toEqual(['F4', 'F6', 'G5']);
  });

  it('hunts when a hit has no open neighbours left', () => {
    const knowledge = knowing([hit('E5'), miss('E4'), miss('E6'), miss('D5'), miss('F5')]);
    expect(targetCandidates(knowledge)).toEqual([]);
    expect(['E5', 'E4', 'E6', 'D5', 'F5']).not.toContain(formatCoord(chooseShot(knowledge, createSeededRandom(1))));
  });
});

/** Plays the AI alone against a fleet, revealing only what the real game reveals. Returns shots taken. */
function shotsToSink(fleet: PlacedShip[], seed: number, pick = chooseShot): number {
  const random = createSeededRandom(seed);
  const shots: Shot[] = [];
  const occupied = new Set(fleet.flatMap(shipCells).map((c) => `${c.row},${c.col}`));
  while (!fleet.every((ship) => isSunk(ship, shots))) {
    const sunkEnemyShips = fleet.filter((ship) => isSunk(ship, shots));
    const coord = pick({ outgoingShots: shots, sunkEnemyShips }, random);
    if (shots.some((s) => s.coord.row === coord.row && s.coord.col === coord.col)) throw new Error('repeated a cell');
    shots.push({ coord, result: occupied.has(`${coord.row},${coord.col}`) ? 'hit' : 'miss' });
  }
  return shots.length;
}

describe('full games (seeded)', () => {
  const games = Array.from({ length: 200 }, (_, seed) => randomFleet(createSeededRandom(10_000 + seed)));

  it('never repeats a cell and always sinks the fleet before running out of cells', () => {
    games.forEach((fleet, seed) => expect(shotsToSink(fleet, seed)).toBeLessThanOrEqual(BOARD_SIZE * BOARD_SIZE));
  });

  it('needs clearly fewer shots than pure random hunting', () => {
    const average = (pick: typeof chooseShot) =>
      games.reduce((sum, fleet, seed) => sum + shotsToSink(fleet, seed, pick), 0) / games.length;
    const hunting = average(chooseShot);
    const randomOnly = average(huntShot);
    // On 14 × 14, measured over 1000 games: hunt/target averages ~108 shots, random ~186.
    expect(hunting).toBeLessThan(130);
    expect(randomOnly).toBeGreaterThan(170);
  });
});
