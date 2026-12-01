// Shared layout tokens: sizes, spacing and timings are the same in every theme so layout stays fixed.
// Colours, fonts, copy and art live in src/themes/ (SPEC §8).

export const tokens = {
  sizes: {
    cellSize: 32,
    gridLineWidth: 1,
    pegRadius: 8,
    labelGutter: 24,
    buttonWidth: 240,
    buttonHeight: 56,
    shipInset: 4,
    smallButtonWidth: 152,
    smallButtonHeight: 44,
    pickerRowHeight: 34,
    pickerRowInset: 2,
    pickerSquareSize: 12,
    pickerSquareGap: 3,
    pickerPadding: 12,
    previewAlpha: 0.6,
    /** Opacity of the theme-coloured panel behind the game, over the page background image. */
    panelAlpha: 0.65,
    placedAlpha: 0.4,
    /** Source art is drawn at this many px per cell (see public/themes/README.md). */
    artCellPx: 64,
    pickerShipHeight: 18,
    loadingBarWidth: 240,
    loadingBarHeight: 8,
    rivetRadius: 2.5,
    bevel: 4,
    frameWidth: 3,
    glowWidth: 4,
    discRadius: 46,
    dividerWidth: 1,
    /** Opacity of the framed panel's fill. */
    frameAlpha: 0.82,
    tinyButtonWidth: 104,
    tinyButtonHeight: 24,
    revealedAlpha: 0.55,
    overlayAlpha: 0.75,
    dialogWidth: 352,
    /** Inner padding of the confirm dialog's frame. */
    dialogPadding: 18,
    dialogHeight: 168,
  },
  spacing: {
    margin: 24,
    gridGap: 32,
    statusHeight: 64,
    statusLineHeight: 26,
    buttonGap: 16,
    titleGap: 48,
    sectionTitleHeight: 28,
    sectionGap: 24,
    /** Inner padding of the framed menu panel. */
    panelPadding: 26,
    /** Gap between the logo and the menu panel. */
    logoPanelGap: 8,
    /** Gap between the two theme discs. */
    discGap: 44,
    /** Height reserved for the menu title: the logo image, or the text title as a fallback. */
    titleAreaHeight: 200,
    /** Side margin for the logo; smaller than `margin` so the logo can use nearly the full width. */
    logoMargin: 12,
    previewGap: 8,
  },
  timings: {
    aiDelayMs: 600,
    gameOverDelayMs: 1200,
    surrenderRevealMs: 2000,
  },
} as const;
