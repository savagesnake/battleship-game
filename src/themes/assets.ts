import { FLEET } from '../game/fleet';
import type { ShipName } from '../schemas/ship';
import type { ThemeId } from '../schemas/theme';
import type { VisualTheme } from './types';

/** Art shared by every theme, in public/brand/ (see its README.md). */
export const BRAND_ASSETS = [{ key: 'brand:logo', path: 'brand/logo.png' }] as const;
export const LOGO_KEY = BRAND_ASSETS[0].key;

/** Page background behind the whole game window (SPEC §8); set with CSS, not loaded by Phaser. */
export const BACKGROUND_PATH = 'brand/background.jpg';

export type AssetKind = 'ship' | 'water' | 'pegHit' | 'pegMiss';

/** Texture key for one theme's sprite, e.g. "classic:ship:Carrier" or "pirate:water". */
export function assetKey(themeId: ThemeId, kind: AssetKind, ship?: ShipName): string {
  return kind === 'ship' ? `${themeId}:ship:${ship ?? ''}` : `${themeId}:${kind}`;
}

export interface AssetToLoad {
  key: string;
  path: string;
  /** Expected source size in px (documented in the art brief; SVGs declare it via width/height). */
  width: number;
  height: number;
}

/** Everything a theme needs loaded. Ships are `length` cells wide and one cell tall. */
export function themeAssets(theme: VisualTheme, cellPx: number): AssetToLoad[] {
  const ships = FLEET.map(({ name, length }) => ({
    key: assetKey(theme.id, 'ship', name),
    path: theme.assets.ships[name],
    width: length * cellPx,
    height: cellPx,
  }));
  const tiles = (['water', 'pegHit', 'pegMiss'] as const).map((kind) => ({
    key: assetKey(theme.id, kind),
    path: theme.assets[kind],
    width: cellPx,
    height: cellPx,
  }));
  return [...ships, ...tiles];
}
