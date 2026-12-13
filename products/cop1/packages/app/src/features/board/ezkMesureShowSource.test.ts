/**
 * La source des mesures (fiche 20261212140709423) : le JSON de `ezk mesure show --json` est vérifié champ
 * par champ, et un format inconnu est refusé net, jamais deviné. Le test traduit l'exemple que la méthode
 * range avec son contrat (`contracts/mesure-show/v1/example.json`), puis le casse un champ à la fois.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EzkMesureShowSource, translateMesures } from './ezkMesureShowSource.js';
import type { EzkRunner } from './ezkSource.js';

const EXAMPLE = readFileSync(
  fileURLToPath(
    new URL('../../../../../../mega-city/contracts/mesure-show/v1/example.json', import.meta.url),
  ),
  'utf8',
);
// biome-ignore lint/suspicious/noExplicitAny: les tests modifient librement l'exemple du contrat
const example = (): any => JSON.parse(EXAMPLE);

describe('translateMesures — l’exemple du contrat passe tel quel', () => {
  it('garde le relevé, chaque promesse, chaque métrique, la liste « à outiller » et les captures illisibles', () => {
    const json = example();
    const mesures = translateMesures(json);
    expect(mesures.releve).toEqual(json.releve);
    expect(mesures.promesses.map((p) => p.verdict)).toEqual(
      json.promesses.map((p: { verdict: string }) => p.verdict),
    );
    expect(mesures.promesses[0]).toEqual({
      id: json.promesses[0].id,
      capture: json.promesses[0].capture,
      rang: json.promesses[0].rang,
      proposition: json.promesses[0].proposition,
      mesure: json.promesses[0].mesure,
      metrique: json.promesses[0].metrique,
      seuil: json.promesses[0].seuil,
      fenetre: json.promesses[0].fenetre,
      depart: json.promesses[0].depart,
      depart_date: json.promesses[0].depart_date,
      juge: json.promesses[0].juge,
      raison_juge: json.promesses[0].raison_juge,
      verdict: json.promesses[0].verdict,
      valeur: json.promesses[0].valeur,
      sans_donnee: json.promesses[0].sans_donnee,
    });
    expect(mesures.metriques).toEqual(
      json.metriques.map((m: Record<string, unknown>) => ({
        id: m.id,
        en_clair: m.en_clair,
        sonde: m.sonde,
        couche: m.couche,
        fichier: m.fichier,
        promesses: m.promesses,
        fenetre: m.fenetre,
        valeur: m.valeur,
        sans_donnee: m.sans_donnee,
      })),
    );
    expect(mesures.a_outiller).toEqual(json.a_outiller);
    expect(mesures.captures_illisibles).toEqual(json.captures_illisibles);
  });

  it('sans relevé, la méthode publie `releve: null` et des listes vides : la traduction le garde', () => {
    const json = {
      ...example(),
      releve: null,
      promesses: [],
      metriques: [],
      a_outiller: [],
      captures_illisibles: [],
    };
    expect(translateMesures(json)).toEqual({
      releve: null,
      promesses: [],
      metriques: [],
      a_outiller: [],
      captures_illisibles: [],
    });
  });
});

describe('translateMesures — un format inconnu est refusé, jamais deviné', () => {
  it('refuse une autre version de contrat, et une version absente', () => {
    expect(() => translateMesures({ ...example(), schema_version: 2 })).toThrow(
      /schema_version 2 inconnu/,
    );
    const { schema_version: _, ...sans } = example();
    expect(() => translateMesures(sans)).toThrow(/schema_version/);
  });

  it('refuse un verdict, un juge ou une horloge que l’écran ne connaît pas', () => {
    const verdict = example();
    verdict.promesses[0].verdict = 'peut-etre';
    expect(() => translateMesures(verdict)).toThrow(/verdict peut-etre inconnu/);
    const juge = example();
    juge.promesses[0].juge = 'oracle';
    expect(() => translateMesures(juge)).toThrow(/juge oracle inconnu/);
    const horloge = example();
    horloge.promesses[0].fenetre.horloge = 'semaines';
    expect(() => translateMesures(horloge)).toThrow(/horloge semaines inconnue/);
  });

  it('refuse une couche de métrique que le contrat v1 ne connaît pas', () => {
    const couche = example();
    couche.metriques[0].couche = 'projet';
    expect(() => translateMesures(couche)).toThrow(/couche projet inconnue/);
  });

  it('refuse un champ absent ou du mauvais type, en le nommant', () => {
    const sansListe = example();
    sansListe.metriques = undefined;
    expect(() => translateMesures(sansListe)).toThrow(/metriques/);
    const valeur = example();
    valeur.metriques[0].valeur = '3';
    expect(() => translateMesures(valeur)).toThrow(/valeur/);
    const rang = example();
    rang.a_outiller[0].rang = 'un';
    expect(() => translateMesures(rang)).toThrow(/rang/);
    const depart = example();
    depart.promesses[0].depart = 'plus-tard';
    expect(() => translateMesures(depart)).toThrow(/depart/);
    const seuil = example();
    seuil.promesses[0].seuil = { egal: 1 };
    expect(() => translateMesures(seuil)).toThrow(/seuil/);
  });

  it('refuse une réponse qui n’est pas un objet', () => {
    expect(() => translateMesures([])).toThrow(/réponse mal formée/);
  });
});

describe('EzkMesureShowSource — lance la commande de la méthode, sur le projet demandé', () => {
  it('lance `ezk --root <projet> mesure show --json` et sert la traduction', async () => {
    const calls: string[][] = [];
    const runner: EzkRunner = async (args) => {
      calls.push(args);
      return EXAMPLE;
    };
    const source = new EzkMesureShowSource({ command: ['ezk'], run: runner });
    expect(source.get('/tmp/projet').state).toBe('loading');
    await new Promise((r) => setTimeout(r, 10));
    const snap = source.get('/tmp/projet');
    expect(calls).toEqual([['--root', '/tmp/projet', 'mesure', 'show', '--json']]);
    expect(snap.state).toBe('ok');
    if (snap.state === 'ok') expect(snap.mesures.promesses).toHaveLength(6);
  });

  it('une sortie d’une autre version : indisponible, avec la raison', async () => {
    const runner: EzkRunner = async () => JSON.stringify({ ...example(), schema_version: 9 });
    const source = new EzkMesureShowSource({ command: ['ezk'], run: runner });
    source.get('/tmp/projet');
    await new Promise((r) => setTimeout(r, 10));
    const snap = source.get('/tmp/projet');
    expect(snap.state).toBe('unavailable');
    if (snap.state === 'unavailable') expect(snap.reason).toMatch(/schema_version 9 inconnu/);
  });
});
