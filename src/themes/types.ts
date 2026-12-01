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
  buttonFill: number;
  buttonFillHover: number;
  buttonFillDisabled: number;
  buttonText: string;
  buttonTextDisabled: string;
  badge: string;
  label: string;
  sectionTitle: string;
  pickerSelected: number;
  pickerAvailable: number;
  pickerPlaced: number;
  pickerText: string;
  pickerTextPlaced: string;
  hint: string;
  hintError: string;
  /** Confirm dialog panel. */
  panel: number;
}

export interface ThemeFonts {
  family: string;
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
  water: string;
  pegHit: string;
  pegMiss: string;
}

export interface VisualTheme {
  id: ThemeId;
  label: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  text: ThemeText;
  assets: ThemeAssets;
}
