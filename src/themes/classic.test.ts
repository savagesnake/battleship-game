import { describe, expect, it } from 'vitest';
import { FLEET } from '../game/fleet';
import { classicTheme } from './classic';

describe('classicTheme', () => {
  const { text } = classicTheme;

  it('names every ship, with the 4-cell ship shown as Dreadnought', () => {
    expect(FLEET.map(({ name }) => text.shipNames[name])).toEqual(['Carrier', 'Dreadnought', 'Cruiser', 'Submarine', 'Destroyer']);
  });

  it('keeps the original v1 wording', () => {
    expect(text.title).toBe('Ironclad Grid');
    expect(text.placed('Carrier')).toBe('Carrier — placed');
    expect(text.rotate('↔')).toBe('Rotate (↔)');
    expect(text.statsLine('You', { shots: 42, hits: 17, accuracy: 17 / 42 }, '40%')).toBe(
      'You — shots: 42 · hits: 17 · accuracy: 40%',
    );
  });
});
