import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from '../game/constants';
import { tokens } from '../theme';
import { cellAt, cellCenter, computeLayout, fitShipArt, fitWithin, layout, menuLayout, placementLayout, type LayoutTokens } from './boardLayout';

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
  const { buttonHeight, buttonWidth, discRadius } = tokens.sizes;
  const inside = (y: number, half: number) => y - half >= m.panel.y && y + half <= m.panel.y + m.panel.height;

  it('puts the logo above the framed panel', () => {
    expect(m.title.y + m.titleArea.height / 2).toBeLessThanOrEqual(m.panel.y);
  });

  it('keeps every menu element inside the panel, top to bottom', () => {
    const [firstMode, lastMode] = [m.modeButtons[0], m.modeButtons[m.modeButtons.length - 1]];
    const [disc, discLabel] = [m.themeDiscs[0], m.themeDiscLabels[0]];
    if (!firstMode || !lastMode || !disc || !discLabel) throw new Error('missing layout entries');
    expect(inside(firstMode.y, buttonHeight / 2)).toBe(true);
    expect(lastMode.y + buttonHeight / 2).toBeLessThan(m.divider.y);
    expect(m.divider.y).toBeLessThan(m.themeLabel.y);
    expect(m.themeLabel.y).toBeLessThan(disc.y - discRadius);
    expect(disc.y + discRadius).toBeLessThan(discLabel.y);
    expect(inside(discLabel.y, tokens.spacing.statusLineHeight / 2)).toBe(true);
    expect(m.panel.width).toBeGreaterThanOrEqual(buttonWidth);
    expect(m.modeButtonWidth).toBe(m.panel.width - tokens.spacing.panelPadding * 2);
  });

  it('places the theme discs side by side without overlapping', () => {
    const [a, b] = m.themeDiscs;
    if (!a || !b) throw new Error('expected two discs');
    expect(a.y).toBe(b.y);
    expect(b.x - a.x).toBeGreaterThan(discRadius * 2);
    expect(a.x - discRadius).toBeGreaterThan(m.panel.x);
    expect(b.x + discRadius).toBeLessThan(m.panel.x + m.panel.width);
  });

  it('fits inside the canvas', () => {
    expect(m.title.y - m.titleArea.height / 2).toBeGreaterThanOrEqual(0);
    expect(m.panel.y + m.panel.height).toBeLessThanOrEqual(layout.height);
    expect(m.panel.x).toBeGreaterThanOrEqual(0);
    expect(m.panel.x + m.panel.width).toBeLessThanOrEqual(layout.width);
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

describe('board size on screen (SPEC §3, §8)', () => {
  it('draws BOARD_SIZE cells per grid side at the theme cell size', () => {
    expect(layout.gridPixels).toBe(BOARD_SIZE * tokens.sizes.cellSize);
  });

  it('sizes the canvas around the grid', () => {
    const { margin } = tokens.spacing;
    expect(layout.width).toBe(margin + tokens.sizes.labelGutter + layout.gridPixels + margin);
    expect(layout.status.y + layout.status.height + margin).toBe(layout.height);
  });
});

describe('fitShipArt', () => {
  it('limits long, thin art by the slot length and keeps its shape', () => {
    // The Cruiser art (192 × 33) in a 3-cell slot (88 × 24): length-limited, thinner than the slot.
    const size = fitShipArt(192, 33, 88, 24);
    expect(size.width).toBeCloseTo(88);
    expect(size.height).toBeLessThan(24);
    expect(size.width / size.height).toBeCloseTo(192 / 33);
  });

  it('limits wide art by the slot thickness', () => {
    const size = fitShipArt(200, 100, 300, 50);
    expect(size).toEqual({ width: 100, height: 50 });
  });

  it('fills a slot with matching proportions exactly', () => {
    expect(fitShipArt(320, 128, 152, 60.8)).toEqual({ width: 152, height: 60.8 });
  });

  it('enlarges small art up to the slot', () => {
    expect(fitShipArt(10, 2, 100, 50)).toEqual({ width: 100, height: 20 });
  });

  it('fillLength spans the slot length and may be thicker than the slot', () => {
    // A chunky 4-cell hull (480 × 170) in a 124 × 28 slot: full length, overhanging sideways.
    const size = fitShipArt(480, 170, 124, 28, 'fillLength');
    expect(size.width).toBeCloseTo(124);
    expect(size.height).toBeGreaterThan(28);
    expect(size.width / size.height).toBeCloseTo(480 / 170);
  });

  it('fillLength matches contain for long, thin art', () => {
    expect(fitShipArt(192, 33, 88, 24, 'fillLength')).toEqual(fitShipArt(192, 33, 88, 24));
  });

  it('defaults to contain', () => {
    expect(fitShipArt(480, 170, 124, 28)).toEqual(fitShipArt(480, 170, 124, 28, 'contain'));
    expect(fitShipArt(480, 170, 124, 28).height).toBeCloseTo(28);
  });
});
