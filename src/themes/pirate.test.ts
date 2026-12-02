import { describe, expect, it } from 'vitest';
import { announce, shotStatus } from '../game/announce';
import type { ShotOutcome } from '../game/game';
import { FLEET } from '../game/fleet';
import { pirateTheme } from './pirate';

const { text } = pirateTheme;
const hit: ShotOutcome = { shooter: 'player1', coord: { row: 1, col: 6 }, result: 'hit', ship: 'Carrier', sunk: false, winner: null };

describe('pirateTheme', () => {
  it('is titled Ironclad Grid: Pirates', () => {
    expect(text.title).toBe('Ironclad Grid: Pirates');
  });

  it('gives every ship a pirate name', () => {
    expect(FLEET.map(({ name }) => text.shipNames[name])).toEqual(['Galleon', 'Frigate', 'Brigantine', 'Schooner', 'Sloop']);
  });

  it('announces in pirate', () => {
    expect(announce({ ...hit, result: 'miss' }, text)).toBe('Splash! Ye missed');
    expect(announce(hit, text)).toBe('Ye struck me Galleon!');
    expect(announce({ ...hit, sunk: true }, text)).toBe('Arr, ye sank me Galleon!');
  });

  it('builds the status line from the viewer’s side', () => {
    expect(shotStatus(hit, 'player1', text)).toBe('Ye fired at B7: Ye struck me Galleon!');
    expect(shotStatus({ ...hit, shooter: 'player2', ship: 'Cruiser', sunk: true }, 'player1', text)).toBe(
      'Enemy fired at B7: Arr, ye sank me Brigantine!',
    );
  });

  it('formats game-over stats', () => {
    expect(text.statsLine('Ye', { shots: 42, hits: 17, accuracy: 17 / 42 }, '40%')).toBe(
      'Ye — cannonballs: 42 · hits: 17 · aim: 40%',
    );
  });
});
