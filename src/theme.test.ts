import { describe, expect, it } from 'vitest';
import { tokens } from './theme';

describe('translucency tokens', () => {
  it.each(Object.entries(tokens.alphas))('%s is see-through but visible', (_name, alpha) => {
    expect(alpha).toBeGreaterThan(0);
    expect(alpha).toBeLessThan(1);
  });
});
