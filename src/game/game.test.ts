import { describe, expect, it } from 'vitest';
import type { GameState } from '../schemas/game';
import type { PlacedShip } from '../schemas/ship';
import { applyAction, createGame, hasShot, opponentOf, viewFor } from './game';
import { shipCells } from './fleet';

// Fixed fleets so tests know exactly where ships are.
const fleetA: PlacedShip[] = [
  { name: 'Carrier', start: { row: 0, col: 0 }, orientation: 'horizontal' },
  { name: 'Battleship', start: { row: 2, col: 0 }, orientation: 'horizontal' },
  { name: 'Cruiser', start: { row: 4, col: 0 }, orientation: 'horizontal' },
  { name: 'Submarine', start: { row: 6, col: 0 }, orientation: 'horizontal' },
  { name: 'Destroyer', start: { row: 8, col: 0 }, orientation: 'horizontal' },
];
const fleetB: PlacedShip[] = fleetA.map((ship) => ({ ...ship, start: { row: ship.start.row, col: 5 } }));

const newGame = (): GameState => createGame({ mode: 'vsComputer', playerFleet: fleetA, computerFleet: fleetB });

const fire = (state: GameState, player: 'player1' | 'player2', row: number, col: number) =>
  applyAction(state, { type: 'fire', player, coord: { row, col } });

const mustFire = (state: GameState, player: 'player1' | 'player2', row: number, col: number): GameState => {
  const result = fire(state, player, row, col);
  if (!result.ok) throw new Error(`unexpected ${result.error}`);
  return result.state;
};

describe('createGame', () => {
  it('starts with the human (player1) to move, no shots and no winner', () => {
    const state = newGame();
    expect(state.turn).toBe('player1');
    expect(state.winner).toBeNull();
    expect(state.endReason).toBeNull();
    expect(state.players.player1.shots).toEqual([]);
    expect(state.players.player2.shots).toEqual([]);
  });
});

describe('opponentOf', () => {
  it('swaps players', () => {
    expect(opponentOf('player1')).toBe('player2');
    expect(opponentOf('player2')).toBe('player1');
  });
});

describe('applyAction: turn order (SPEC §5.1)', () => {
  it('passes the turn after a miss', () => {
    const result = fire(newGame(), 'player1', 9, 9);
    expect(result.ok && result.outcome.result).toBe('miss');
    expect(result.ok && result.state.turn).toBe('player2');
  });

  it('passes the turn after a hit', () => {
    const result = fire(newGame(), 'player1', 0, 5);
    expect(result.ok && result.outcome.result).toBe('hit');
    expect(result.ok && result.state.turn).toBe('player2');
  });

  it('alternates turns', () => {
    let state = mustFire(newGame(), 'player1', 9, 9);
    state = mustFire(state, 'player2', 9, 9);
    expect(state.turn).toBe('player1');
  });

  it('rejects a shot out of turn', () => {
    expect(fire(newGame(), 'player2', 0, 0)).toEqual({ ok: false, error: 'not-your-turn' });
  });

  it('rejects a repeat shot without using the turn', () => {
    let state = mustFire(newGame(), 'player1', 3, 3);
    state = mustFire(state, 'player2', 3, 3);
    const before = structuredClone(state);
    expect(fire(state, 'player1', 3, 3)).toEqual({ ok: false, error: 'already-shot' });
    expect(state).toEqual(before);
    expect(state.turn).toBe('player1');
  });

  it('records the shot on the shooter only', () => {
    const state = mustFire(newGame(), 'player1', 0, 5);
    expect(state.players.player1.shots).toEqual([{ coord: { row: 0, col: 5 }, result: 'hit' }]);
    expect(state.players.player2.shots).toEqual([]);
    expect(hasShot(state, 'player1', { row: 0, col: 5 })).toBe(true);
    expect(hasShot(state, 'player2', { row: 0, col: 5 })).toBe(false);
  });

  it('never mutates the input state', () => {
    const state = newGame();
    const before = structuredClone(state);
    mustFire(state, 'player1', 0, 5);
    expect(state).toEqual(before);
  });
});

