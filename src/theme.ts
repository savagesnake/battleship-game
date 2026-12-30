// Shared layout tokens: sizes, spacing and timings are the same in every theme so layout stays fixed.
// Colours, fonts, copy and art live in src/themes/ (SPEC §8).

export const tokens = {
  sizes: {
    /** Cell size on wide screens (boards side by side) and tall ones (boards stacked). */
    cellSize: 40,
    cellSizeTall: 32,
    pegRadius: 8,
    labelGutter: 26,
    shipInset: 3,
    /** Source art is drawn at this many px per cell (see public/themes/README.md). */
    artCellPx: 64,

    buttonHeight: 64,
    mediumButtonHeight: 48,
    smallButtonHeight: 36,
    smallButtonWidth: 128,
    soundButtonWidth: 40,
    /** Dropdown under the sound button. */
    soundMenuWidth: 250,
    soundMenuRowHeight: 48,
    switchWidth: 44,
    switchHeight: 24,

    pickerRowHeight: 78,
    pickerRowHeightTall: 52,
    pickerRowGap: 8,
    pickerPadding: 18,
    pipSize: 8,

    themeCardHeight: 116,
    menuColumnWidth: 460,
    rosterHeight: 52,
    rosterHeightTall: 28,

    dialogWidth: 440,
    dialogHeight: 214,
    resultsWidth: 640,
    resultsRowHeight: 58,
    bannerHeight: 76,

    loadingBarWidth: 280,
    loadingBarHeight: 4,

    /** Highest device-pixel ratio we render at: beyond this the extra pixels aren't visible. */
    maxPixelRatio: 2,
  },
  alphas: {
    previewAlpha: 0.32,
    ghostAlpha: 0.8,
    panelAlpha: 0.72,
    overlayAlpha: 0.72,
    revealedAlpha: 0.55,
    placedAlpha: 0.45,
    gridLineAlpha: 0.22,
    /** Shade over the board that isn't in play. */
    idleBoardAlpha: 0.34,
  },
  spacing: {
    margin: 32,
    marginTall: 20,
    /** Between the two boards. */
    gridGap: 56,
    gridGapTall: 16,
    hudHeight: 72,
    hudHeightTall: 64,
    sectionTitleHeight: 34,
    sectionGap: 16,
    buttonGap: 12,
    logoHeight: 250,
    themeLabelHeight: 40,
    panelPadding: 28,
    soundMenuPadding: 8,
  },
  depths: {
    scrim: -10,
    board: 0,
    ships: 10,
    pegs: 20,
    smoke: 30,
    shade: 40,
    reticle: 50,
    hud: 60,
    effects: 100,
    banner: 200,
    dialog: 1000,
  },
  timings: {
    aiDelayMs: 600,
    shellFlightMs: 420,
    /** How long the player sees a shot against them land before they can fire again. */
    impactPauseMs: 260,
    gameOverDelayMs: 2200,
    surrenderRevealMs: 2400,
    sinkStepMs: 90,
    bannerHoldMs: 1000,
    hoverMs: 120,
    fadeMs: 220,
    enterMs: 420,
    staggerMs: 60,
    countUpMs: 900,
  },
  motion: {
    /** Camera shake strength, as a fraction of the screen. */
    hitShake: 0.0035,
    sunkShake: 0.008,
    /** How far the page background shifts with the pointer, in CSS px. */
    parallaxPx: 14,
  },
  audio: {
    /** Loudness of each sound against the others, 0 to 1; the same in every theme (SPEC §8.3). */
    volumes: {
      gun: 0.8,
      enemyGun: 0.5,
      whistle: 0.16,
      splash: 0.6,
      explosion: 0.8,
      sink: 0.7,
      place: 0.35,
      rotate: 0.2,
      invalid: 0.3,
      click: 0.25,
      win: 0.2,
      lose: 0.2,
    },
    /** Music sits under all of the above. The song is mastered loud, so this is low. */
    music: {
      volume: 0.09,
      fadeInMs: 2000,
      /** Fade when the player turns the music off or on. */
      toggleMs: 300,
      /** Quieter spell that lets the win or lose tune through. */
      dip: { volume: 0.02, fadeMs: 300, holdMs: 3200, returnMs: 1500 },
    },
  },
} as const;
