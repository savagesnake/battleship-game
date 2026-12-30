import { BOARD_SIZE } from '../game/constants';
import type { Coord } from '../schemas/coord';
import { tokens as sharedTokens } from '../theme';
import type { ShipArtFit } from '../themes/types';

type Numbers<T> = { [K in keyof T]: number };

/** The shared tokens layout depends on, loosened to plain numbers so tests can try other sizes. */
export interface LayoutTokens {
  sizes: Numbers<typeof sharedTokens.sizes>;
  spacing: Numbers<typeof sharedTokens.spacing>;
}

/** `wide` puts the boards side by side; `tall` stacks them (SPEC §3). */
export type ScreenShape = 'wide' | 'tall';

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

export interface GridLayout {
  /** Top-left corner of cell A1. */
  originX: number;
  originY: number;
  cellSize: number;
  /** Top of the section title above the column labels. */
  titleY: number;
}

interface HudLine {
  y: number;
  width: number;
}

/** The speaker button and the menu it opens. */
export interface SoundButtonLayout {
  button: Point;
  menu: Rect;
}

/** Top bar shared by Placement and Battle: two text lines, buttons on the right and (wide only) the logo. */
export interface HudLayout extends Rect {
  /** `align` is the text origin: 0.5 centred, 0 left-aligned. */
  text: { x: number; align: 0 | 0.5 };
  /** Main line, then the supporting line. */
  lines: readonly [HudLine, HudLine];
  button: Point;
  /** Beside the main button; `soundAlone` is its place on screens without a top bar. */
  sound: SoundButtonLayout;
  soundAlone: SoundButtonLayout;
  logo: Rect | null;
}

export interface Layout {
  shape: ScreenShape;
  width: number;
  height: number;
  gridPixels: number;
  labelGutter: number;
  hud: HudLayout;
  target: GridLayout;
  ocean: GridLayout;
  /** Fleet status strips. On tall screens only the enemy's is shown; the player's own ships are in view anyway. */
  targetRoster: Rect;
  oceanRoster: Rect | null;
}

/** Everything derives from tokens, so changing a cell size reflows the whole screen (SPEC §8). */
export function computeLayout(shape: ScreenShape, tokens: LayoutTokens = sharedTokens): Layout {
  const { sizes, spacing } = tokens;
  const wide = shape === 'wide';
  const cellSize = wide ? sizes.cellSize : sizes.cellSizeTall;
  const margin = wide ? spacing.margin : spacing.marginTall;
  const hudHeight = wide ? spacing.hudHeight : spacing.hudHeightTall;
  const rosterHeight = wide ? sizes.rosterHeight : sizes.rosterHeightTall;
  const gridPixels = BOARD_SIZE * cellSize;
  const blockWidth = sizes.labelGutter + gridPixels;
  const headerHeight = spacing.sectionTitleHeight + sizes.labelGutter;

  const gridAt = (blockLeft: number, blockTop: number): GridLayout => ({
    originX: blockLeft + sizes.labelGutter,
    originY: blockTop + headerHeight,
    cellSize,
    titleY: blockTop,
  });
  const rosterUnder = (grid: GridLayout): Rect => ({
    x: grid.originX,
    y: grid.originY + gridPixels + spacing.sectionGap / 2,
    width: gridPixels,
    height: rosterHeight,
  });

  const boardsTop = margin + hudHeight + spacing.sectionGap;
  const width = wide ? margin * 2 + blockWidth * 2 + spacing.gridGap : margin * 2 + blockWidth;

  // Wide: own fleet on the left, firing right at the enemy. Tall: target on top, own fleet below.
  const target = gridAt(wide ? margin + blockWidth + spacing.gridGap : margin, boardsTop);
  const targetRoster = rosterUnder(target);
  const ocean = wide ? gridAt(margin, boardsTop) : gridAt(margin, targetRoster.y + rosterHeight + spacing.gridGapTall);
  const oceanRoster = wide ? rosterUnder(ocean) : null;
  const contentBottom = oceanRoster ? oceanRoster.y + oceanRoster.height : ocean.originY + gridPixels;

  const hudInner = { x: margin, y: margin, width: width - margin * 2, height: hudHeight };
  const logoWidth = hudHeight * 2;
  const right = margin + hudInner.width;
  const buttonsWidth = sizes.smallButtonWidth + spacing.buttonGap + sizes.soundButtonWidth;
  // Tall windows are too narrow for text beside the buttons, so the supporting line gets its own row below.
  const buttonY = wide ? margin + hudHeight / 2 : margin + sizes.smallButtonHeight / 2;
  const soundEndingAt = (end: number): SoundButtonLayout => ({
    button: { x: end - sizes.soundButtonWidth / 2, y: buttonY },
    menu: {
      // Lined up with the button's right edge, unless that would run off a narrow screen.
      x: Math.max(margin, end - sizes.soundMenuWidth),
      y: buttonY + sizes.smallButtonHeight / 2 + spacing.soundMenuPadding,
      width: sizes.soundMenuWidth,
      height: sizes.soundMenuRowHeight * 2 + spacing.soundMenuPadding * 2,
    },
  });
  const centredWidth = hudInner.width - (Math.max(logoWidth, buttonsWidth) + spacing.margin) * 2;
  const hud: HudLayout = {
    ...hudInner,
    text: wide ? { x: width / 2, align: 0.5 } : { x: margin, align: 0 },
    lines: wide
      ? [
          { y: margin + hudHeight * 0.34, width: centredWidth },
          { y: margin + hudHeight * 0.8, width: centredWidth },
        ]
      : [
          { y: buttonY, width: hudInner.width - buttonsWidth - spacing.buttonGap },
          { y: margin + hudHeight * 0.8, width: hudInner.width },
        ],
    button: { x: right - sizes.smallButtonWidth / 2, y: buttonY },
    sound: soundEndingAt(right - sizes.smallButtonWidth - spacing.buttonGap),
    soundAlone: soundEndingAt(right),
    logo: wide ? { x: margin, y: margin, width: logoWidth, height: hudHeight } : null,
  };

  return {
    shape,
    width,
    height: contentBottom + margin,
    gridPixels,
    labelGutter: sizes.labelGutter,
    hud,
    target,
    ocean,
    targetRoster,
    oceanRoster,
  };
}

