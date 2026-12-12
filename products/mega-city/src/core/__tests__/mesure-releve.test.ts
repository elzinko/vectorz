/**
 * Le relevé du mesureur (fiche 20261212140709207) : toutes les promesses et leurs verdicts, les
 * métriques en place, les mesures à outiller et les captures illisibles ; un verdict tombé se reporte.
 */
import { describe, expect, it } from 'vitest';
import type { Fenetre, Mesure } from '../mesure.js';
import { MESURE_SHOW_SCHEMA_VERSION, ReleveSchema } from '../mesure-contract.js';
import { type EntreeReleve, construireReleve, releveVide } from '../mesure-releve.js';
import type { RetroAction, RetroCapture } from '../retro-capture.js';
import type { ContexteVerdict } from '../verdict.js';

const t = (mois: number, jour: number, h = 12, mi = 0, s = 0): Date => new Date(2026, mois - 1, jour, h, mi, s);

const action = (surcharge: Partial<RetroAction> = {}): RetroAction => ({
  proposition: 'Une proposition',
  kind: 'feature',
  by: [],
  status: '✅',
  decision: 'Retenue',
  date: '2026-12-09',
  mesure: '',
  ...surcharge,
});

const PROMESSE = {
  metrique: 'formatage-json-compte-rendu',
  seuil: { max: 0 },
  fenetre: { n: 5, horloge: 'jours' as const },
  depart: 'decision' as const,
  juge: 'sonde' as const,
};

const capture = (actions: RetroAction[], file = 'docs/captures/2026-12-09-retro-x.md'): RetroCapture => ({
  file,
  date: '2026-12-09',
  theme: 'x',
  scope: 'x',
  participants: [],
  sprints: [],
  relectures: [],
  actions,
});

const CATALOGUE = [
  { id: 'formatage-json-compte-rendu', en_clair: 'Les reformatages de JSON.', sonde: 'git', fichier: 'products/mega-city/metrics/formatage-json-compte-rendu.yml' },
  { id: 'revue-dans-mauvais-dossier', en_clair: 'Les revues mal rangées.', sonde: 'fichiers', fichier: 'products/mega-city/metrics/revue-dans-mauvais-dossier.yml' },
];

function entree(surcharge: Partial<EntreeReleve> & { mesure?: Mesure | ((m: string, f: Fenetre) => Mesure) } = {}): EntreeReleve {
  const { mesure, ...reste } = surcharge;
  const ctx: Omit<ContexteVerdict, 'maintenant'> = {
    clotures: [],
    livraison: () => ({ etat: 'inconnue' }),
    mesurer: (metrique, fenetre) => (typeof mesure === 'function' ? mesure(metrique, fenetre) : (mesure ?? { valeur: 0, preuves: [] })),
  };
  return { maintenant: t(12, 12, 15, 4, 5), contexte: 'manuel', captures: [], illisibles: [], catalogue: CATALOGUE, ctx, precedent: null, ...reste };
}

