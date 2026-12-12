/**
 * Le verdict d'une promesse (fiche 20261212140709207, ADR-091) : le départ, les deux horloges, la
 * fenêtre qui se ferme à la (n+1)-ième clôture, et les six verdicts dans leur ordre.
 *
 * Les dates se construisent en heure LOCALE, comme le mesureur : les tests tiennent sous tout fuseau.
 */
import { describe, expect, it } from 'vitest';
import { type Fenetre, type Mesure, jourLocal, sondeGit } from '../mesure.js';
import type { Promesse } from '../promesse.js';
import { type ContexteVerdict, type EntreeVerdict, type EtatLivraison, evaluerPromesse } from '../verdict.js';

const t = (mois: number, jour: number, h = 12, mi = 0, s = 0): Date => new Date(2026, mois - 1, jour, h, mi, s);

interface Reglages {
  maintenant?: Date;
  clotures?: Date[];
  livraisons?: Record<string, EtatLivraison>;
  mesure?: Mesure | ((fenetre: Fenetre) => Mesure);
}

/** Un contexte dont on lit les appels à la sonde. */
function contexte(r: Reglages = {}): ContexteVerdict & { appels: Array<{ metrique: string; fenetre: Fenetre }> } {
  const appels: Array<{ metrique: string; fenetre: Fenetre }> = [];
  return {
    appels,
    maintenant: r.maintenant ?? t(12, 12),
    clotures: r.clotures ?? [],
    livraison: (id) => r.livraisons?.[id] ?? { etat: 'inconnue' },
    mesurer: (metrique, fenetre) => {
      appels.push({ metrique, fenetre });
      const m = r.mesure ?? { valeur: 0, preuves: [] };
      return typeof m === 'function' ? m(fenetre) : m;
    },
  };
}

const promesse = (surcharge: Partial<Promesse> = {}): Promesse => ({
  metrique: 'formatage-json-compte-rendu',
  seuil: { max: 0 },
  fenetre: { n: 5, horloge: 'jours' },
  depart: 'decision',
  juge: 'sonde',
  ...surcharge,
});

const entree = (p: Partial<Promesse> = {}, surcharge: Partial<EntreeVerdict> = {}): EntreeVerdict => ({
  status: '✅',
  date: '2026-12-09',
  promesse: promesse(p),
  ...surcharge,
});

describe('le départ', () => {
  it('une décision commence le lendemain à 0 h, heure locale : pas avant', () => {
    const veille = evaluerPromesse(entree(), contexte({ maintenant: t(12, 9, 23, 59, 59) }));
    expect(veille).toMatchObject({ verdict: 'pas-commencee', depart_date: '2026-12-10', ecoule: null, valeur: null });
    const pile = evaluerPromesse(entree(), contexte({ maintenant: t(12, 10, 0, 0, 0) }));
    expect(pile.verdict).toBe('en-cours');
    expect(pile.ecoule).toBe(0);
  });

  it('une action en attente (⏳) n’a pas commencé, et n’a pas de départ', () => {
    const ctx = contexte();
    const e = evaluerPromesse(entree({}, { status: '⏳', date: undefined }), ctx);
    expect(e).toMatchObject({ verdict: 'pas-commencee', depart_date: null, ecoule: null });
    expect(ctx.appels).toEqual([]);
  });

  it('une livraison attendue n’a pas commencé, sans mesurer', () => {
    const ctx = contexte({ livraisons: { F1: { etat: 'attendue' } } });
    const e = evaluerPromesse(entree({ depart: { livraison: 'F1' } }), ctx);
    expect(e).toMatchObject({ verdict: 'pas-commencee', depart_date: null });
    expect(ctx.appels).toEqual([]);
  });

  it('une fiche livrée donne le départ : l’instant du commit, jour local', () => {
    const ctx = contexte({ maintenant: t(12, 12), livraisons: { F1: { etat: 'livree', instant: t(12, 11, 9, 30) } } });
    const e = evaluerPromesse(entree({ depart: { livraison: 'F1' } }), ctx);
    expect(e).toMatchObject({ verdict: 'en-cours', depart_date: '2026-12-11', ecoule: 1 });
  });

  it('une action en attente dont la fiche est livrée n’a pas commencé, mais son départ se voit', () => {
    const ctx = contexte({ livraisons: { F1: { etat: 'livree', instant: t(12, 11) } } });
    const e = evaluerPromesse(entree({ depart: { livraison: 'F1' } }, { status: '⏳', date: undefined }), ctx);
    expect(e).toMatchObject({ verdict: 'pas-commencee', depart_date: '2026-12-11' });
  });

  it.each([
    ['inconnue', /inconnue/],
    ['remplacee', /remplacée sans livraison/],
    ['sans-date', /date de livraison/],
  ] as const)('une fiche de départ « %s » : sans donnée, avant tout, la promesse ne commencera jamais', (etat, raison) => {
    const ctx = contexte({ livraisons: { F1: { etat } } });
    const e = evaluerPromesse(entree({ depart: { livraison: 'F1' } }), ctx);
    expect(e.verdict).toBe('sans-donnee');
    expect(e.sans_donnee).toMatch(raison);
    expect(e.sans_donnee).toContain('F1');
    expect(e.valeur).toBeNull();
    expect(ctx.appels).toEqual([]);
  });
});

