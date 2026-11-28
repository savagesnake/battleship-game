import type { Coord } from '../schemas/coord';
import type { Action, GameState, PlayerId } from '../schemas/game';
import type { GameSetup } from '../schemas/gameSetup';
import type { PlayerView } from '../schemas/playerView';
import type { ShipName } from '../schemas/ship';
import { shipCells } from './fleet';
import { allShipsSunk, isSunk } from './sunk';

export type ActionError = 'not-your-turn' | 'already-shot' | 'game-over';

/** What a shot did (SPEC §5.2): a miss, or a hit that names the ship and says whether it sank it. */
export type ShotOutcome = { shooter: PlayerId; coord: Coord; winner: PlayerId | null } & (
  | { result: 'miss' }
  | { result: 'hit'; ship: ShipName; sunk: boolean }
);

export type ActionResult = { ok: true; state: GameState; outcome: ShotOutcome } | { ok: false; error: ActionError };

const sameCell = (a: Coord, b: Coord) => a.row === b.row && a.col === b.col;

/** The human (player1) shoots first (SPEC §5.1). */
export function createGame(setup: GameSetup): GameState {
  return {
    mode: setup.mode,
    players: {
      player1: { fleet: setup.playerFleet, shots: [] },
      player2: { fleet: setup.computerFleet, shots: [] },
    },
    turn: 'player1',
    winner: null,
  };
}

export function opponentOf(player: PlayerId): PlayerId {
  return player === 'player1' ? 'player2' : 'player1';
}

export function hasShot(state: GameState, player: PlayerId, coord: Coord): boolean {
  return state.players[player].shots.some((shot) => sameCell(shot.coord, coord));
}

/**
 * The single entry point for moves (SPEC §9.1); the computer uses it too.
 * A turn is exactly one shot, hit or miss; then the turn passes (SPEC §5.1). Never mutates `state`.
 */
export function applyAction(state: GameState, action: Action): ActionResult {
  if (state.winner) return { ok: false, error: 'game-over' };
  if (action.player !== state.turn) return { ok: false, error: 'not-your-turn' };
  if (hasShot(state, action.player, action.coord)) return { ok: false, error: 'already-shot' };

  const shooter = action.player;
  const defender = opponentOf(shooter);
  const hitShip = state.players[defender].fleet.find((ship) =>
    shipCells(ship).some((cell) => sameCell(cell, action.coord)),
  );
  const shot = { coord: action.coord, result: hitShip ? 'hit' : 'miss' } as const;

  const shooterShots = [...state.players[shooter].shots, shot];
  // Sinking the last ship wins immediately; the turn does not pass (SPEC §5.3).
  const winner = allShipsSunk(state.players[defender].fleet, shooterShots) ? shooter : null;
  const next: GameState = {
    ...state,
    players: { ...state.players, [shooter]: { ...state.players[shooter], shots: shooterShots } },
    turn: winner ? shooter : defender,
    winner,
  };
  const base = { shooter, coord: action.coord, winner };
  const outcome: ShotOutcome = hitShip
    ? { ...base, result: 'hit', ship: hitShip.name, sunk: isSunk(hitShip, shooterShots) }
    : { ...base, result: 'miss' };
  return { ok: true, state: next, outcome };
}

/** What one player may see (SPEC §9.1): enemy ships only once sunk. */
export function viewFor(state: GameState, player: PlayerId): PlayerView {
  const own = state.players[player];
  const enemy = state.players[opponentOf(player)];
  return {
    fleet: own.fleet,
    incomingShots: enemy.shots,
    outgoingShots: own.shots,
    sunkEnemyShips: enemy.fleet.filter((ship) => isSunk(ship, own.shots)),
  };
}
