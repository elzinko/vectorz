/**
 * La revue adverse publiée par la méthode (fiche 20261114131615719) : lue sans rien deviner.
 */
import { describe, expect, it } from 'vitest';
import { readRevue } from './ezkRevue.js';

describe('readRevue', () => {
  it('lit un verdict GO ou NO-GO avec son relecteur, sa date et son fichier', () => {
    const revue = {
      verdict: 'NO-GO',
      verdictSource: 'verdict',
      status: 'changes-requested',
      date: '2026-11-20',
      relecteur: 'ezk-reviewer',
      fichier: 'features/reviews/1/REVIEW.md',
    };
    expect(readRevue(revue)).toEqual(revue);
    expect(readRevue({ ...revue, verdict: 'GO' })?.verdict).toBe('GO');
  });

  it('un verdict déduit du statut par la méthode garde sa provenance, sans relecteur ni date', () => {
    const deduite = {
      verdict: 'GO',
      verdictSource: 'status',
      status: 'approved',
      date: null,
      relecteur: null,
      fichier: 'f.md',
    };
    expect(readRevue(deduite)).toEqual(deduite);
  });

  it('un pack en attente de revue : verdict et provenance nuls ; une provenance sans verdict ou inconnue est ignorée', () => {
    expect(
      readRevue({
        verdict: null,
        verdictSource: 'status',
        status: 'ready-for-review',
        date: null,
        relecteur: null,
        fichier: 'f.md',
      }),
    ).toEqual({
      verdict: null,
      verdictSource: null,
      status: 'ready-for-review',
      date: null,
      relecteur: null,
      fichier: 'f.md',
    });
  });

  it('un verdict qui n’est ni GO ni NO-GO (le pouce du PO, un texte libre) devient nul', () => {
    expect(readRevue({ verdict: 'up', status: null, fichier: 'f.md' })?.verdict).toBeNull();
    expect(readRevue({ verdict: 'go', fichier: 'f.md' })?.verdict).toBeNull();
    expect(
      readRevue({ verdict: 'GO', verdictSource: 'devine', fichier: 'f.md' })?.verdictSource,
    ).toBeNull();
  });

  it.each([
    undefined,
    null,
    42,
    'features/reviews/x/REVIEW.md',
    [],
    {},
    { fichier: '' },
    { fichier: 3 },
  ])('rien de publié ou mal formé (%j) : pas de revue', (value) => {
    expect(readRevue(value)).toBeUndefined();
  });
});
