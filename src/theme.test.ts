import { describe, expect, it } from 'vitest';
import { tokens } from './theme';

describe('translucency tokens', () => {
  it.each([
    ['panelAlpha', tokens.sizes.panelAlpha],
    ['overlayAlpha', tokens.sizes.overlayAlpha],
    ['previewAlpha', tokens.sizes.previewAlpha],
    ['revealedAlpha', tokens.sizes.revealedAlpha],
  ])('%s is see-through but visible', (_name, alpha) => {
    expect(alpha).toBeGreaterThan(0);
    expect(alpha).toBeLessThan(1);
  });
});
