import { describe, expect, it } from 'vitest';
import { DEMO_VIEW } from './demoView';
import { enemyFleetStatus, ownFleetStatus } from './fleetStatus';
import { startingView } from './boardCells';

const sunkNames = (list: { name: string; sunk: boolean }[]) => list.filter((s) => s.sunk).map((s) => s.name);

describe('fleet status', () => {
  it('lists all five ships in fleet order', () => {
    const order = ['Carrier', 'Battleship', 'Cruiser', 'Submarine', 'Destroyer'];
    expect(ownFleetStatus(DEMO_VIEW).map((s) => s.name)).toEqual(order);
    expect(enemyFleetStatus(DEMO_VIEW).map((s) => s.name)).toEqual(order);
  });

  it('marks own ships sunk only when every cell is hit', () => {
    expect(sunkNames(ownFleetStatus(DEMO_VIEW))).toEqual(['Destroyer']);
  });

  it('marks only announced enemy sinkings', () => {
    expect(sunkNames(enemyFleetStatus(DEMO_VIEW))).toEqual(['Destroyer']);
  });

  it('does not count enemy ships that were merely revealed at the end', () => {
    const view = { ...DEMO_VIEW, sunkEnemyShips: [], revealedEnemyShips: DEMO_VIEW.sunkEnemyShips };
    expect(sunkNames(enemyFleetStatus(view))).toEqual([]);
  });

  it('starts with everything afloat', () => {
    expect(sunkNames(ownFleetStatus(startingView(DEMO_VIEW.fleet)))).toEqual([]);
  });
});
