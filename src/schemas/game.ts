import { z } from 'zod';
import { CoordSchema } from './coord';
import { FleetSchema } from './fleet';
import { GameModeSchema } from './gameMode';
import { ShotSchema } from './shot';

/** In vs Computer the human is player1 and the computer is player2. */
export const PlayerIdSchema = z.enum(['player1', 'player2']);
export type PlayerId = z.infer<typeof PlayerIdSchema>;

/** One player's private state (SPEC §9.1): their fleet and only their own shots. */
export const PlayerStateSchema = z.object({
  fleet: FleetSchema,
  shots: z.array(ShotSchema),
});
export type PlayerState = z.infer<typeof PlayerStateSchema>;

export const GameStateSchema = z.object({
  mode: GameModeSchema,
  players: z.object({ player1: PlayerStateSchema, player2: PlayerStateSchema }),
  turn: PlayerIdSchema,
  winner: PlayerIdSchema.nullable(),
});
export type GameState = z.infer<typeof GameStateSchema>;

/** A move, as it would travel over the network in online play (SPEC §9.1). */
export const FireActionSchema = z.object({
  type: z.literal('fire'),
  player: PlayerIdSchema,
  coord: CoordSchema,
});
export type FireAction = z.infer<typeof FireActionSchema>;

export const ActionSchema = z.discriminatedUnion('type', [FireActionSchema]);
export type Action = z.infer<typeof ActionSchema>;
