import { describe, expect, it } from 'vitest';
import { INFOGRAPHIC_THEMES, themeColor, themeHighlight, toneFill } from '../constants/infographic.constants';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

describe('infographic themes', () => {
  it.each(Object.entries(INFOGRAPHIC_THEMES))('%s keeps its texts readable', (_, theme) => {
    for (const { badge, strong, label } of Object.values(theme.tints)) {
      if (strong) expect(contrast(strong, '#ffffff'), `${label} fuerte`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(badge, theme.badgeInk), label).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(theme.plainPill.fill, theme.plainPill.ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.vars['--ig-card'], theme.vars['--ig-ink'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.vars['--ig-card'], theme.vars['--ig-muted'])).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps white text readable on the vivid highlights', () => {
    const { highlights, highlightInk } = INFOGRAPHIC_THEMES.vivid;
    // Highlights mark titles: 3:1 is the minimum for large text.
    for (const color of Object.values(highlights)) expect(contrast(color!, highlightInk!), color!).toBeGreaterThanOrEqual(3);
  });

  it('applies tones only in themes that have a strong fill', () => {
    const { infographic, vivid } = INFOGRAPHIC_THEMES;
    expect(toneFill(vivid, 'green', 'strong', 'soft')).toEqual({ fill: vivid.tints.green.strong, ink: '#ffffff' });
    expect(toneFill(vivid, 'green', undefined, 'soft').fill).toBe(vivid.tints.green.area);
    expect(toneFill(infographic, 'green', 'strong', 'soft').fill).toBe(infographic.tints.green.area);
  });

  it('translates menu colors and leaves custom ones alone', () => {
    const { infographic, corporate, dark } = INFOGRAPHIC_THEMES;
    expect(themeColor(dark, '#0f172a')).toBe('#f1f5ff');
    expect(themeColor(dark, '#123456')).toBe('#123456');
    expect(themeColor(infographic, '#0f172a')).toBe('#0f172a');
    expect(themeHighlight(corporate, '#ffe15c')).toBeUndefined();
    expect(themeHighlight(infographic, '#ffe15c')).toBe('#ffe15c');
  });
});