describe('applyAction: shot results (SPEC §5.2)', () => {
  it('reports a miss', () => {
    const result = fire(newGame(), 'player1', 9, 9);
    expect(result.ok && result.outcome).toEqual({ shooter: 'player1', coord: { row: 9, col: 9 }, result: 'miss', winner: null });
  });

  it('names the ship on a hit', () => {
    const result = fire(newGame(), 'player1', 4, 6); // enemy Cruiser at row 4, cols 5–7
    expect(result.ok && result.outcome).toEqual({
      shooter: 'player1',
      coord: { row: 4, col: 6 },
      result: 'hit',
      ship: 'Cruiser',
      sunk: false,
      winner: null,
    });
  });

  it('marks only the shot that completes a ship as sinking it', () => {
    let state = newGame();
    const first = fire(state, 'player1', 8, 5);
    expect(first.ok && first.outcome.result === 'hit' && first.outcome.sunk).toBe(false);
    state = mustFire(state, 'player1', 8, 5);
    state = mustFire(state, 'player2', 9, 9);
    const last = fire(state, 'player1', 8, 6);
    expect(last.ok && last.outcome).toMatchObject({ result: 'hit', ship: 'Destroyer', sunk: true });
  });

  it('reports the computer’s hits on the human’s ships too', () => {
    const state = mustFire(newGame(), 'player1', 9, 9);
    const result = fire(state, 'player2', 0, 2); // human Carrier at row 0, cols 0–4
    expect(result.ok && result.outcome).toMatchObject({ shooter: 'player2', result: 'hit', ship: 'Carrier', sunk: false });
  });
});

describe('viewFor', () => {
  it('shows own fleet and both sets of shots from that player’s side', () => {
    let state = mustFire(newGame(), 'player1', 0, 5);
    state = mustFire(state, 'player2', 9, 9);
    const view = viewFor(state, 'player1');
    expect(view.fleet).toEqual(fleetA);
    expect(view.outgoingShots).toEqual([{ coord: { row: 0, col: 5 }, result: 'hit' }]);
    expect(view.incomingShots).toEqual([{ coord: { row: 9, col: 9 }, result: 'miss' }]);
  });

  it('never exposes enemy ships that are not sunk', () => {
    const state = mustFire(newGame(), 'player1', 0, 5); // one hit on the enemy Carrier
    expect(viewFor(state, 'player1').sunkEnemyShips).toEqual([]);
    // The only ships in the view are the player's own.
    expect(viewFor(state, 'player1').fleet).toEqual(fleetA);
  });

  it('reveals an enemy ship once sunk', () => {
    let state = newGame();
    // Sink the enemy Destroyer at row 8, cols 5–6; player2 fires harmless misses in between.
    state = mustFire(state, 'player1', 8, 5);
    state = mustFire(state, 'player2', 9, 9);
    state = mustFire(state, 'player1', 8, 6);
    expect(viewFor(state, 'player1').sunkEnemyShips.map((s) => s.name)).toEqual(['Destroyer']);
  });
});

/** player1 sinks every enemy ship except the ones named; player2 only fires misses at its own empty rows. */
const playUntilSunk = (keepAfloat: string[] = []): GameState => {
  let state = newGame();
  const targets = fleetB.filter((ship) => !keepAfloat.includes(ship.name)).flatMap(shipCells);
  // Human fleetA sits in cols 0–4 on even rows, so odd rows are safe misses for player2.
  const safeMisses = Array.from({ length: 50 }, (_, i) => ({ row: (i % 5) * 2 + 1, col: Math.floor(i / 5) }));
  targets.forEach((coord, i) => {
    state = mustFire(state, 'player1', coord.row, coord.col);
    const miss = safeMisses[i];
    if (!state.winner && miss) state = mustFire(state, 'player2', miss.row, miss.col);
  });
  return state;
};

