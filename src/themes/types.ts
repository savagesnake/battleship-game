import type { AnnounceText } from '../game/announce';
import type { PlacementError } from '../game/placement';
import type { PlayerStats } from '../game/stats';
import type { GameMode } from '../schemas/gameMode';
import type { ShipName } from '../schemas/ship';
import type { ThemeId } from '../schemas/theme';

/** Colours: numbers for Phaser fills, CSS strings for text. */
export interface ThemeColors {
  background: number;
  water: number;
  gridLine: number;
  ship: number;
  shipSunk: number;
  pegHit: number;
  pegMiss: number;
  previewValid: number;
  previewInvalid: number;
  text: string;
  textMuted: string;
  buttonText: string;
  buttonTextDisabled: string;
  label: string;
  sectionTitle: string;
  pickerText: string;
  pickerTextPlaced: string;
  hint: string;
  hintError: string;
  /** Iron (or wood) plate used for buttons and rows; highlight/shadow give the bevel. */
  plate: number;
  plateHighlight: number;
  plateShadow: number;
  rivet: number;
  /** Framed panel fill and its edge (rust on Classic, brass on Pirate). */
  frame: number;
  frameEdge: number;
  /** Selection / hover glow. */
  accent: number;
  /** Inline "(Coming soon)" tag. */
  comingSoon: string;
  textShadow: string;
}

export interface ThemeFonts {
  family: string;
  /** CSS weight for buttons and headings (e.g. '600'). */
  strongWeight: string;
  /** Buttons and headings in capitals (Classic's stencil look). */
  uppercase: boolean;
  titleSize: string;
  bodySize: string;
  labelSize: string;
  buttonSize: string;
  badgeSize: string;
  sectionTitleSize: string;
}

/** Every player-facing string, so a theme can rename ships and change the wording (SPEC §8.1). */
export interface ThemeText extends AnnounceText {
  title: string;
  modeLabels: Readonly<Record<GameMode, string>>;
  comingSoon: string;
  themeLabel: string;
  placementTitle: string;
  hintDefault: string;
  hintAllPlaced: string;
  placementErrors: Readonly<Record<PlacementError, string>>;
  rotate: (arrow: string) => string;
  randomize: string;
  reset: string;
  ready: string;
  placed: (ship: string) => string;
  targetTitle: string;
  fleetTitle: string;
  yourTurn: string;
  opponentAiming: string;
  youSankFleet: string;
  yourFleetSunk: string;
  winTitle: string;
  loseTitle: string;
  you: string;
  opponent: string;
  statsLine: (who: string, stats: PlayerStats, accuracy: string) => string;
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
}

/**
 * Sprite files, relative to public/ (see public/themes/README.md for the art brief).
 * Ships are drawn horizontal with the bow pointing right; the game rotates them for vertical placement.
 */
export interface ThemeAssets {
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
   * Optional UI art (blank, transparent, no text). Each slot that's set replaces the drawn version;
   * unset slots keep the drawn look. Plates and panels are drawn as nine-slices.
   */
  ui?: Partial<Record<UiArtSlot, string>>;
}

export type ShipArtFit = 'contain' | 'fillLength';

export type UiArtSlot = 'plate' | 'panel' | 'disc' | 'discSelected';

export interface VisualTheme {
  id: ThemeId;
  label: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  text: ThemeText;
  assets: ThemeAssets;
}