/** The shape that lets the boards be drawn larger in a window of this size. */
export function shapeFor(windowWidth: number, windowHeight: number, tokens: LayoutTokens = sharedTokens): ScreenShape {
  const cellOnScreen = (shape: ScreenShape) => {
    const { width, height, target } = computeLayout(shape, tokens);
    return Math.min(windowWidth / width, windowHeight / height) * target.cellSize;
  };
  return cellOnScreen('wide') >= cellOnScreen('tall') ? 'wide' : 'tall';
}

export function cellTopLeft(grid: GridLayout, coord: Coord): Point {
  return { x: grid.originX + coord.col * grid.cellSize, y: grid.originY + coord.row * grid.cellSize };
}

export function cellCenter(grid: GridLayout, coord: Coord): Point {
  const { x, y } = cellTopLeft(grid, coord);
  return { x: x + grid.cellSize / 2, y: y + grid.cellSize / 2 };
}

/** Which cell a point falls in, or null if it's outside the grid. */
export function cellAt(grid: GridLayout, x: number, y: number): Coord | null {
  const col = Math.floor((x - grid.originX) / grid.cellSize);
  const row = Math.floor((y - grid.originY) / grid.cellSize);
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return null;
  return { row, col };
}

export interface PlacementLayout {
  grid: GridLayout;
  /** One row per fleet ship, top to bottom. */
  pickerRows: Rect[];
  /** Buttons, by centre and size: three small ones in a row, then Ready across the full width. */
  buttons: Record<'rotate' | 'randomize' | 'reset' | 'ready', Rect>;
}

/** Placement (SPEC §4.3): the grid with the ship list and buttons beside it (wide) or below it (tall). */
export function computePlacementLayout(
  shape: ScreenShape,
  tokens: LayoutTokens = sharedTokens,
  shipCount = 5,
): PlacementLayout {
  const base = computeLayout(shape, tokens);
  const { sizes, spacing } = tokens;
  const wide = shape === 'wide';
  const grid = wide ? base.ocean : base.target;
  const rowHeight = wide ? sizes.pickerRowHeight : sizes.pickerRowHeightTall;

  const left = wide ? grid.originX + base.gridPixels + spacing.gridGap : grid.originX;
  const right = base.hud.x + base.hud.width;
  const top = wide ? grid.originY : grid.originY + base.gridPixels + spacing.sectionGap;
  const width = right - left;

  const pickerRows = Array.from({ length: shipCount }, (_, i) => ({
    x: left,
    y: top + i * (rowHeight + sizes.pickerRowGap),
    width,
    height: rowHeight,
  }));

  const listBottom = top + shipCount * (rowHeight + sizes.pickerRowGap) - sizes.pickerRowGap;
  const smallTop = listBottom + spacing.sectionGap;
  const smallWidth = (width - spacing.buttonGap * 2) / 3;
  const smallAt = (i: number): Rect => ({
    x: left + smallWidth / 2 + i * (smallWidth + spacing.buttonGap),
    y: smallTop + sizes.mediumButtonHeight / 2,
    width: smallWidth,
    height: sizes.mediumButtonHeight,
  });
  const readyTop = smallTop + sizes.mediumButtonHeight + spacing.buttonGap;

  return {
    grid,
    pickerRows,
    buttons: {
      rotate: smallAt(0),
      randomize: smallAt(1),
      reset: smallAt(2),
      ready: { x: left + width / 2, y: readyTop + sizes.buttonHeight / 2, width, height: sizes.buttonHeight },
    },
  };
}

export interface MenuLayout {
  /** Column holding the whole menu. */
  column: Rect;
  /** Box the logo is fitted into (SPEC §8); the text fallback is centred in it too. */
  logo: Rect;
  /** Play button, by centre and size. */
  playButton: Rect;
  /** Left end of the theme heading's centre line. */
  themeLabel: Point;
  /** Theme cards, left to right. */
  themeCards: Rect[];
}

