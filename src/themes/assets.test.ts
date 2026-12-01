import { describe, expect, it } from 'vitest';
import { THEMES } from './activeTheme';
import { assetKey, BACKGROUND_PATH, BRAND_ASSETS, themeAssets } from './assets';

describe('assetKey', () => {
  it('builds per-theme texture keys', () => {
    expect(assetKey('classic', 'ship', 'Carrier')).toBe('classic:ship:Carrier');
    expect(assetKey('classic', 'water')).toBe('classic:water');
  });
});

describe('themeAssets', () => {
  it('lists 5 ships and 3 tiles with source sizes from the cell size', () => {
    const list = themeAssets(THEMES.classic, 64);
    expect(list).toHaveLength(8);
    expect(list.find((a) => a.key === 'classic:ship:Carrier')).toMatchObject({ width: 320, height: 64 });
    expect(list.find((a) => a.key === 'classic:ship:Destroyer')).toMatchObject({ width: 128, height: 64 });
    expect(list.find((a) => a.key === 'classic:water')).toMatchObject({ width: 64, height: 64 });
  });

  it('has unique keys across all themes', () => {
    const keys = Object.values(THEMES).flatMap((theme) => themeAssets(theme, 64).map((a) => a.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});

// Vite lists the art under public/themes and public/brand at test time (keys like "/public/themes/classic/water.svg").
const artOnDisk = new Set(Object.keys(import.meta.glob('/public/{themes,brand}/**/*.{svg,png,jpg,webp}')));

describe('art files', () => {
  // Missing art would silently fall back to drawn shapes in the game; fail loudly here instead.
  it.each(Object.values(THEMES).flatMap((theme) => themeAssets(theme, 64).map((a) => [theme.id, a.path])))(
    '%s: public/%s exists',
    (_theme, path) => {
      expect(artOnDisk.has(`/public/${path}`)).toBe(true);
    },
  );
});

describe('brand art', () => {
  const brandPaths: string[] = [...BRAND_ASSETS.map((a) => a.path), BACKGROUND_PATH];

  it.each(brandPaths)('public/%s exists', (path) => {
    expect(artOnDisk.has(`/public/${path}`)).toBe(true);
  });
});
