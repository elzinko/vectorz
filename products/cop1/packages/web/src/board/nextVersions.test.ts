/**
 * Les trois suites possibles d'une version (fiche 20261128094701684) : mineure, correctif, majeure.
 */
import { describe, expect, it } from 'vitest';
import { nextVersions } from './nextVersions.js';

describe('nextVersions', () => {
  it('propose la mineure, le correctif puis la majeure, la mineure en premier', () => {
    expect(nextVersions('v0.23.0')).toEqual([
      { kind: 'mineure', number: 'v0.24.0' },
      { kind: 'correctif', number: 'v0.23.1' },
      { kind: 'majeure', number: 'v1.0.0' },
    ]);
  });

  it('remet à zéro ce qui suit le chiffre qui monte', () => {
    expect(nextVersions('v1.4.7')?.map((n) => n.number)).toEqual(['v1.5.0', 'v1.4.8', 'v2.0.0']);
  });

  it('sans étiquette, ou avec une étiquette qui n’est pas un numéro vX.Y.Z : rien à calculer', () => {
    expect(nextVersions(null)).toBeNull();
    expect(nextVersions('banc-vierge')).toBeNull();
    expect(nextVersions('v0.23')).toBeNull();
    expect(nextVersions('v0.23.0-rc1')).toBeNull();
  });
});
