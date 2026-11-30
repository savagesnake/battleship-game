import type { GameMode } from '../schemas/gameMode';

export interface GameModeOption {
  readonly mode: GameMode;
  readonly available: boolean;
}

/** Menu order (labels come from the theme). Online vs Player is planned after v1 (SPEC §2); flip `available` when it ships. */
export const GAME_MODES: readonly GameModeOption[] = [
  { mode: 'vsComputer', available: true },
  { mode: 'vsPlayer', available: false },
];

export function isModeAvailable(mode: GameMode): boolean {
  return GAME_MODES.some((option) => option.mode === mode && option.available);
}
