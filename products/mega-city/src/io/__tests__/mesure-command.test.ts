/**
 * `ezk mesure run` (fiche 20261212140709101) : le catalogue entier prouvé par ses cas, les codes de
 * sortie 0 / 1 / 2, la forme JSON, et le refus d'une métrique dont la sonde rate un cas.
 */
import { cpSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { prouverMetrique } from '../../core/mesure.js';
import { CATALOGUE_METHODE, chargerMetrique, idsDuCatalogue } from '../mesure-catalogue.js';
import { type MesureRun, runMesure } from '../mesure-command.js';
import type { Lecture } from '../mesure-git.js';

const dossiers: string[] = [];
afterAll(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});

/** Une copie du catalogue de la méthode, à abîmer sans toucher l'original. */
function copieDuCatalogue(): string {
  const d = mkdtempSync(join(tmpdir(), 'mesure-catalogue-'));
  dossiers.push(d);
  cpSync(CATALOGUE_METHODE, d, { recursive: true });
  return d;
}

function lancer(args: string[], options: Partial<MesureRun> = {}): { code: number; out: string; err: string } {
  let out = '';
  let err = '';
  const code = runMesure({
    verb: 'run',
    args,
    root: '/projet',
    out: (t) => {
      out += t;
    },
    err: (t) => {
      err += t;
    },
    aujourdhui: '2026-12-12',
    ...options,
  });
  return { code, out, err };
}

const commits: Lecture = {
  instantane: {
    commits: [
      { sha: 'aaa', jour: '2026-12-09', sujet: 'style(sprints): format the sprint 107 report json', chemins: ['docs/sprints/x.json'] },
      { sha: 'bbb', jour: '2026-12-10', sujet: 'docs(sprints): compte rendu', chemins: ['docs/sprints/y.json'] },
    ],
  },
};

describe('le catalogue de la méthode', () => {
  it('compte au moins les deux métriques des vrais incidents', () => {
    expect(idsDuCatalogue()).toEqual(expect.arrayContaining(['formatage-json-compte-rendu', 'revue-dans-mauvais-dossier']));
  });

  // Un seul test joue toutes les métriques : en ajouter une ne demande aucun code de test.
  it.each(idsDuCatalogue())('« %s » se charge, et sa sonde voit son cas rouge et pas son cas vert', (id) => {
    const chargement = chargerMetrique(id);
    expect(chargement).not.toBeNull();
    if (chargement === null || !chargement.ok) throw new Error(`métrique refusée : ${JSON.stringify(chargement)}`);
    expect(prouverMetrique(chargement.chargee.metrique, chargement.chargee.cas)).toEqual([]);
  });
});

describe('ezk mesure run', () => {
  it('mesure la fenêtre et rend la forme JSON de la fiche', () => {
    const r = lancer(['formatage-json-compte-rendu', '--depuis', '2026-12-01', '--jusqu-a', '2026-12-10', '--json'], {
      lire: () => commits,
    });
    expect(r.code).toBe(0);
    expect(JSON.parse(r.out)).toEqual({
      metrique: 'formatage-json-compte-rendu',
      en_clair: expect.any(String),
      sonde: 'git',
      fenetre: { depuis: '2026-12-01', jusqu_a: '2026-12-10' },
      valeur: 1,
      preuves: ['aaa'],
    });
  });

  it('sans borne : depuis vaut null, jusqu_a vaut aujourd’hui ; le texte dit la valeur et les preuves', () => {
    let fenetreLue: unknown;
    const r = lancer(['formatage-json-compte-rendu'], {
      lire: (_source, _root, fenetre) => {
        fenetreLue = fenetre;
        return commits;
      },
    });
    expect(r.code).toBe(0);
    expect(fenetreLue).toEqual({ depuis: null, jusqu_a: '2026-12-12' });
    expect(r.out).toContain('Valeur : 1');
    expect(r.out).toContain('  - aaa');
    expect(r.out).toContain("du début de l'historique au 2026-12-12");
  });

  it('une source absente répond « sans donnée » avec le code 0, jamais un zéro', () => {
    const r = lancer(['formatage-json-compte-rendu', '--json'], { lire: () => ({ sans_donnee: 'pas un dépôt git' }) });
    expect(r.code).toBe(0);
    const json = JSON.parse(r.out);
    expect(json.sans_donnee).toBe('pas un dépôt git');
    expect(json).not.toHaveProperty('valeur');
    expect(json).not.toHaveProperty('preuves');
  });

  it('une métrique inconnue est refusée avec le code 1, et le catalogue est cité', () => {
    const r = lancer(['inconnue']);
    expect(r.code).toBe(1);
    expect(r.err).toContain('Métrique inconnue : « inconnue »');
    expect(r.err).toContain('formatage-json-compte-rendu');
  });

  it('une métrique dont la sonde rate son cas rouge est refusée avec le code 1, le cas est nommé', () => {
    const catalogue = copieDuCatalogue();
    const rouge = join(catalogue, 'cases/formatage-json-compte-rendu/rouge.json');
    writeFileSync(rouge, JSON.stringify({ instantane: { commits: [{ sha: 'x', jour: '2026-12-09', sujet: 'docs: rien', chemins: [] }] } }));
    let lu = false;
    const r = lancer(['formatage-json-compte-rendu'], {
      catalogue,
      lire: () => {
        lu = true;
        return commits;
      },
    });
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/cas rouge \(cases\/formatage-json-compte-rendu\/rouge\.json\) : compte 0/);
    expect(lu).toBe(false);
  });

  it('une métrique mal déclarée est refusée avec le code 1, fichier et champ nommés', () => {
    const catalogue = copieDuCatalogue();
    unlinkSync(join(catalogue, 'cases/revue-dans-mauvais-dossier/vert.json'));
    const r = lancer(['revue-dans-mauvais-dossier'], { catalogue });
    expect(r.code).toBe(1);
    expect(r.err).toContain('revue-dans-mauvais-dossier.yml : champ « cas.vert » — fichier de cas absent');
  });

  it.each([
    [[] as string[], 'il manque la métrique'],
    [['m', '--depuis', '2026-02-30'], '--depuis attend un jour'],
    [['m', '--jusqu-a'], '--jusqu-a attend un jour'],
    [['m', '--depuis', '2026-12-10', '--jusqu-a', '2026-12-01'], 'vient après'],
    [['m', '--depuis', '2027-01-01'], 'vient après la fin de la fenêtre (2026-12-12)'],
    [['m', '--seuil', '3'], 'option inconnue'],
    [['m', 'n'], 'une seule métrique'],
  ])('usage fautif %j : code 2', (args, message) => {
    const r = lancer(args);
    expect(r.code).toBe(2);
    expect(r.err).toContain(message);
  });

  it('un verbe inconnu : code 2', () => {
    expect(runMesure({ verb: 'truc', args: [], root: '/', out: () => {}, err: () => {} })).toBe(2);
  });
});
