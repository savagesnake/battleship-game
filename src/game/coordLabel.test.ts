import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from './constants';
import { COLUMN_LABELS, formatCoord, parseCoord, ROW_LABELS } from './coordLabel';

describe('labels (SPEC §3)', () => {
  it('uses letters A–N for rows, down the left side', () => {
    expect(ROW_LABELS.join('')).toBe('ABCDEFGHIJKLMN');
  });

  it('uses numbers 1–14 for columns, across the top', () => {
    expect(COLUMN_LABELS).toEqual(Array.from({ length: 14 }, (_, i) => String(i + 1)));
  });

  it('has one label per row and column', () => {
    expect(ROW_LABELS).toHaveLength(BOARD_SIZE);
    expect(COLUMN_LABELS).toHaveLength(BOARD_SIZE);
  });
});

describe('formatCoord', () => {
  it('writes the row letter then the column number', () => {
    expect(formatCoord({ row: 0, col: 0 })).toBe('A1');
    expect(formatCoord({ row: 2, col: 6 })).toBe('C7');
    expect(formatCoord({ row: 13, col: 13 })).toBe('N14');
  });
});

describe('parseCoord', () => {
  it('round-trips every cell', () => {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        expect(parseCoord(formatCoord({ row, col }))).toEqual({ row, col });
      }
    }
  });

  it('is case-insensitive and trims spaces', () => {
    expect(parseCoord(' c7 ')).toEqual({ row: 2, col: 6 });
  });

  it.each(['O1', 'A15', 'A0', '', '7C', 'AA1', 'A-1', 'A01'])('rejects %o', (text) => {
    expect(parseCoord(text)).toBeNull();
  });
});
