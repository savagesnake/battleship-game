import { describe, expect, it } from 'vitest';
import { classicTheme } from '../themes/classic';
import { announce, describeShot, shotStatus } from './announce';
import type { ShotOutcome } from './game';

const text = classicTheme.text;
const miss: ShotOutcome = { shooter: 'player1', coord: { row: 1, col: 6 }, result: 'miss', winner: null };
const hit: ShotOutcome = { shooter: 'player1', coord: { row: 1, col: 6 }, result: 'hit', ship: 'Cruiser', sunk: false, winner: null };
const sunk: ShotOutcome = { ...hit, sunk: true };
const computerHit: ShotOutcome = { shooter: 'player2', coord: { row: 2, col: 2 }, result: 'hit', ship: 'Destroyer', sunk: false, winner: null };

describe('announce (SPEC §5.2, Classic wording)', () => {
  it('says Miss', () => expect(announce(miss, text)).toBe('Miss'));
  it('names the ship on a hit', () => expect(announce(hit, text)).toBe('Hit — Cruiser'));
  it('announces a sinking', () => expect(announce(sunk, text)).toBe('You sank my Cruiser!'));

  it('uses the theme’s display names for ships', () => {
    const renamed = { ...text, shipNames: { ...text.shipNames, Cruiser: 'Brigantine' } };
    expect(announce(sunk, renamed)).toBe('You sank my Brigantine!');
  });
});

describe('describeShot', () => {
  it('uses "You" for the viewer’s own shots', () => {
    expect(describeShot(hit, 'player1', text)).toBe('You fired at B7');
  });

  it('names the opponent for their shots', () => {
    expect(describeShot(computerHit, 'player1', text)).toBe('Computer fired at C3');
  });

  it('is relative to the viewer', () => {
    expect(describeShot(computerHit, 'player2', text)).toBe('You fired at C3');
  });
});

describe('shotStatus', () => {
  it('combines who fired where with the announcement', () => {
    expect(shotStatus(hit, 'player1', text)).toBe('You fired at B7: Hit — Cruiser');
    expect(shotStatus(miss, 'player1', text)).toBe('You fired at B7: Miss');
    expect(shotStatus(computerHit, 'player1', text)).toBe('Computer fired at C3: Hit — Destroyer');
  });
});
