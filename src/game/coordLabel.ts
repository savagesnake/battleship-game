import type { Coord } from '../schemas/coord';
import { BOARD_SIZE } from './constants';

/** Rows are letters A, B, C… down the left side of the grid (SPEC §3). */
export const ROW_LABELS: readonly string[] = Array.from({ length: BOARD_SIZE }, (_, i) =>
  String.fromCharCode('A'.charCodeAt(0) + i),
);
/** Columns are numbers 1, 2, 3… across the top of the grid (SPEC §3). */
export const COLUMN_LABELS: readonly string[] = Array.from({ length: BOARD_SIZE }, (_, i) => String(i + 1));

/** Row letter then column number: `{ row: 2, col: 6 }` → `"C7"` (SPEC §3). */
export function formatCoord(coord: Coord): string {
  return `${ROW_LABELS[coord.row]}${COLUMN_LABELS[coord.col]}`;
}

/** `"C7"` / `"c7"` → `{ row: 2, col: 6 }`; anything off the board → `null`. */
export function parseCoord(text: string): Coord | null {
  const match = /^([A-Za-z])(\d{1,2})$/.exec(text.trim());
  if (!match) return null;
  const [, letter = '', digits = ''] = match;
  const row = ROW_LABELS.indexOf(letter.toUpperCase());
  const col = COLUMN_LABELS.indexOf(digits);
  if (row === -1 || col === -1) return null;
  return { row, col };
}
