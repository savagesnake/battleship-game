import { describe, expect, it } from 'vitest';
import { THEMES } from './activeTheme';
import { assetKey, BRAND_ASSETS, themeAssets, themeUiArt, UI_FONT, uiArtKey } from './assets';

describe('assetKey', () => {
  it('builds per-theme texture keys', () => {
    expect(assetKey('classic', 'ship', 'Carrier')).toBe('classic:ship:Carrier');
    expect(assetKey('classic', 'water')).toBe('classic:water');
    expect(assetKey('classic', 'shipSunk', 'Carrier')).toBe('classic:shipSunk:Carrier');
  });
});

describe('themeAssets', () => {
  it('lists Classic\'s 5 ships, 5 sunk ships and 3 tiles', () => {
    const list = themeAssets(THEMES.classic, 64);
    expect(list).toHaveLength(13);
    expect(list.filter((a) => a.key.startsWith('classic:shipSunk:'))).toHaveLength(5);
  });

  it('lists Pirate\'s 5 ships, 5 sunk ships and 3 tiles', () => {
    const list = themeAssets(THEMES.pirate, 64);
    expect(list).toHaveLength(13);
    expect(list.filter((a) => a.key.startsWith('pirate:shipSunk:'))).toHaveLength(5);
  });

  it('lists no sunk art for a theme without it (ships are tinted instead)', () => {
    const { shipsSunk: _omitted, ...assets } = THEMES.pirate.assets;
    const list = themeAssets({ ...THEMES.pirate, assets }, 64);
    expect(list).toHaveLength(8);
    expect(list.some((a) => a.key.includes(':shipSunk:'))).toBe(false);
  });

  it('documents the source size from the cell size', () => {
    const list = themeAssets(THEMES.classic, 64);
    expect(list.find((a) => a.key === 'classic:ship:Carrier')).toMatchObject({ width: 320, height: 128 });
    expect(list.find((a) => a.key === 'classic:ship:Destroyer')).toMatchObject({ width: 128, height: 64 });
    expect(list.find((a) => a.key === 'classic:water')).toMatchObject({ width: 64, height: 64 });
  });

  it('has unique keys across all themes', () => {
    const keys = Object.values(THEMES).flatMap((theme) => themeAssets(theme, 64).map((a) => a.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});

// Vite lists the art under public/themes and public/brand at test time (keys like "/public/themes/classic/water.svg").
const artOnDisk = new Set(Object.keys(import.meta.glob('/public/{themes,brand,fonts}/**/*.{svg,png,jpg,webp,ttf}')));

describe('art files', () => {
  // Missing art would silently fall back to drawn shapes in the game; fail loudly here instead.
  it.each(Object.values(THEMES).flatMap((theme) => themeAssets(theme, 64).map((a) => [theme.id, a.path])))(
    '%s: public/%s exists',
    (_theme, path) => {
      expect(artOnDisk.has(`/public/${path}`)).toBe(true);
    },
  );
});

describe('page backgrounds', () => {
  it.each(Object.values(THEMES).map((theme) => [theme.id, theme.assets.background]))('%s: public/%s exists', (_theme, path) => {
    expect(artOnDisk.has(`/public/${path}`)).toBe(true);
  });

  it('gives each theme its own image', () => {
    const paths = Object.values(THEMES).map((theme) => theme.assets.background);
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe('brand art', () => {
  const brandPaths: string[] = [...BRAND_ASSETS.map((a) => a.path), UI_FONT.path];

  it.each(brandPaths)('public/%s exists', (path) => {
    expect(artOnDisk.has(`/public/${path}`)).toBe(true);
  });
});

describe('UI art slots', () => {
  it('builds per-theme keys', () => {
    expect(uiArtKey('pirate', 'plate')).toBe('pirate:ui:plate');
  });

  it('lists only the slots a theme has filled in', () => {
    const theme = { ...THEMES.classic, assets: { ...THEMES.classic.assets, ui: { plate: 'themes/classic/ui/plate.png' } } };
    expect(themeUiArt(theme)).toEqual([{ key: 'classic:ui:plate', path: 'themes/classic/ui/plate.png' }]);
    expect(themeUiArt({ ...THEMES.classic, assets: { ...THEMES.classic.assets, ui: {} } })).toEqual([]);
  });

  it.each(Object.values(THEMES).flatMap((theme) => themeUiArt(theme).map((a) => [theme.id, a.path])))(
    '%s: public/%s exists',
    (_theme, path) => {
      expect(artOnDisk.has(`/public/${path}`)).toBe(true);
    },
  );
});
