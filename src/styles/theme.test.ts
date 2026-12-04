import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('dark theme', () => {
  it('declares a dark color scheme and a dark canvas', () => {
    const css = readFileSync('src/styles/tokens.css', 'utf8');
    expect(css).toContain('color-scheme: dark');
    expect(css).toMatch(/--canvas: #09090b;/);
  });
});
