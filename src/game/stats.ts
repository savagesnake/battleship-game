import type { GameState, PlayerId } from '../schemas/game';

export interface PlayerStats {
  shots: number;
  hits: number;
  /** hits / shots, 0 when no shots were taken. */
  accuracy: number;
}

/** Game-over stats (SPEC §5.3), echoing the original prototype's accuracy rating. */
export function statsFor(state: GameState, player: PlayerId): PlayerStats {
  const { shots } = state.players[player];
  const hits = shots.filter((shot) => shot.result === 'hit').length;
  return { shots: shots.length, hits, accuracy: shots.length === 0 ? 0 : hits / shots.length };
}

export function formatAccuracy(accuracy: number): string {
  return `${Math.round(accuracy * 100)}%`;
}

export function formatStats(label: string, stats: PlayerStats): string {
  return `${label} — shots: ${stats.shots} · hits: ${stats.hits} · accuracy: ${formatAccuracy(stats.accuracy)}`;
}
