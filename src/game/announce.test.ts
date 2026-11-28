import { describe, expect, it } from 'vitest';
import { announce, describeShot, shotStatus } from './announce';
import type { ShotOutcome } from './game';

const miss: ShotOutcome = { shooter: 'player1', coord: { row: 6, col: 1 }, result: 'miss', winner: null };
const hit: ShotOutcome = { shooter: 'player1', coord: { row: 6, col: 1 }, result: 'hit', ship: 'Cruiser', sunk: false, winner: null };
const sunk: ShotOutcome = { ...hit, sunk: true };
const computerHit: ShotOutcome = { shooter: 'player2', coord: { row: 2, col: 2 }, result: 'hit', ship: 'Destroyer', sunk: false, winner: null };

describe('announce (SPEC §5.2)', () => {
  it('says Miss', () => expect(announce(miss)).toBe('Miss'));
  it('names the ship on a hit', () => expect(announce(hit)).toBe('Hit — Cruiser'));
  it('announces a sinking', () => expect(announce(sunk)).toBe('You sank my Cruiser!'));
});

describe('describeShot', () => {
  it('uses "You" for the viewer’s own shots', () => {
    expect(describeShot(hit, 'player1', 'Computer')).toBe('You fired at B7');
  });

  it('uses the opponent’s name for their shots', () => {
    expect(describeShot(computerHit, 'player1', 'Computer')).toBe('Computer fired at C3');
  });
});

describe('shotStatus', () => {
  it('combines who fired where with the announcement', () => {
    expect(shotStatus(hit, 'player1', 'Computer')).toBe('You fired at B7: Hit — Cruiser');
    expect(shotStatus(miss, 'player1', 'Computer')).toBe('You fired at B7: Miss');
    expect(shotStatus(computerHit, 'player1', 'Computer')).toBe('Computer fired at C3: Hit — Destroyer');
  });
});