describe('construireReleve', () => {
  it('date le relevé à l’heure locale, avec son contexte, et suit le schéma', () => {
    const r = construireReleve(entree());
    expect(r.schema_version).toBe(MESURE_SHOW_SCHEMA_VERSION);
    expect(r.releve?.contexte).toBe('manuel');
    expect(r.releve?.date).toMatch(/^2026-12-12T15:04:05[+-]\d{2}:\d{2}$/);
    expect(ReleveSchema.safeParse(r).success).toBe(true);
  });

  it('une promesse porte son id (capture#rang), ses champs et son verdict', () => {
    const c = capture([action({ proposition: 'ignorée' }), action({ mesure: 'Sur 5 jours, 0 lint rouge.', promesse: PROMESSE })]);
    const r = construireReleve(entree({ captures: [c], maintenant: t(12, 12) }));
    expect(r.promesses).toHaveLength(1);
    expect(r.promesses[0]).toEqual({
      id: 'docs/captures/2026-12-09-retro-x.md#2',
      capture: 'docs/captures/2026-12-09-retro-x.md',
      rang: 2,
      proposition: 'Une proposition',
      mesure: 'Sur 5 jours, 0 lint rouge.',
      metrique: 'formatage-json-compte-rendu',
      seuil: { max: 0 },
      fenetre: { n: 5, horloge: 'jours', ecoule: 2 },
      depart: 'decision',
      depart_date: '2026-12-10',
      juge: 'sonde',
      raison_juge: null,
      verdict: 'en-cours',
      valeur: 0,
      preuves: [],
      sans_donnee: null,
      tombe_le: null,
    });
  });

  it('une action écartée (❌) n’est ni une promesse ni une mesure à outiller', () => {
    const c = capture([
      action({ status: '❌', mesure: 'Une mesure écartée.', promesse: PROMESSE }),
      action({ status: '❌', mesure: 'Une autre.' }),
    ]);
    const r = construireReleve(entree({ captures: [c] }));
    expect(r.promesses).toEqual([]);
    expect(r.a_outiller).toEqual([]);
  });

  it('une mesure sans promesse est « à outiller » ; sans phrase de mesure, rien', () => {
    const c = capture([
      action({ proposition: 'A', mesure: 'Sur 5 runs, 0 fois.' }),
      action({ proposition: 'B', status: '⏳', date: undefined, mesure: 'Une autre phrase.' }),
      action({ proposition: 'C', mesure: '' }),
    ]);
    const r = construireReleve(entree({ captures: [c] }));
    expect(r.a_outiller).toEqual([
      { id: 'docs/captures/2026-12-09-retro-x.md#1', capture: 'docs/captures/2026-12-09-retro-x.md', rang: 1, proposition: 'A', mesure: 'Sur 5 runs, 0 fois.' },
      { id: 'docs/captures/2026-12-09-retro-x.md#2', capture: 'docs/captures/2026-12-09-retro-x.md', rang: 2, proposition: 'B', mesure: 'Une autre phrase.' },
    ]);
  });

  it('les captures illisibles sont listées : leurs promesses ne disparaissent pas en silence', () => {
    const r = construireReleve(entree({ illisibles: ['docs/captures/2026-11-01-retro-cassee.md'] }));
    expect(r.captures_illisibles).toEqual([{ capture: 'docs/captures/2026-11-01-retro-cassee.md', raison: expect.any(String) }]);
  });

  it('chaque métrique du catalogue est publiée, avec les promesses qui s’y appuient et ce qu’elle a vu', () => {
    const c = capture([action({ mesure: 'm', promesse: PROMESSE })]);
    const appels: Array<[string, Fenetre]> = [];
    const r = construireReleve(
      entree({
        captures: [c],
        mesure: (m, f) => {
          appels.push([m, f]);
          return m === 'revue-dans-mauvais-dossier' ? { sans_donnee: 'pas un dépôt git' } : { valeur: 2, preuves: ['a', 'b'] };
        },
      }),
    );
    expect(r.metriques).toEqual([
      {
        id: 'formatage-json-compte-rendu',
        en_clair: 'Les reformatages de JSON.',
        sonde: 'git',
        couche: 'methode',
        fichier: 'products/mega-city/metrics/formatage-json-compte-rendu.yml',
        promesses: ['docs/captures/2026-12-09-retro-x.md#1'],
        fenetre: { depuis: null, jusqu_a: '2026-12-12' },
        valeur: 2,
        preuves: ['a', 'b'],
        sans_donnee: null,
      },
      {
        id: 'revue-dans-mauvais-dossier',
        en_clair: 'Les revues mal rangées.',
        sonde: 'fichiers',
        couche: 'methode',
        fichier: 'products/mega-city/metrics/revue-dans-mauvais-dossier.yml',
        promesses: [],
        fenetre: { depuis: null, jusqu_a: '2026-12-12' },
        valeur: null,
        preuves: [],
        sans_donnee: 'pas un dépôt git',
      },
    ]);
  });

  it('la fenêtre d’une métrique part du relevé précédent', () => {
    const precedent = { ...releveVide(), releve: { date: '2026-12-10T08:00:00+01:00', contexte: 'cloture' } };
    const r = construireReleve(entree({ precedent }));
    expect(r.metriques[0]?.fenetre).toEqual({ depuis: '2026-12-10', jusqu_a: '2026-12-12' });
  });

  it('la sonde compte depuis l’instant du relevé précédent, exclu : deux relevés le même jour ne comptent pas deux fois le même commit', () => {
    const precedent = { ...releveVide(), releve: { date: '2026-12-12T09:00:00+00:00', contexte: 'cloture' } };
    const vues: Fenetre[] = [];
    construireReleve(entree({ precedent, mesure: (_, f) => (vues.push(f), { valeur: 0, preuves: [] }) }));
    expect(vues[0]?.de?.getTime()).toBe(new Date('2026-12-12T09:00:00+00:00').getTime() + 1);
  });

  it('une promesse dont la métrique manque au catalogue est « sans donnée », jamais un zéro', () => {
    const c = capture([action({ mesure: 'm', promesse: { ...PROMESSE, metrique: 'inconnue' } })]);
    const r = construireReleve(entree({ captures: [c], mesure: { sans_donnee: 'métrique inconnue' } }));
    expect(r.promesses[0]).toMatchObject({ verdict: 'sans-donnee', valeur: null, sans_donnee: 'métrique inconnue' });
  });
});

