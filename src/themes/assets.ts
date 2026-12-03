import { FLEET } from '../game/fleet';
import type { ShipName } from '../schemas/ship';
import type { ThemeId } from '../schemas/theme';
import type { UiArtSlot, VisualTheme } from './types';

/** Art shared by every theme, in public/brand/ (see its README.md). */
export const BRAND_ASSETS = [{ key: 'brand:logo', path: 'brand/logo.png' }] as const;
export const LOGO_KEY = BRAND_ASSETS[0].key;

/** Page background behind the whole game window (SPEC §8); set with CSS, not loaded by Phaser. */
export const BACKGROUND_PATH = 'brand/background.jpg';

/** Classic's UI font (Teko, SIL Open Font License; licence text in public/fonts/OFL.txt). */
export const UI_FONT = { family: 'Teko', path: 'fonts/Teko.ttf', weights: '300 700' } as const;

export function uiArtKey(themeId: ThemeId, slot: UiArtSlot): string {
  return `${themeId}:ui:${slot}`;
}

/** UI art a theme has supplied; slots without a path aren't loaded and keep the drawn look. */
export function themeUiArt(theme: VisualTheme): { key: string; path: string }[] {
  return Object.entries(theme.assets.ui ?? {}).flatMap(([slot, path]) =>
    path ? [{ key: uiArtKey(theme.id, slot as UiArtSlot), path }] : [],
  );
}

export type AssetKind = 'ship' | 'shipSunk' | 'water' | 'pegHit' | 'pegMiss';

/** Texture key for one theme's sprite, e.g. "classic:ship:Carrier", "classic:shipSunk:Carrier" or "pirate:water". */
export function assetKey(themeId: ThemeId, kind: AssetKind, ship?: ShipName): string {
  return kind === 'ship' || kind === 'shipSunk' ? `${themeId}:${kind}:${ship ?? ''}` : `${themeId}:${kind}`;
}

export interface AssetToLoad {
  key: string;
  path: string;
  /** Expected source size in px (documented in the art brief; SVGs declare it via width/height). */
  width: number;
  height: number;
}

/**
 * Everything a theme needs loaded. Ship art is drawn bow-right at 64 px per cell of length; its
 * height follows the art (the game keeps its proportions). Sunk art is included when the theme has it.
 */
export function themeAssets(theme: VisualTheme, cellPx: number): AssetToLoad[] {
  const ships = FLEET.map(({ name, length, width }) => ({
    key: assetKey(theme.id, 'ship', name),
    path: theme.assets.ships[name],
    width: length * cellPx,
    height: width * cellPx,
  }));
  const sunkShips = FLEET.flatMap(({ name, length, width }) => {
    const path = theme.assets.shipsSunk?.[name];
    return path
      ? [{ key: assetKey(theme.id, 'shipSunk', name), path, width: length * cellPx, height: width * cellPx }]
      : [];
  });
  const tiles = (['water', 'pegHit', 'pegMiss'] as const).map((kind) => ({
    key: assetKey(theme.id, kind),
    path: theme.assets[kind],
    width: cellPx,
    height: cellPx,
  }));
  return [...ships, ...sunkShips, ...tiles];
}
