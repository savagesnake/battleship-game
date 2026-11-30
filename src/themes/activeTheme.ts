import type { ThemeId } from '../schemas/theme';
import { classicTheme } from './classic';
import { pirateTheme } from './pirate';
import type { VisualTheme } from './types';

export const THEMES: Readonly<Record<ThemeId, VisualTheme>> = {
  classic: classicTheme,
  pirate: pirateTheme,
};

// View-layer state only: src/game/ never reads this. Not saved between visits (SPEC §12).
let current: VisualTheme = classicTheme;

export function activeTheme(): VisualTheme {
  return current;
}

export function setActiveTheme(id: ThemeId): void {
  current = THEMES[id];
}