describe('l’horloge « jours »', () => {
  it('la fenêtre s’ouvre au départ, avance au jour, et se ferme n jours après', () => {
    const e = (j: number) => evaluerPromesse(entree(), contexte({ maintenant: t(12, j) }));
    expect(e(10).ecoule).toBe(0);
    expect(e(12).ecoule).toBe(2);
    expect(e(14)).toMatchObject({ ecoule: 4, verdict: 'en-cours' });
    expect(e(15)).toMatchObject({ ecoule: 5, verdict: 'tenue' });
    expect(e(20)).toMatchObject({ ecoule: 5, verdict: 'tenue' });
  });

  it('la sonde compte du départ à aujourd’hui tant que la fenêtre court, puis du départ à sa fermeture', () => {
    const ouverte = contexte({ maintenant: t(12, 12) });
    evaluerPromesse(entree(), ouverte);
    expect(ouverte.appels).toEqual([
      { metrique: 'formatage-json-compte-rendu', fenetre: { depuis: '2026-12-10', jusqu_a: '2026-12-12', de: t(12, 10, 0) } },
    ]);
    const close = contexte({ maintenant: t(12, 20) });
    evaluerPromesse(entree(), close);
    expect(close.appels[0]?.fenetre).toEqual({ depuis: '2026-12-10', jusqu_a: '2026-12-14', de: t(12, 10, 0), avant: t(12, 15, 0) });
  });
});

describe('l’horloge « clotures »', () => {
  const sur = (n: number) => ({ fenetre: { n, horloge: 'clotures' as const } });
  // Le départ vaut le 10 décembre à 0 h ; deux clôtures avant lui ne comptent pas.
  const avant = [t(12, 8), t(12, 9, 23)];

  it('compte les clôtures qui suivent le départ, et s’arrête à n', () => {
    const apres = (k: number) => Array.from({ length: k }, (_, i) => t(12, 10 + i, 18));
    const e = (k: number) => evaluerPromesse(entree(sur(2)), contexte({ maintenant: t(12, 30), clotures: [...avant, ...apres(k)] }));
    expect(e(0).ecoule).toBe(0);
    expect(e(1).ecoule).toBe(1);
    expect(e(2).ecoule).toBe(2);
    expect(e(3).ecoule).toBe(2);
  });

  it('la fenêtre reste ouverte entre la n-ième et la (n+1)-ième clôture : le symptôme de la dernière se voit juste après', () => {
    const ctx = contexte({ maintenant: t(12, 30), clotures: [...avant, t(12, 10, 18), t(12, 11, 18)] });
    expect(evaluerPromesse(entree(sur(2)), ctx)).toMatchObject({ ecoule: 2, verdict: 'en-cours' });
  });

  it('la fenêtre se ferme à la (n+1)-ième clôture, qui borne la sonde', () => {
    const ctx = contexte({ maintenant: t(12, 30), clotures: [...avant, t(12, 10, 18), t(12, 11, 18), t(12, 13, 9)] });
    const e = evaluerPromesse(entree(sur(2)), ctx);
    expect(e).toMatchObject({ ecoule: 2, verdict: 'tenue' });
    expect(ctx.appels[0]?.fenetre).toEqual({ depuis: '2026-12-10', jusqu_a: '2026-12-13', de: t(12, 10, 0), avant: t(12, 13, 9) });
  });

  it('ouverte, la sonde compte jusqu’à aujourd’hui', () => {
    const ctx = contexte({ maintenant: t(12, 12), clotures: [t(12, 10, 18)] });
    evaluerPromesse(entree(sur(2)), ctx);
    expect(ctx.appels[0]?.fenetre).toEqual({ depuis: '2026-12-10', jusqu_a: '2026-12-12', de: t(12, 10, 0) });
  });

  it('une clôture avant le départ de livraison ne compte pas', () => {
    const ctx = contexte({
      maintenant: t(12, 12),
      clotures: [t(12, 10, 8), t(12, 11, 20)],
      livraisons: { F1: { etat: 'livree', instant: t(12, 11, 10) } },
    });
    expect(evaluerPromesse(entree({ ...sur(5), depart: { livraison: 'F1' } }), ctx).ecoule).toBe(1);
  });
});

