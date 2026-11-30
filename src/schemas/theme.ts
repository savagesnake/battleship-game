import { z } from 'zod';

/** Selectable visual themes (SPEC §8.1). */
export const ThemeIdSchema = z.enum(['classic']);
export type ThemeId = z.infer<typeof ThemeIdSchema>;