describe('applyAction: win condition (SPEC §5.3)', () => {
  it('has no winner while any enemy ship is afloat', () => {
    const state = playUntilSunk(['Destroyer']);
    expect(state.winner).toBeNull();
    expect(viewFor(state, 'player1').sunkEnemyShips).toHaveLength(4);
  });

  it('sets the winner on the shot that sinks the last ship', () => {
    let state = playUntilSunk(['Destroyer']);
    state = mustFire(state, 'player1', 8, 5);
    state = mustFire(state, 'player2', 9, 9);
    const last = fire(state, 'player1', 8, 6);
    expect(last.ok && last.outcome).toMatchObject({ result: 'hit', ship: 'Destroyer', sunk: true, winner: 'player1' });
    expect(last.ok && last.state.winner).toBe('player1');
    expect(last.ok && last.state.endReason).toBe('allSunk');
    expect(last.ok && last.state.turn).toBe('player1');
  });

  it('rejects every action after game over', () => {
    const state = playUntilSunk();
    expect(state.winner).toBe('player1');
    expect(fire(state, 'player1', 9, 9)).toEqual({ ok: false, error: 'game-over' });
    expect(fire(state, 'player2', 9, 9)).toEqual({ ok: false, error: 'game-over' });
  });

  it('lets the computer win too', () => {
    let state = mustFire(newGame(), 'player1', 9, 9);
    const humanCells = fleetA.flatMap(shipCells);
    const safe = Array.from({ length: 40 }, (_, i) => ({ row: (i % 5) * 2 + 1, col: 5 + Math.floor(i / 5) }));
    humanCells.forEach((coord, i) => {
      state = mustFire(state, 'player2', coord.row, coord.col);
      const miss = safe[i];
      if (!state.winner && miss) state = mustFire(state, 'player1', miss.row, miss.col);
    });
    expect(state.winner).toBe('player2');
  });
});

describe('applyAction: surrender (SPEC §5.4)', () => {
  const surrender = (state: GameState, player: 'player1' | 'player2') => applyAction(state, { type: 'surrender', player });

  it('ends the game at once with the opponent as winner', () => {
    const result = surrender(newGame(), 'player1');
    expect(result.ok && result.outcome).toEqual({ result: 'surrender', player: 'player1', winner: 'player2' });
    expect(result.ok && result.state.winner).toBe('player2');
    expect(result.ok && result.state.endReason).toBe('surrender');
  });

  it('is allowed while the opponent is taking their turn', () => {
    const state = mustFire(newGame(), 'player1', 9, 9); // now player2's turn
    const result = surrender(state, 'player1');
    expect(result.ok && result.state.winner).toBe('player2');
  });

  it('keeps the shots taken so far', () => {
    const state = mustFire(newGame(), 'player1', 0, 5);
    const result = surrender(state, 'player1');
    expect(result.ok && result.state.players.player1.shots).toHaveLength(1);
  });

  it('rejects any move after a surrender', () => {
    const result = surrender(newGame(), 'player1');
    if (!result.ok) throw new Error(result.error);
    expect(fire(result.state, 'player1', 0, 0)).toEqual({ ok: false, error: 'game-over' });
    expect(fire(result.state, 'player2', 0, 0)).toEqual({ ok: false, error: 'game-over' });
    expect(surrender(result.state, 'player2')).toEqual({ ok: false, error: 'game-over' });
  });

  it('cannot surrender a game that is already won', () => {
    expect(surrender(playUntilSunk(), 'player2')).toEqual({ ok: false, error: 'game-over' });
  });

  it('never mutates the input state', () => {
    const state = newGame();
    const before = structuredClone(state);
    surrender(state, 'player1');
    expect(state).toEqual(before);
  });
});

describe('viewFor: revealing the enemy fleet after the game (SPEC §5.3, §5.4)', () => {
  it('reveals nothing while the game is running', () => {
    const state = mustFire(newGame(), 'player1', 0, 5);
    expect(viewFor(state, 'player1').revealedEnemyShips).toEqual([]);
  });

  it('reveals every unsunk enemy ship after a surrender', () => {
    let state = newGame();
    state = mustFire(state, 'player1', 8, 5);
    state = mustFire(state, 'player2', 9, 9);
    state = mustFire(state, 'player1', 8, 6); // enemy Destroyer sunk
    const result = applyAction(state, { type: 'surrender', player: 'player2' });
    if (!result.ok) throw new Error(result.error);
    const view = viewFor(result.state, 'player1');
    expect(view.sunkEnemyShips.map((s) => s.name)).toEqual(['Destroyer']);
    expect(view.revealedEnemyShips.map((s) => s.name)).toEqual(['Carrier', 'Battleship', 'Cruiser', 'Submarine']);
  });

  it('reveals the winner’s remaining ships to the loser after a normal finish', () => {
    const state = playUntilSunk(); // player1 sank everything
    expect(viewFor(state, 'player2').revealedEnemyShips).toEqual(fleetA);
    expect(viewFor(state, 'player1').revealedEnemyShips).toEqual([]);
  });
});
