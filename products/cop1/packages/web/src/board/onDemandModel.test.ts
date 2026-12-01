/**
 * Les gardes et la fusion de ce que le serveur local relaie à la demande (fiches 20261129134050107 et
 * 20261129134050138).
 */
import { describe, expect, it } from 'vitest';
import { avecCorps, corpsAChercher, isFicheCorps, isProfilObjet, isRegleObjet } from './onDemandModel.js';
import type { FicheDetail } from './types.js';

const liste: FicheDetail = { id: '1', title: 'T', prio: 'P2', status: 'done', ver: '', enclair: '', ctx: '', crit: [], verif: '' };
const corps = { file: 'features/done/1.md', enClair: 'E', contexte: 'C', criteres: [{ texte: 'a', coche: true }], commentVerifier: 'V' };

describe('gardes', () => {
  it('une règle a un texte, un profil trois listes, un corps de fiche tous ses champs', () => {
    expect(isRegleObjet({ texte: '' })).toBe(true);
    expect([null, {}, { texte: 3 }, []].some(isRegleObjet)).toBe(false);
    expect(isProfilObjet({ bundles: [], agents: ['a'], skills: [] })).toBe(true);
    expect([{ bundles: [], agents: [] }, { bundles: 'x', agents: [], skills: [] }, { bundles: [1], agents: [], skills: [] }].some(isProfilObjet)).toBe(false);
    expect(isFicheCorps(corps)).toBe(true);
    expect([{ ...corps, file: 1 }, { ...corps, criteres: [{ texte: 'a' }] }, { ...corps, criteres: 'x' }, null].some(isFicheCorps)).toBe(false);
  });
});

describe('corpsAChercher', () => {
  it('seule une fiche livrée sans corps dans la liste se demande', () => {
    expect(corpsAChercher(liste)).toBe(true);
    expect(corpsAChercher({ ...liste, enclair: 'E' })).toBe(false);
    expect(corpsAChercher({ ...liste, crit: ['a'] })).toBe(false);
    for (const status of ['idea', 'ready', 'wip', 'parked'] as const) expect(corpsAChercher({ ...liste, status })).toBe(false);
  });
});

describe('avecCorps', () => {
  it('complète la fiche de la liste du corps publié, sans toucher à son en-tête', () => {
    expect(avecCorps({ ...liste, pr: '#7' }, corps)).toEqual({
      ...liste,
      pr: '#7',
      enclair: 'E',
      ctx: 'C',
      crit: ['a'],
      cochees: [true],
      verif: 'V',
      file: 'features/done/1.md',
    });
  });

  it('garde le fichier de la liste quand la méthode n’en donne pas', () => {
    expect(avecCorps({ ...liste, file: 'x.md' }, { ...corps, file: '' }).file).toBe('x.md');
  });
});

describe('la revue adverse relayée avec le corps (fiche 20261114131615719)', () => {
  const revue = { verdict: 'GO', verdictSource: 'verdict', status: 'approved', date: '2026-11-29', relecteur: 'ezk-reviewer', fichier: 'features/reviews/1/REVIEW.md' } as const;

  it('une revue mal formée n’abat pas le corps : la garde le garde, la revue est écartée seule', () => {
    const sans = { ...revue, verdictSource: undefined };
    const mauvaises = [sans, { ...revue, verdictSource: 'devine' }, { ...revue, verdict: 'up' }, { ...revue, fichier: '' }, 'features/reviews/1/REVIEW.md'];
    for (const mal of mauvaises) {
      expect(isFicheCorps({ ...corps, revue: mal })).toBe(true);
      const fiche = avecCorps(liste, { ...corps, revue: mal });
      expect(fiche.enclair).toBe('E');
      expect(fiche.crit).toEqual(['a']);
      expect(fiche).not.toHaveProperty('revue');
    }
  });

  it('une revue valide est gardée, avec ou sans verdict', () => {
    expect(avecCorps(liste, { ...corps, revue }).revue).toEqual(revue);
    const attente = { verdict: null, verdictSource: null, status: 'ready-for-review', date: null, relecteur: null, fichier: 'f.md' };
    expect(avecCorps(liste, { ...corps, revue: attente }).revue).toEqual(attente);
  });

  it('la fiche reçoit la revue du corps, et reste sans revue quand la méthode n’en publie pas', () => {
    expect(avecCorps(liste, corps)).not.toHaveProperty('revue');
  });
});
