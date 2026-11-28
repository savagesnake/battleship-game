import { z } from 'zod';
import { PlayerIdSchema } from './game';
import { GameModeSchema } from './gameMode';

export const PlayerStatsSchema = z
  .object({
    shots: z.number().int().min(0),
    hits: z.number().int().min(0),
    accuracy: z.number().min(0).max(1),
  })
  .refine((stats) => stats.hits <= stats.shots, { message: 'hits cannot exceed shots' });

/** What Battle hands to the game-over screen (SPEC §5.3). */
export const GameOverSchema = z.object({
  mode: GameModeSchema,
  winner: PlayerIdSchema,
  stats: z.object({ player1: PlayerStatsSchema, player2: PlayerStatsSchema }),
});
export type GameOver = z.infer<typeof GameOverSchema>;
