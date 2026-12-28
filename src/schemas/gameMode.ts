import { z } from 'zod';

/** Game modes from SPEC §2; online play will add its own. Passed between scenes and later stored in game state. */
export const GameModeSchema = z.enum(['vsComputer']);

export type GameMode = z.infer<typeof GameModeSchema>;