describe('les six verdicts', () => {
  const ouverte = (mesure: Reglages['mesure'], p: Partial<Promesse> = {}) =>
    evaluerPromesse(entree(p), contexte({ maintenant: t(12, 12), mesure }));
  const close = (mesure: Reglages['mesure'], p: Partial<Promesse> = {}) =>
    evaluerPromesse(entree(p), contexte({ maintenant: t(12, 20), mesure }));

  it('seuil max : « ratée » tombe dès que la valeur le dépasse, avant la fin de la fenêtre', () => {
    const e = ouverte({ valeur: 1, preuves: ['abc'] });
    expect(e).toMatchObject({ verdict: 'ratee', valeur: 1, preuves: ['abc'], sans_donnee: null });
  });

  it('seuil max : « en cours » tant que la fenêtre court et que le seuil tient', () => {
    expect(ouverte({ valeur: 0, preuves: [] })).toMatchObject({ verdict: 'en-cours', valeur: 0 });
    expect(ouverte({ valeur: 2, preuves: ['a', 'b'] }, { seuil: { max: 2 } }).verdict).toBe('en-cours');
  });

  it('« tenue » ne tombe qu’à la fermeture de la fenêtre', () => {
    expect(close({ valeur: 0, preuves: [] })).toMatchObject({ verdict: 'tenue', valeur: 0 });
    expect(ouverte({ valeur: 0, preuves: [] }).verdict).not.toBe('tenue');
  });

  it('« ratée » tombe aussi à la fermeture quand le seuil max est dépassé', () => {
    expect(close({ valeur: 3, preuves: ['a'] }).verdict).toBe('ratee');
  });

  it('seuil min : en cours tant que la fenêtre court, même sous le seuil ; ratée à la fermeture seulement', () => {
    const min = { seuil: { min: 2 } };
    expect(ouverte({ valeur: 0, preuves: [] }, min).verdict).toBe('en-cours');
    expect(close({ valeur: 1, preuves: ['a'] }, min).verdict).toBe('ratee');
    expect(close({ valeur: 2, preuves: ['a', 'b'] }, min).verdict).toBe('tenue');
  });

  it('« sans donnée » remplace tout zéro quand la sonde n’a pas pu lire sa source', () => {
    for (const e of [ouverte({ sans_donnee: 'pas un dépôt git' }), close({ sans_donnee: 'pas un dépôt git' })]) {
      expect(e).toMatchObject({ verdict: 'sans-donnee', valeur: null, preuves: [], sans_donnee: 'pas un dépôt git' });
    }
  });

  it('juge agent ou po : en cours tant que la fenêtre court, à juger quand elle est close', () => {
    for (const juge of ['agent', 'po'] as const) {
      const p = { juge, metrique: undefined, seuil: undefined, raison_juge: 'seul un humain le voit' };
      expect(ouverte({ valeur: 0, preuves: [] }, p)).toMatchObject({ verdict: 'en-cours', valeur: null });
      expect(close({ valeur: 0, preuves: [] }, p)).toMatchObject({ verdict: 'a-juger', valeur: null });
    }
  });

  it('juge po avec une métrique : la valeur s’affiche pour information et ne décide pas', () => {
    const p = { juge: 'po' as const, raison_juge: 'à lire' };
    expect(close({ valeur: 4, preuves: ['a'] }, p)).toMatchObject({ verdict: 'a-juger', valeur: 4, preuves: ['a'] });
    expect(ouverte({ valeur: 4, preuves: ['a'] }, p).verdict).toBe('en-cours');
  });

  it('juge po avec une métrique sans source : à juger quand même, la raison est dite', () => {
    const p = { juge: 'po' as const, raison_juge: 'à lire' };
    expect(close({ sans_donnee: 'git introuvable' }, p)).toMatchObject({ verdict: 'a-juger', valeur: null, sans_donnee: 'git introuvable' });
  });

  it('l’ordre : pas commencée passe avant tout, et la sonde n’est pas lue', () => {
    const ctx = contexte({ maintenant: t(12, 9), mesure: { sans_donnee: 'jamais lu' } });
    expect(evaluerPromesse(entree(), ctx).verdict).toBe('pas-commencee');
    expect(ctx.appels).toEqual([]);
  });

  it('l’ordre : « ratée » passe avant « tenue » quand la fenêtre est close', () => {
    expect(close({ valeur: 1, preuves: ['a'] }).verdict).toBe('ratee');
  });
});

