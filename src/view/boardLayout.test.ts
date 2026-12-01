import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from '../game/constants';
import { tokens } from '../theme';
import { cellAt, cellCenter, computeLayout, fitWithin, layout, menuLayout, placementLayout, type LayoutTokens } from './boardLayout';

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

describe('computeMenuLayout', () => {
  const m = menuLayout;
  const { buttonHeight, smallButtonWidth, smallButtonHeight, pickerShipHeight } = tokens.sizes;

  it('stacks title, mode buttons, theme label, theme buttons and previews top to bottom', () => {
    const [firstMode, lastMode] = [m.modeButtons[0], m.modeButtons[m.modeButtons.length - 1]];
    const [themeButton, preview] = [m.themeButtons[0], m.themePreviews[0]];
    if (!firstMode || !lastMode || !themeButton || !preview) throw new Error('missing layout entries');
    expect(m.title.y + tokens.spacing.titleAreaHeight / 2).toBeLessThan(firstMode.y - buttonHeight / 2);
    expect(lastMode.y + buttonHeight / 2).toBeLessThan(m.themeLabel.y);
    expect(m.themeLabel.y).toBeLessThan(themeButton.y - smallButtonHeight / 2);
    expect(preview.y - pickerShipHeight / 2).toBeGreaterThan(themeButton.y + smallButtonHeight / 2);
  });

  it('puts the theme buttons side by side without touching', () => {
    const [a, b] = m.themeButtons;
    if (!a || !b) throw new Error('expected two theme buttons');
    expect(a.y).toBe(b.y);
    expect(b.x - a.x).toBeGreaterThan(smallButtonWidth);
  });

  it('fits inside the canvas', () => {
    const preview = m.themePreviews[0];
    if (!preview) throw new Error('missing preview');
    expect(m.title.y - tokens.spacing.titleAreaHeight / 2).toBeGreaterThan(0);
    expect(preview.y + pickerShipHeight / 2).toBeLessThan(layout.height);
    for (const b of m.themeButtons) {
      expect(b.x - smallButtonWidth / 2).toBeGreaterThanOrEqual(0);
      expect(b.x + smallButtonWidth / 2).toBeLessThanOrEqual(layout.width);
    }
  });
});

describe('title-line button (Surrender / Main menu)', () => {
  const { tinyButtonWidth: w, tinyButtonHeight: h } = tokens.sizes;
  const s = layout.titleButton;

  it('sits on the Target title line, right-aligned with the grid', () => {
    expect(s.x + w / 2).toBe(layout.target.originX + layout.gridPixels);
    expect(s.y - h / 2).toBeGreaterThanOrEqual(layout.target.titleY);
  });

  it('stays above the column labels and grid', () => {
    expect(s.y + h / 2).toBeLessThanOrEqual(layout.target.originY - tokens.sizes.labelGutter);
  });

  it('leaves room on the left for the section title', () => {
    expect(s.x - w / 2).toBeGreaterThan(layout.target.originX + layout.gridPixels / 2);
  });

  it('is in the same spot on the Placement screen', () => {
    expect(placementLayout.titleButton).toEqual(s);
    expect(placementLayout.grid).toEqual(layout.target);
  });
});

describe('menu title area', () => {
  it('uses nearly the full canvas width', () => {
    expect(menuLayout.titleArea.width).toBe(layout.width - tokens.spacing.logoMargin * 2);
    expect(menuLayout.titleArea.height).toBe(tokens.spacing.titleAreaHeight);
  });
});

describe('fitWithin', () => {
  it('shrinks a wide image to the max width', () => {
    expect(fitWithin(1000, 200, 500, 300)).toEqual({ width: 500, height: 100 });
  });

  it('shrinks a tall image to the max height', () => {
    expect(fitWithin(400, 800, 500, 200)).toEqual({ width: 100, height: 200 });
  });

  it('shows the real logo (881 × 478) large in the menu title area, keeping its shape', () => {
    const { width, height } = menuLayout.titleArea;
    const logo = fitWithin(881, 478, width, height);
    expect(logo.width / logo.height).toBeCloseTo(881 / 478);
    expect(logo.width).toBeGreaterThan(360);
    expect(logo.height).toBeLessThanOrEqual(height);
  });

  it('never enlarges a small image', () => {
    expect(fitWithin(100, 50, 500, 300)).toEqual({ width: 100, height: 50 });
  });

  it('leaves an exact fit unchanged', () => {
    expect(fitWithin(344, 160, 344, 160)).toEqual({ width: 344, height: 160 });
  });
});
