import { BOARD_SIZE } from '../game/constants';
import type { Coord } from '../schemas/coord';
import { tokens as sharedTokens } from '../theme';

/** The subset of shared tokens layout depends on, so tests can try other sizes. */
export interface LayoutTokens {
  sizes: {
    cellSize: number;
    labelGutter: number;
    pickerRowHeight: number;
    smallButtonWidth: number;
    smallButtonHeight: number;
  };
  spacing: {
    margin: number;
    gridGap: number;
    sectionTitleHeight: number;
    statusHeight: number;
    statusLineHeight: number;
    sectionGap: number;
    buttonGap: number;
  };
}

export interface GridLayout {
  /** Top-left corner of cell A1. */
  originX: number;
  originY: number;
  cellSize: number;
  /** Top of the section title above the column labels. */
  titleY: number;
}

export interface Layout {
  width: number;
  height: number;
  gridPixels: number;
  labelGutter: number;
  target: GridLayout;
  ocean: GridLayout;
  /** Status area under the ocean grid; `lines` are the vertical centres of its two text lines. */
  status: { x: number; y: number; width: number; height: number; lines: readonly [number, number] };
}

/**
 * Stacked layout (SPEC §3): target grid on top, ocean grid below, status bar at the bottom.
 * Each grid block = section title, column labels, then the grid; row labels sit in a left gutter.
 * Everything derives from theme tokens, so changing cellSize reflows the whole screen (SPEC §8).
 */
export function computeLayout(tokens: LayoutTokens = sharedTokens): Layout {
  const { cellSize, labelGutter } = tokens.sizes;
  const { margin, gridGap, sectionTitleHeight, statusHeight, statusLineHeight } = tokens.spacing;
  const gridPixels = BOARD_SIZE * cellSize;
  const originX = margin + labelGutter;
  const headerHeight = sectionTitleHeight + labelGutter;

  const gridAt = (blockTop: number): GridLayout => ({
    originX,
    originY: blockTop + headerHeight,
    cellSize,
    titleY: blockTop,
  });

  const target = gridAt(margin);
  const ocean = gridAt(target.originY + gridPixels + gridGap);
  const statusY = ocean.originY + gridPixels;
  const firstLineY = statusY + (statusHeight - statusLineHeight * 2) / 2 + statusLineHeight / 2;

  return {
    width: originX + gridPixels + margin,
    height: statusY + statusHeight + margin,
    gridPixels,
    labelGutter,
    target,
    ocean,
    status: {
      x: originX,
      y: statusY,
      width: gridPixels,
      height: statusHeight,
      lines: [firstLineY, firstLineY + statusLineHeight] as const,
    },
  };
}

export const layout = computeLayout();

export function cellTopLeft(grid: GridLayout, coord: Coord): { x: number; y: number } {
  return { x: grid.originX + coord.col * grid.cellSize, y: grid.originY + coord.row * grid.cellSize };
}

export function cellCenter(grid: GridLayout, coord: Coord): { x: number; y: number } {
  const { x, y } = cellTopLeft(grid, coord);
  return { x: x + grid.cellSize / 2, y: y + grid.cellSize / 2 };
}

/** Which cell a canvas point falls in, or null if it's outside the grid. */
export function cellAt(grid: GridLayout, x: number, y: number): Coord | null {
  const col = Math.floor((x - grid.originX) / grid.cellSize);
  const row = Math.floor((y - grid.originY) / grid.cellSize);
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return null;
  return { row, col };
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacementLayout {
  grid: GridLayout;
  /** One row per fleet ship, top to bottom. */
  pickerRows: Rect[];
  /** Centres of the 2×2 buttons: Rotate, Randomize, Reset, Ready. */
  buttons: { rotate: Point; randomize: Point; reset: Point; ready: Point };
  hint: Point;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Placement screen (SPEC §4.3): the player's grid in the top slot, then the ship picker,
 * a 2×2 block of buttons and a hint line. Uses the same canvas as Battle.
 */
export function computePlacementLayout(tokens: LayoutTokens = sharedTokens, shipCount = 5): PlacementLayout {
  const base = computeLayout(tokens);
  const { pickerRowHeight, smallButtonWidth, smallButtonHeight } = tokens.sizes;
  const { sectionGap, buttonGap } = tokens.spacing;
  const left = base.target.originX;
  const width = base.gridPixels;

  const pickerTop = base.target.originY + base.gridPixels + sectionGap;
  const pickerRows = Array.from({ length: shipCount }, (_, i) => ({
    x: left,
    y: pickerTop + i * pickerRowHeight,
    width,
    height: pickerRowHeight,
  }));

  const buttonsTop = pickerTop + shipCount * pickerRowHeight + sectionGap;
  const centre = left + width / 2;
  const colX = [centre - (smallButtonWidth + buttonGap) / 2, centre + (smallButtonWidth + buttonGap) / 2] as const;
  const rowY = [
    buttonsTop + smallButtonHeight / 2,
    buttonsTop + smallButtonHeight * 1.5 + buttonGap,
  ] as const;

  return {
    grid: base.target,
    pickerRows,
    buttons: {
      rotate: { x: colX[0], y: rowY[0] },
      randomize: { x: colX[1], y: rowY[0] },
      reset: { x: colX[0], y: rowY[1] },
      ready: { x: colX[1], y: rowY[1] },
    },
    hint: { x: centre, y: buttonsTop + smallButtonHeight * 2 + buttonGap + sectionGap },
  };
}

export const placementLayout = computePlacementLayout();
