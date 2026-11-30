import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from '../game/constants';
import { tokens } from '../theme';
import { cellAt, cellCenter, computeLayout, layout, placementLayout, type LayoutTokens } from './boardLayout';

const bottomOf = (grid: { originY: number }) => grid.originY + layout.gridPixels;

describe('computeLayout', () => {
  it('puts the target grid above the ocean grid without overlap', () => {
    expect(layout.target.originY).toBeLessThan(layout.ocean.originY);
    expect(bottomOf(layout.target)).toBeLessThan(layout.ocean.titleY);
  });

  it('leaves room for labels and titles above each grid', () => {
    for (const grid of [layout.target, layout.ocean]) {
      expect(grid.originY - grid.titleY).toBe(tokens.spacing.sectionTitleHeight + tokens.sizes.labelGutter);
      expect(grid.originX).toBeGreaterThanOrEqual(tokens.sizes.labelGutter);
    }
  });

  it('fits everything inside the canvas', () => {
    expect(layout.target.titleY).toBeGreaterThanOrEqual(0);
    expect(layout.target.originX + layout.gridPixels).toBeLessThanOrEqual(layout.width);
    expect(layout.status.y + layout.status.height).toBeLessThanOrEqual(layout.height);
    expect(layout.status.y).toBeGreaterThanOrEqual(bottomOf(layout.ocean));
  });

  it('fits both status lines inside the status area', () => {
    const [first, second] = layout.status.lines;
    expect(second).toBeGreaterThan(first);
    expect(first - tokens.spacing.statusLineHeight / 2).toBeGreaterThanOrEqual(layout.status.y);
    expect(second + tokens.spacing.statusLineHeight / 2).toBeLessThanOrEqual(layout.status.y + layout.status.height);
  });

  it('reflows when cellSize changes', () => {
    const bigger: LayoutTokens = { ...tokens, sizes: { ...tokens.sizes, cellSize: tokens.sizes.cellSize * 2 } };
    const big = computeLayout(bigger);
    expect(big.gridPixels).toBe(layout.gridPixels * 2);
    expect(big.width - layout.width).toBe(layout.gridPixels);
    expect(big.ocean.originY).toBeGreaterThan(layout.ocean.originY);
  });
});

describe('cellCenter / cellAt', () => {
  it('round-trips every cell on both grids', () => {
    for (const grid of [layout.target, layout.ocean]) {
      for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
          const { x, y } = cellCenter(grid, { row, col });
          expect(cellAt(grid, x, y)).toEqual({ row, col });
        }
      }
    }
  });

  it('returns null outside the grid', () => {
    const g = layout.target;
    expect(cellAt(g, g.originX - 1, g.originY + 1)).toBeNull();
    expect(cellAt(g, g.originX + 1, g.originY - 1)).toBeNull();
    expect(cellAt(g, g.originX + layout.gridPixels, g.originY + 1)).toBeNull();
    expect(cellAt(g, g.originX + 1, g.originY + layout.gridPixels)).toBeNull();
  });
});

describe('computePlacementLayout', () => {
  const p = placementLayout;
  const { smallButtonWidth: bw, smallButtonHeight: bh } = tokens.sizes;

  it('stacks grid, picker, buttons and hint without overlap', () => {
    const gridBottom = p.grid.originY + layout.gridPixels;
    const firstRow = p.pickerRows[0];
    const lastRow = p.pickerRows[p.pickerRows.length - 1];
    expect(firstRow && lastRow).toBeTruthy();
    if (!firstRow || !lastRow) return;
    expect(firstRow.y).toBeGreaterThan(gridBottom);
    expect(p.buttons.rotate.y - bh / 2).toBeGreaterThan(lastRow.y + lastRow.height);
    expect(p.hint.y).toBeGreaterThan(p.buttons.ready.y + bh / 2);
  });

  it('has one picker row per ship, stacked', () => {
    expect(p.pickerRows).toHaveLength(5);
    p.pickerRows.slice(1).forEach((row, i) => {
      const prev = p.pickerRows[i];
      if (prev) expect(row.y).toBe(prev.y + prev.height);
    });
  });

  it('keeps the buttons side by side without touching and inside the grid width', () => {
    expect(p.buttons.randomize.x - p.buttons.rotate.x).toBeGreaterThan(bw);
    expect(p.buttons.rotate.x - bw / 2).toBeGreaterThanOrEqual(p.grid.originX);
    expect(p.buttons.randomize.x + bw / 2).toBeLessThanOrEqual(p.grid.originX + layout.gridPixels);
  });

  it('fits inside the canvas', () => {
    expect(p.hint.y).toBeLessThan(layout.height - tokens.spacing.margin);
  });
});
