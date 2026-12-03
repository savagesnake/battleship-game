import { describe, expect, it } from 'vitest';
import { oceanBoard, targetBoard } from '../game/boardCells';
import type { PlayerView } from '../schemas/playerView';
import type { PlacedShip } from '../schemas/ship';
import type { Shot } from '../schemas/shot';
import { hiddenHitCells, isHitHidden } from './pegVisibility';

const empty: PlayerView = { fleet: [], incomingShots: [], outgoingShots: [], sunkEnemyShips: [], revealedEnemyShips: [] };
const carrier: PlacedShip = { name: 'Carrier', start: { row: 0, col: 0 }, orientation: 'horizontal' }; // A1–B5
const destroyer: PlacedShip = { name: 'Destroyer', start: { row: 5, col: 5 }, orientation: 'horizontal' };
const hits = (cells: [number, number][]): Shot[] => cells.map(([row, col]) => ({ coord: { row, col }, result: 'hit' }));
const carrierCells: [number, number][] = [0, 1].flatMap((row) => [0, 1, 2, 3, 4].map((col) => [row, col] as [number, number]));
const always = () => true;

describe('hiddenHitCells', () => {
  it('hides every cell of a sunk ship that has damaged art, all 10 for the Carrier', () => {
    const board = oceanBoard({ ...empty, fleet: [carrier], incomingShots: hits(carrierCells) });
    const hidden = hiddenHitCells(board, always);
    expect(hidden.size).toBe(10);
    expect(isHitHidden(hidden, 1, 4)).toBe(true);
  });

  it('keeps markers on ships still afloat, even with hits', () => {
    const board = oceanBoard({ ...empty, fleet: [carrier], incomingShots: hits(carrierCells.slice(0, 9)) });
    expect(hiddenHitCells(board, always).size).toBe(0);
  });

  it('keeps markers on sunk ships without damaged art (Pirate keeps its tint + markers)', () => {
    const board = oceanBoard({ ...empty, fleet: [destroyer], incomingShots: hits([[5, 5], [5, 6]]) });
    expect(hiddenHitCells(board, () => false).size).toBe(0);
  });

  it('decides per ship: only ships with damaged art lose their markers', () => {
    const board = oceanBoard({
      ...empty,
      fleet: [carrier, destroyer],
      incomingShots: hits([...carrierCells, [5, 5], [5, 6]]),
    });
    const hidden = hiddenHitCells(board, (name) => name === 'Destroyer');
    expect([...hidden].sort()).toEqual(['5,5', '5,6']);
  });

  it('hides markers on enemy ships revealed as sunk on the Target grid', () => {
    const board = targetBoard({ ...empty, outgoingShots: hits([[5, 5], [5, 6]]), sunkEnemyShips: [destroyer] });
    expect(hiddenHitCells(board, always).size).toBe(2);
  });

  it('ignores ships only revealed at game end (not sunk)', () => {
    const board = targetBoard({ ...empty, revealedEnemyShips: [destroyer] });
    expect(hiddenHitCells(board, always).size).toBe(0);
  });

  it('returns nothing for an empty board', () => {
    expect(hiddenHitCells(oceanBoard(empty), always).size).toBe(0);
  });
});
