import { describe, expect, it } from 'vitest';
import {
  svCmp,
  fmtDuree,
  fmtTokens,
  svKey,
} from './helpers.js';

describe('svKey / svCmp', () => {
  it('lit major.minor.patch', () => {
    expect(svKey('v0.11.0')).toEqual([0, 11, 0]);
    expect(svKey('1.8')).toEqual([1, 8, 0]);
  });

  it('ordonne numériquement, pas lexicalement (v0.8 < v0.11)', () => {
    expect(svCmp('v0.8.0', 'v0.11.0')).toBeLessThan(0);
    expect(svCmp('v0.11.0', 'v0.8.0')).toBeGreaterThan(0);
  });

  it('range une version non numérique en queue', () => {
    expect(svCmp('v1.0.0', 'à cadrer')).toBeLessThan(0);
  });
});

describe('formats', () => {
  it('durée et jetons', () => {
    expect(fmtDuree(2_878_825)).toBe('48 min');
    expect(fmtDuree(5_400_000)).toBe('1 h 30');
    expect(fmtDuree(null)).toBe('non mesurée');
    expect(fmtTokens(28_240_940)).toBe('28,2 M');
    expect(fmtTokens(12_400)).toBe('12 k');
    expect(fmtTokens(null)).toBe('non mesurés');
  });
});
