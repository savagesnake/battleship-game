import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from '../game/constants';
import { tokens } from '../theme';
import {
  cellAt,
  cellCenter,
  computeLayout,
  computeMenuLayout,
  computePlacementLayout,
  computeResultsLayout,
  fitShipArt,
  fitWithin,
  shapeFor,
  type LayoutTokens,
  type Rect,
  type ScreenShape,
} from './boardLayout';

const shapes: ScreenShape[] = ['wide', 'tall'];
/** Buttons are positioned by their centre; turn that into a top-left box. */
const centred = (r: Rect): Rect => ({ ...r, x: r.x - r.width / 2, y: r.y - r.height / 2 });
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const soundButton = (at: { x: number; y: number }): Rect =>
  centred({ ...at, width: tokens.sizes.soundButtonWidth, height: tokens.sizes.smallButtonHeight });

function expectNoOverlap(boxes: Rect[]): void {
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(overlaps(a, b), JSON.stringify([a, b])).toBe(false)));
}

function expectInside(box: Rect, width: number, height: number): void {
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
}

describe.each(shapes)('battle layout (%s)', (shape) => {
  const layout = computeLayout(shape);
  const block = (grid: typeof layout.target): Rect => ({
    x: grid.originX - layout.labelGutter,
    y: grid.titleY,
    width: layout.labelGutter + layout.gridPixels,
    height: grid.originY - grid.titleY + layout.gridPixels,
  });
  const boxes = [
    layout.hud,
    block(layout.target),
    block(layout.ocean),
    layout.targetRoster,
    ...(layout.oceanRoster ? [layout.oceanRoster] : []),
  ];

  it('fits everything on screen without overlaps', () => {
    boxes.forEach((box) => expectInside(box, layout.width, layout.height));
    expectNoOverlap(boxes);
  });

  it('leaves room for titles and labels above each grid', () => {
    for (const grid of [layout.target, layout.ocean]) {
      expect(grid.originY - grid.titleY).toBe(tokens.spacing.sectionTitleHeight + tokens.sizes.labelGutter);
    }
  });

  it('draws BOARD_SIZE cells per side', () => {
    expect(layout.gridPixels).toBe(BOARD_SIZE * layout.target.cellSize);
    expect(layout.ocean.cellSize).toBe(layout.target.cellSize);
  });

  it('keeps the buttons and text inside the top bar, clear of each other', () => {
    const { hud } = layout;
    const button = centred({ ...hud.button, width: tokens.sizes.smallButtonWidth, height: tokens.sizes.smallButtonHeight });
    const [headline, detail] = hud.lines;
    // About as tall as each line's text.
    const line = ({ y, width }: typeof headline, height: number): Rect => ({ x: hud.text.x - width * hud.text.align, y: y - height / 2, width, height });
    const boxes = [button, soundButton(hud.sound.button), line(headline, 28), line(detail, 18), ...(hud.logo ? [hud.logo] : [])];
    expectNoOverlap(boxes);
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(hud.x);
      expect(box.x + box.width).toBeLessThanOrEqual(hud.x + hud.width);
    }
    expect(detail.y).toBeGreaterThan(headline.y);
    expect(detail.y).toBeLessThan(hud.y + hud.height);
  });

  it('opens the sound menu on screen, just under its button', () => {
    for (const { button, menu } of [layout.hud.sound, layout.hud.soundAlone]) {
      const box = soundButton(button);
      expectInside(menu, layout.width, layout.height);
      expectNoOverlap([box, menu]);
      expect(menu.y - (box.y + box.height)).toBeLessThanOrEqual(tokens.spacing.buttonGap);
      expect(menu.x).toBeLessThanOrEqual(box.x);
      expect(menu.x + menu.width).toBeGreaterThanOrEqual(box.x + box.width);
    }
  });

  it('reflows when the cell size changes', () => {
    const { sizes } = tokens;
    const bigger: LayoutTokens = {
      ...tokens,
      sizes: { ...sizes, cellSize: sizes.cellSize * 2, cellSizeTall: sizes.cellSizeTall * 2 },
    };
    const big = computeLayout(shape, bigger);
    expect(big.gridPixels).toBe(layout.gridPixels * 2);
    expect(big.width).toBeGreaterThan(layout.width);
    expect(big.height).toBeGreaterThan(layout.height);
  });

  it('round-trips every cell on both grids and returns null outside', () => {
    for (const grid of [layout.target, layout.ocean]) {
      for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
          const { x, y } = cellCenter(grid, { row, col });
          expect(cellAt(grid, x, y)).toEqual({ row, col });
        }
      }
      expect(cellAt(grid, grid.originX - 1, grid.originY + 1)).toBeNull();
      expect(cellAt(grid, grid.originX + 1, grid.originY - 1)).toBeNull();
      expect(cellAt(grid, grid.originX + layout.gridPixels, grid.originY + 1)).toBeNull();
      expect(cellAt(grid, grid.originX + 1, grid.originY + layout.gridPixels)).toBeNull();
    }
  });
});