/** Main menu (SPEC §7): one column, on the left of wide screens so the art shows, centred on tall ones. */
export function computeMenuLayout(
  shape: ScreenShape,
  tokens: LayoutTokens = sharedTokens,
  themeCount = 2,
): MenuLayout {
  const base = computeLayout(shape, tokens);
  const { sizes, spacing } = tokens;
  const width = Math.min(sizes.menuColumnWidth, base.hud.width);
  const x = shape === 'wide' ? base.hud.x : (base.width - width) / 2;

  const height =
    spacing.logoHeight + spacing.margin + sizes.buttonHeight + spacing.sectionGap + spacing.themeLabelHeight + sizes.themeCardHeight;
  const y = (base.height - height) / 2;
  const playTop = y + spacing.logoHeight + spacing.margin;
  const labelTop = playTop + sizes.buttonHeight + spacing.sectionGap;
  const cardWidth = (width - spacing.buttonGap * (themeCount - 1)) / themeCount;

  return {
    column: { x, y, width, height },
    logo: { x, y, width, height: spacing.logoHeight },
    playButton: { x: x + width / 2, y: playTop + sizes.buttonHeight / 2, width, height: sizes.buttonHeight },
    themeLabel: { x, y: labelTop + spacing.themeLabelHeight * 0.42 },
    themeCards: Array.from({ length: themeCount }, (_, i) => ({
      x: x + i * (cardWidth + spacing.buttonGap),
      y: labelTop + spacing.themeLabelHeight,
      width: cardWidth,
      height: sizes.themeCardHeight,
    })),
  };
}

export interface ResultsLayout {
  panel: Rect;
  title: Point & { width: number };
  /** Centre of the "You" and opponent column headings. */
  heads: readonly [Point, Point];
  /** One row per stat: vertical centre, plus the x of each value and of the label between them. */
  rows: { y: number; left: number; centre: number; right: number }[];
  buttons: readonly [Rect, Rect];
}

/** Game over (SPEC §5.3): title, then a two-column comparison and the two buttons in one panel. */
export function computeResultsLayout(
  shape: ScreenShape,
  tokens: LayoutTokens = sharedTokens,
  statCount = 3,
): ResultsLayout {
  const base = computeLayout(shape, tokens);
  const { sizes, spacing } = tokens;
  const width = Math.min(sizes.resultsWidth, base.hud.width);
  const x = (base.width - width) / 2;
  const titleHeight = spacing.hudHeight + spacing.margin;
  const height =
    spacing.panelPadding * 2 + sizes.resultsRowHeight * (statCount + 1) + spacing.sectionGap + sizes.buttonHeight;
  const top = (base.height - titleHeight - height) / 2;
  const panel = { x, y: top + titleHeight, width, height };
  const centre = x + width / 2;
  const left = x + width * 0.2;
  const right = x + width * 0.8;
  const headY = panel.y + spacing.panelPadding + sizes.resultsRowHeight / 2;
  const buttonWidth = (width - spacing.panelPadding * 2 - spacing.buttonGap) / 2;
  const buttonY = panel.y + height - spacing.panelPadding - sizes.buttonHeight / 2;
  const buttonAt = (i: number): Rect => ({
    x: x + spacing.panelPadding + buttonWidth / 2 + i * (buttonWidth + spacing.buttonGap),
    y: buttonY,
    width: buttonWidth,
    height: sizes.buttonHeight,
  });

  return {
    panel,
    title: { x: centre, y: top + spacing.hudHeight / 2, width: base.hud.width },
    heads: [
      { x: left, y: headY },
      { x: right, y: headY },
    ],
    rows: Array.from({ length: statCount }, (_, i) => ({
      y: headY + (i + 1) * sizes.resultsRowHeight,
      left,
      centre,
      right,
    })),
    buttons: [buttonAt(0), buttonAt(1)],
  };
}

/**
 * Largest size that keeps an image's proportions and fits inside maxWidth × maxHeight.
 * Never enlarges past the image's real size, which would only blur it.
 */
export function fitWithin(
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const scale = Math.min(maxWidth / width, maxHeight / height, 1);
  return { width: width * scale, height: height * scale };
}

/**
 * Size for ship art inside its slot (length × width cells) that keeps the art's own proportions,
 * centred by the caller. Unlike `fitWithin` it may enlarge, since art is drawn at 64 px per cell and
 * shown at the board's cell size. Long thin art is limited by the slot's length, wide art by its
 * thickness (SPEC §8). With `fillLength` the art always spans the slot length and may be thicker than the slot.
 */
export function fitShipArt(
  artWidth: number,
  artHeight: number,
  slotLength: number,
  slotThickness: number,
  fit: ShipArtFit = 'contain',
): { width: number; height: number } {
  const lengthScale = slotLength / artWidth;
  const scale = fit === 'fillLength' ? lengthScale : Math.min(lengthScale, slotThickness / artHeight);
  return { width: artWidth * scale, height: artHeight * scale };
}
