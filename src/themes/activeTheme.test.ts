import { afterEach, describe, expect, it } from 'vitest';
import { activeTheme, setActiveTheme, THEMES } from './activeTheme';

afterEach(() => setActiveTheme('classic'));

describe('activeTheme', () => {
  it('starts on Classic', () => {
    expect(activeTheme().id).toBe('classic');
  });

  it('switches to the chosen theme and back', () => {
    setActiveTheme('pirate');
    expect(activeTheme()).toBe(THEMES.pirate);
    setActiveTheme('classic');
    expect(activeTheme()).toBe(THEMES.classic);
  });

  it('registers every theme under its own id', () => {
    for (const [id, theme] of Object.entries(THEMES)) expect(theme.id).toBe(id);
  });
});