describe('un verdict tombé ne bouge plus', () => {
  const c = capture([action({ mesure: 'm', promesse: PROMESSE })]);
  const first = construireReleve(entree({ captures: [c], maintenant: t(12, 12), mesure: { valeur: 1, preuves: ['abc'] } }));

  it('« ratée » tombe, avec son jour ; le relevé d’après la reporte tel quel, même si le symptôme a disparu', () => {
    expect(first.promesses[0]).toMatchObject({ verdict: 'ratee', valeur: 1, preuves: ['abc'], tombe_le: '2026-12-12' });
    const suivant = construireReleve(entree({ captures: [c], maintenant: t(12, 14), precedent: first, mesure: { valeur: 0, preuves: [] } }));
    expect(suivant.promesses[0]).toEqual(first.promesses[0]);
  });

  it('« tenue » est reportée de même, source disparue comprise', () => {
    const tenue = construireReleve(entree({ captures: [c], maintenant: t(12, 20), mesure: { valeur: 0, preuves: [] } }));
    expect(tenue.promesses[0]).toMatchObject({ verdict: 'tenue', tombe_le: '2026-12-20' });
    const suivant = construireReleve(entree({ captures: [c], maintenant: t(12, 25), precedent: tenue, mesure: { sans_donnee: 'git introuvable' } }));
    expect(suivant.promesses[0]).toEqual(tenue.promesses[0]);
  });

  it('« à juger » se reporte aussi, avec son jour', () => {
    const po = capture([action({ mesure: 'm', promesse: { ...PROMESSE, juge: 'po', raison_juge: 'à lire' } })]);
    const jug = construireReleve(entree({ captures: [po], maintenant: t(12, 20) }));
    expect(jug.promesses[0]).toMatchObject({ verdict: 'a-juger', tombe_le: '2026-12-20' });
    const suivant = construireReleve(entree({ captures: [po], maintenant: t(12, 22), precedent: jug }));
    expect(suivant.promesses[0]?.tombe_le).toBe('2026-12-20');
  });

  it('« en cours » et « sans donnée » ne se reportent pas : ils se recalculent', () => {
    const enCours = construireReleve(entree({ captures: [c], maintenant: t(12, 12) }));
    expect(enCours.promesses[0]).toMatchObject({ verdict: 'en-cours', tombe_le: null });
    const suivant = construireReleve(entree({ captures: [c], maintenant: t(12, 13), precedent: enCours, mesure: { valeur: 3, preuves: ['x'] } }));
    expect(suivant.promesses[0]?.verdict).toBe('ratee');
  });

  it('une promesse changée dans la capture se recalcule : le report ne vaut plus', () => {
    const modifiee = capture([action({ mesure: 'm', promesse: { ...PROMESSE, seuil: { max: 5 } } })]);
    const suivant = construireReleve(entree({ captures: [modifiee], maintenant: t(12, 14), precedent: first, mesure: { valeur: 1, preuves: ['abc'] } }));
    expect(suivant.promesses[0]).toMatchObject({ verdict: 'en-cours', seuil: { max: 5 }, tombe_le: null });
  });

  it('une proposition ou une mesure réécrite défait aussi le report', () => {
    const reecrite = capture([action({ proposition: 'Autre', mesure: 'm', promesse: PROMESSE })]);
    const suivant = construireReleve(entree({ captures: [reecrite], maintenant: t(12, 14), precedent: first, mesure: { valeur: 0, preuves: [] } }));
    expect(suivant.promesses[0]?.verdict).toBe('en-cours');
  });
});

describe('releveVide', () => {
  it('rend releve: null et des listes vides, conformes au schéma', () => {
    const v = releveVide();
    expect(v).toEqual({ schema_version: MESURE_SHOW_SCHEMA_VERSION, releve: null, promesses: [], metriques: [], a_outiller: [], captures_illisibles: [] });
    expect(ReleveSchema.safeParse(v).success).toBe(true);
  });
});