describe('screen shape (SPEC §3)', () => {
  it('puts the boards side by side when wide and stacked, target on top, when tall', () => {
    const wide = computeLayout('wide');
    expect(wide.ocean.originY).toBe(wide.target.originY);
    expect(wide.ocean.originX).toBeLessThan(wide.target.originX);
    const tall = computeLayout('tall');
    expect(tall.ocean.originX).toBe(tall.target.originX);
    expect(tall.target.originY).toBeLessThan(tall.ocean.originY);
  });

  it.each([
    [1440, 900, 'wide'],
    [1920, 950, 'wide'],
    [1024, 768, 'wide'],
    [390, 844, 'tall'],
    [768, 1024, 'tall'],
  ] as const)('%i × %i is %s', (width, height, shape) => {
    expect(shapeFor(width, height)).toBe(shape);
  });
});

describe.each(shapes)('placement layout (%s)', (shape) => {
  const base = computeLayout(shape);
  const p = computePlacementLayout(shape);
  const buttons = Object.values(p.buttons).map(centred);

  it('fits the grid, ship rows and buttons without overlaps', () => {
    const grid = { x: p.grid.originX, y: p.grid.originY, width: base.gridPixels, height: base.gridPixels };
    const boxes = [base.hud, grid, ...p.pickerRows, ...buttons];
    boxes.forEach((box) => expectInside(box, base.width, base.height));
    expectNoOverlap(boxes);
  });

  it('has one row per ship', () => {
    expect(p.pickerRows).toHaveLength(5);
  });
});

describe.each(shapes)('menu layout (%s)', (shape) => {
  const base = computeLayout(shape);
  const m = computeMenuLayout(shape);

  it('stacks logo, Play and theme cards inside the column', () => {
    const boxes = [m.logo, centred(m.playButton), ...m.themeCards];
    expectInside(m.column, base.width, base.height);
    expectNoOverlap(boxes);
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(m.column.x);
      expect(box.x + box.width).toBeLessThanOrEqual(m.column.x + m.column.width);
      expect(box.y + box.height).toBeLessThanOrEqual(m.column.y + m.column.height);
    }
  });

  it('keeps the speaker button clear of the menu', () => {
    const button = soundButton(base.hud.soundAlone.button);
    expectInside(button, base.width, base.height);
    expectNoOverlap([button, m.column]);
  });

  it('puts the theme heading between Play and the cards', () => {
    const play = centred(m.playButton);
    expect(m.themeLabel.y).toBeGreaterThan(play.y + play.height);
    expect(m.themeLabel.y).toBeLessThan(m.themeCards[0]?.y ?? 0);
  });
});

describe.each(shapes)('results layout (%s)', (shape) => {
  const base = computeLayout(shape);
  const r = computeResultsLayout(shape);

  it('keeps the speaker button clear of the title and panel', () => {
    const title = centred({ ...r.title, height: 60 });
    expectNoOverlap([soundButton(base.hud.soundAlone.button), title, r.panel]);
  });

  it('keeps the title above the panel and the rows above the buttons', () => {
    expectInside(r.panel, base.width, base.height);
    expect(r.title.y).toBeGreaterThan(0);
    expect(r.title.y).toBeLessThan(r.panel.y);
    const buttons = r.buttons.map(centred);
    expectNoOverlap(buttons);
    const lastRow = r.rows.at(-1);
    expect((lastRow?.y ?? Infinity) + tokens.sizes.resultsRowHeight / 2).toBeLessThanOrEqual(buttons[0]?.y ?? 0);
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
    const { width, height } = computeMenuLayout('wide').logo;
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
