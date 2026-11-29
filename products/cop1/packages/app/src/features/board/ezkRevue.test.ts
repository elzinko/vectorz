/**
 * La revue adverse publiée par la méthode (fiche 20261114131615719) : lue sans rien deviner.
 */
import { describe, expect, it } from 'vitest';
import { readRevue } from './ezkRevue.js';

describe('readRevue', () => {
  it('lit un verdict GO ou NO-GO avec son relecteur, sa date et son fichier', () => {
    const revue = { verdict: 'NO-GO', status: 'changes-requested', date: '2026-11-20', relecteur: 'ezk-reviewer', fichier: 'features/reviews/1/REVIEW.md' };
    expect(readRevue(revue)).toEqual(revue);
    expect(readRevue({ ...revue, verdict: 'GO' })?.verdict).toBe('GO');
  });

  it('un pack sans verdict garde son statut : verdict nul, jamais un GO déduit', () => {
    expect(readRevue({ verdict: null, status: 'approved', date: null, relecteur: null, fichier: 'f.md' })).toEqual({
      verdict: null,
      status: 'approved',
      date: null,
      relecteur: null,
      fichier: 'f.md',
    });
  });

  it('un verdict qui n’est ni GO ni NO-GO (le pouce du PO, un texte libre) devient nul', () => {
    expect(readRevue({ verdict: 'up', status: null, fichier: 'f.md' })?.verdict).toBeNull();
    expect(readRevue({ verdict: 'go', fichier: 'f.md' })?.verdict).toBeNull();
  });

  it.each([undefined, null, 42, 'features/reviews/x/REVIEW.md', [], {}, { fichier: '' }, { fichier: 3 }])(
    'rien de publié ou mal formé (%j) : pas de revue',
    (value) => {
      expect(readRevue(value)).toBeUndefined();
    },
  );
});
