import type { GameState, PlayerId } from '../schemas/game';
import type { Shot } from '../schemas/shot';

export interface PlayerStats {
  shots: number;
  hits: number;
  /** hits / shots, 0 when no shots were taken. */
  accuracy: number;
}

export function statsForShots(shots: readonly Shot[]): PlayerStats {
  const hits = shots.filter((shot) => shot.result === 'hit').length;
  return { shots: shots.length, hits, accuracy: shots.length === 0 ? 0 : hits / shots.length };
}

/** Game-over stats (SPEC §5.3), echoing the original prototype's accuracy rating. */
export function statsFor(state: GameState, player: PlayerId): PlayerStats {
  return statsForShots(state.players[player].shots);
}

export function formatAccuracy(accuracy: number): string {
  return `${Math.round(accuracy * 100)}%`;
}