/** Les bornes sont des INSTANTS : la vraie sonde git compte des commits datés à l'heure près. */
describe('les bornes de la fenêtre sont à l’instant près', () => {
  const commit = (sha: string, d: Date) => ({ sha, jour: jourLocal(d), instant: d.toISOString(), sujet: 'style: format', chemins: [] as string[] });
  const surCommits = (...commits: ReturnType<typeof commit>[]) => ({
    mesurer: (_: string, fenetre: Fenetre): Mesure => sondeGit.mesurer({ commits }, { sujet: '^style' }, fenetre),
  });
  const avecCommits = (r: Reglages, ...commits: ReturnType<typeof commit>[]): ContexteVerdict =>
    ({ ...contexte(r), ...surCommits(...commits) });

  it('un symptôme le jour de la livraison, avant elle, ne compte pas', () => {
    const ctx = avecCommits(
      { maintenant: t(12, 14, 16), livraisons: { F1: { etat: 'livree', instant: t(12, 14, 15) } } },
      commit('formatage', t(12, 14, 10)),
    );
    const e = evaluerPromesse(entree({ depart: { livraison: 'F1' } }), ctx);
    expect(e).toMatchObject({ verdict: 'en-cours', valeur: 0, preuves: [] });
  });

  it('un symptôme le jour de la livraison, après elle, compte', () => {
    const ctx = avecCommits(
      { maintenant: t(12, 14, 16), livraisons: { F1: { etat: 'livree', instant: t(12, 14, 15) } } },
      commit('apres', t(12, 14, 15, 30)),
    );
    expect(evaluerPromesse(entree({ depart: { livraison: 'F1' } }), ctx)).toMatchObject({ verdict: 'ratee', preuves: ['apres'] });
  });

  it('fenêtre en clôtures : un symptôme après c(n+1), le même jour, ne compte pas', () => {
    const ctx = avecCommits(
      { maintenant: t(12, 30), clotures: [t(12, 10, 18), t(12, 11, 18), t(12, 13, 9)] },
      commit('dedans', t(12, 13, 8)),
      commit('apres-fermeture', t(12, 13, 12)),
    );
    const e = evaluerPromesse(entree({ fenetre: { n: 2, horloge: 'clotures' }, seuil: { max: 5 } }), ctx);
    expect(e).toMatchObject({ verdict: 'tenue', valeur: 1, preuves: ['dedans'] });
  });

  it('fenêtre en jours : un symptôme à départ + n jours exactement ne compte pas', () => {
    const ctx = avecCommits(
      { maintenant: t(12, 20) },
      commit('dernier-instant', new Date(2026, 11, 14, 23, 59, 59)),
      commit('pile', t(12, 15, 0, 0, 0)),
    );
    const e = evaluerPromesse(entree({ seuil: { max: 5 } }), ctx);
    expect(e).toMatchObject({ verdict: 'tenue', valeur: 1, preuves: ['dernier-instant'] });
  });

  it('une décision commence le lendemain à 0 h : un symptôme du jour de la décision ne compte pas', () => {
    const ctx = avecCommits({ maintenant: t(12, 12) }, commit('jour-de-decision', t(12, 9, 23, 59, 59)));
    expect(evaluerPromesse(entree(), ctx)).toMatchObject({ verdict: 'en-cours', valeur: 0 });
  });
});
