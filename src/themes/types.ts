import type { ThemeSounds } from '../audio/sounds';
import type { SoundKind } from '../audio/soundSettings';
import type { AnnounceText } from '../game/announce';
import type { PlacementError } from '../game/placement';
import type { ShipName } from '../schemas/ship';
import type { ThemeId } from '../schemas/theme';

/** Colours: numbers for Phaser fills, CSS strings for text. */
export interface ThemeColors {
  /** Page colour, and the shade used to dim things. */
  background: number;
  /** Flat water, used when the animated water can't run and there's no tile. */
  water: number;
  /** Animated water, from trough to crest to foam. */
  waterDeep: number;
  waterMid: number;
  waterLight: number;
  foam: number;
  gridLine: number;
  ship: number;
  shipSunk: number;
  pegHit: number;
  pegMiss: number;
  previewValid: number;
  previewInvalid: number;
  /** Panels, then the buttons and rows that sit on them, then their outlines. */
  surface: number;
  surfaceRaised: number;
  edge: number;
  /** Main action, selection and the active turn. */
  accent: number;
  accentText: string;
  /** Text on an accent-coloured button. */
  onAccent: string;
  /** Effects. */
  fireHot: number;
  fire: number;
  smoke: number;
  text: string;
  textMuted: string;
  textDisabled: string;
  textDanger: string;
  textShadow: string;
}

export interface ThemeFonts {
  family: string;
  /** CSS weight for buttons and headings (e.g. '600'). */
  strongWeight: string;
  /** Buttons and headings in capitals (Classic's stencil look). */
  uppercase: boolean;
  letterSpacing: number;
  displaySize: string;
  headlineSize: string;
  sectionTitleSize: string;
  buttonSize: string;
  smallButtonSize: string;
  bodySize: string;
  labelSize: string;
}

/** Every player-facing string, so a theme can rename ships and change the wording (SPEC §8.1). */
export interface ThemeText extends AnnounceText {
  title: string;
  /** Starts a game from the main menu. */
  play: string;
  themeLabel: string;
  placementTitle: string;
  hintDefault: string;
  hintAllPlaced: string;
  placementErrors: Readonly<Record<PlacementError, string>>;
  rotate: (arrow: string) => string;
  randomize: string;
  reset: string;
  ready: string;
  placed: string;
  targetTitle: string;
  fleetTitle: string;
  yourTurn: string;
  /** Second status line before anyone has fired. */
  openingHint: string;
  opponentAiming: string;
  youSankFleet: string;
  yourFleetSunk: string;
  /** Short pop-ups over the cell a shot lands on. */
  hitCallout: string;
  missCallout: string;
  /** Banners when a ship goes down. */
  enemyShipSunk: (ship: string) => string;
  ownShipSunk: (ship: string) => string;
  /** Running tally beside a board's title. */
  boardTally: (shots: number, hits: number) => string;
  winTitle: string;
  loseTitle: string;
  you: string;
  opponent: string;
  statLabels: Readonly<Record<'shots' | 'hits' | 'accuracy', string>>;
  playAgain: string;
  mainMenu: string;
  surrender: string;
  surrenderConfirmTitle: string;
  surrenderConfirmBody: string;
  keepFighting: string;
  confirmSurrender: string;
  surrenderedStatus: string;
  surrenderedTitle: string;
  leaveSetupTitle: string;
  leaveSetupBody: string;
  stay: string;
  leave: string;
  /** Rows of the sound menu. */
  soundLabels: Readonly<Record<SoundKind, string>>;
}

/**
 * Sprite files, relative to public/ (see public/themes/README.md for the art brief).
 * Ships are drawn horizontal with the bow pointing right; the game rotates them for vertical placement.
 */
export interface ThemeAssets {
  /** Page background behind the whole game window (SPEC §8); set with CSS, not loaded by Phaser. */
  background: string;
  ships: Readonly<Record<ShipName, string>>;
  /** Optional damaged/burning art shown when a ship is sunk; ships without it are tinted instead. */
  shipsSunk?: Partial<Record<ShipName, string>>;
  /**
   * How ship art fits its cells on the board: `contain` (default) keeps it inside the cells; `fillLength`
   * draws it the full length of the ship, so chunky hulls overhang the cells a little sideways.
   */
  shipArtFit?: ShipArtFit;
  water: string;
  pegHit: string;
  pegMiss: string;
  /**
   * Optional UI art (blank, transparent, no text), drawn as nine-slices. Each slot that's set replaces
   * the drawn version; unset slots keep the drawn look.
   */
  ui?: Partial<Record<UiArtSlot, string>>;
}

export type ShipArtFit = 'contain' | 'fillLength';

export type UiArtSlot = 'plate' | 'panel';

/** Corner treatment for panels and buttons: cut like the logo's steel plate, or rounded. */
export interface ThemeShape {
  corner: 'cut' | 'round';
  radius: number;
}

export interface VisualTheme {
  id: ThemeId;
  label: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  shape: ThemeShape;
  /** CSS filter over the theme's page background, to tint it; 'none' shows the art as supplied. */
  backdropFilter: string;
  text: ThemeText;
  sounds: ThemeSounds;
  assets: ThemeAssets;
}
