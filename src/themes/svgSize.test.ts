import { describe, expect, it } from 'vitest';
import { THEMES } from './activeTheme';
import { themeAssets } from './assets';

// SVGs are loaded as plain images, so each must declare its pixel size (see public/themes/README.md).
const svgSources = import.meta.glob('/public/themes/**/*.svg', { query: '?raw', import: 'default', eager: true });

describe('SVG art declares its size', () => {
  const assets = Object.values(THEMES).flatMap((theme) => themeAssets(theme, 64)).filter((a) => a.path.endsWith('.svg'));

  it.each(assets.map((a) => [a.path, a.width, a.height] as const))('%s is %i×%i', (path, width, height) => {
    const source = svgSources[`/public/${path}`];
    expect(typeof source).toBe('string');
    const tag = String(source).match(/<svg[^>]*>/)?.[0] ?? '';
    expect(tag).toContain(`width="${width}"`);
    expect(tag).toContain(`height="${height}"`);
  });
});
