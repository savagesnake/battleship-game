import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from '../game/constants';
import { DEMO_VIEW } from '../game/demoView';
import { randomFleet } from '../game/placement';
import { createSeededRandom } from '../game/random';
import { ActionSchema, GameStateSchema, PlayerIdSchema, PlayerStateSchema } from './game';

const player1 = { fleet: DEMO_VIEW.fleet, shots: [] };
const player2 = { fleet: randomFleet(createSeededRandom(1)), shots: [{ coord: { row: 0, col: 0 }, result: 'miss' }] };
const state = { mode: 'vsComputer', players: { player1, player2 }, turn: 'player1', winner: null, endReason: null };

describe('PlayerIdSchema', () => {
  it('accepts both players and rejects others', () => {
    expect(PlayerIdSchema.safeParse('player1').success).toBe(true);
    expect(PlayerIdSchema.safeParse('player2').success).toBe(true);
    expect(PlayerIdSchema.safeParse('player3').success).toBe(false);
  });
});

describe('PlayerStateSchema', () => {
  it('accepts a fleet with shots', () => {
    expect(PlayerStateSchema.safeParse(player2).success).toBe(true);
  });

  it('rejects an incomplete fleet or a bad shot', () => {
    expect(PlayerStateSchema.safeParse({ ...player1, fleet: DEMO_VIEW.fleet.slice(1) }).success).toBe(false);
    expect(PlayerStateSchema.safeParse({ ...player1, shots: [{ coord: { row: 0, col: 0 } }] }).success).toBe(false);
  });
});

describe('GameStateSchema', () => {
  it('accepts a game in progress and a finished game', () => {
    expect(GameStateSchema.safeParse(state).success).toBe(true);
    expect(GameStateSchema.safeParse({ ...state, winner: 'player2', endReason: 'allSunk' }).success).toBe(true);
    expect(GameStateSchema.safeParse({ ...state, winner: 'player2', endReason: 'surrender' }).success).toBe(true);
  });

  it.each([
    ['bad turn', { ...state, turn: 'computer' }],
    ['missing winner', { mode: 'vsComputer', players: { player1, player2 }, turn: 'player1', endReason: null }],
    ['bad end reason', { ...state, winner: 'player2', endReason: 'resigned' }],
    ['missing end reason', { mode: 'vsComputer', players: { player1, player2 }, turn: 'player1', winner: null }],
    ['missing a player', { ...state, players: { player1 } }],
  ])('rejects %s', (_label, value) => {
    expect(GameStateSchema.safeParse(value).success).toBe(false);
  });
});

describe('ActionSchema', () => {
  it('accepts a fire action', () => {
    expect(ActionSchema.safeParse({ type: 'fire', player: 'player1', coord: { row: 3, col: 4 } }).success).toBe(true);
  });

  it('accepts a surrender action', () => {
    expect(ActionSchema.safeParse({ type: 'surrender', player: 'player1' }).success).toBe(true);
  });

  it.each([
    ['unknown type', { type: 'placeFleet', player: 'player1' }],
    ['off-board coord', { type: 'fire', player: 'player1', coord: { row: BOARD_SIZE, col: 0 } }],
    ['bad player', { type: 'fire', player: 'nobody', coord: { row: 0, col: 0 } }],
    ['missing coord', { type: 'fire', player: 'player1' }],
    ['surrender without player', { type: 'surrender' }],
    ['surrender by nobody', { type: 'surrender', player: 'nobody' }],
  ])('rejects %s', (_label, value) => {
    expect(ActionSchema.safeParse(value).success).toBe(false);
  });
});
