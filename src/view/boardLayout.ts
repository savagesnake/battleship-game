import { BOARD_SIZE } from '../game/constants';
import type { Coord } from '../schemas/coord';
import { tokens as sharedTokens } from '../theme';
import type { ShipArtFit } from '../themes/types';

/** The subset of shared tokens layout depends on, so tests can try other sizes. */
export interface LayoutTokens {
  sizes: {
    cellSize: number;
    labelGutter: number;
    pickerRowHeight: number;
    smallButtonWidth: number;
    smallButtonHeight: number;
    buttonHeight: number;
    buttonWidth: number;
    discRadius: number;
    pickerShipHeight: number;
    tinyButtonWidth: number;
    tinyButtonHeight: number;
  };
  spacing: {
    margin: number;
    gridGap: number;
    sectionTitleHeight: number;
    statusHeight: number;
    statusLineHeight: number;
    sectionGap: number;
    buttonGap: number;
    titleGap: number;
    titleAreaHeight: number;
    logoMargin: number;
    panelPadding: number;
    logoPanelGap: number;
    discGap: number;
    previewGap: number;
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
  /**
   * Centre of the small button right-aligned on the top grid's title line: Surrender in Battle (SPEC §5.4),
   * Main menu in Placement (SPEC §4.3).
   */
  titleButton: { x: number; y: number };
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
    titleButton: {
      x: originX + gridPixels - tokens.sizes.tinyButtonWidth / 2,
      y: target.titleY + sectionTitleHeight / 2,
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
  /** Main menu button on the title line (same spot as Surrender in Battle). */
  titleButton: Point;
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
    titleButton: base.titleButton,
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

export interface MenuLayout {
  /** Centre of the title area. */
  title: Point;
  /** Box the logo is fitted into (SPEC §8); the text fallback is centred in it too. */
  titleArea: { width: number; height: number };
  /** Framed panel holding everything below the logo. */
  panel: Rect;
  /** Centres of the game-mode buttons, top to bottom. */
  modeButtons: Point[];
  /** Mode buttons fill the panel's inner width. */
  modeButtonWidth: number;
  /** Centre of the divider between the modes and the theme section. */
  divider: Point & { width: number };
  /** Centre of the "Theme selection" heading. */
  themeLabel: Point;
  /** Centres of the round theme discs, left to right. */
  themeDiscs: Point[];
  /** Centres of the theme names under each disc. */
  themeDiscLabels: Point[];
}

/**
 * Main menu (SPEC §7, §8): the logo, then a framed panel with the game-mode buttons, a divider,
 * the "Theme selection" heading and one round disc per theme with its name underneath.
 */
export function computeMenuLayout(tokens: LayoutTokens = sharedTokens, modeCount = 2, themeCount = 2): MenuLayout {
  const base = computeLayout(tokens);
  const { buttonHeight, buttonWidth, discRadius } = tokens.sizes;
  const { titleAreaHeight, buttonGap, sectionGap, statusLineHeight, previewGap, logoMargin, panelPadding, logoPanelGap, discGap } =
    tokens.spacing;
  const centre = base.width / 2;

  const modesHeight = modeCount * buttonHeight + (modeCount - 1) * buttonGap;
  const themeSectionHeight = statusLineHeight + previewGap + discRadius * 2 + previewGap + statusLineHeight;
  const panelHeight = panelPadding + modesHeight + sectionGap + themeSectionHeight + panelPadding;
  // As wide as the logo area, like the design; the mode buttons fill its inner width.
  const panelWidth = Math.max(base.width - logoMargin * 2, buttonWidth + panelPadding * 2);
  const modeButtonWidth = panelWidth - panelPadding * 2;
  const blockHeight = titleAreaHeight + logoPanelGap + panelHeight;
  const top = (base.height - blockHeight) / 2;

  const panelTop = top + titleAreaHeight + logoPanelGap;
  const modesTop = panelTop + panelPadding;
  const dividerY = modesTop + modesHeight + sectionGap / 2;
  const themeTop = modesTop + modesHeight + sectionGap;
  const discY = themeTop + statusLineHeight + previewGap + discRadius;
  const discLabelY = discY + discRadius + previewGap + statusLineHeight / 2;
  const discSpan = discRadius * 2 + discGap;
  const discX = (i: number) => centre - ((themeCount - 1) * discSpan) / 2 + i * discSpan;

  return {
    title: { x: centre, y: top + titleAreaHeight / 2 },
    titleArea: { width: base.width - logoMargin * 2, height: titleAreaHeight },
    panel: { x: centre - panelWidth / 2, y: panelTop, width: panelWidth, height: panelHeight },
    modeButtons: Array.from({ length: modeCount }, (_, i) => ({
      x: centre,
      y: modesTop + buttonHeight / 2 + i * (buttonHeight + buttonGap),
    })),
    modeButtonWidth,
    divider: { x: centre, y: dividerY, width: modeButtonWidth },
    themeLabel: { x: centre, y: themeTop + statusLineHeight / 2 },
    themeDiscs: Array.from({ length: themeCount }, (_, i) => ({ x: discX(i), y: discY })),
    themeDiscLabels: Array.from({ length: themeCount }, (_, i) => ({ x: discX(i), y: discLabelY })),
  };
}

export const menuLayout = computeMenuLayout();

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
