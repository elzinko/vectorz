/**
 * Les entrées du relevé (fiche 20261212140709207) : les clôtures datées par `generatedAt`, la
 * livraison d'une fiche lue dans git, et la sonde qui n'invente jamais un zéro.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cloturesDuProjet, idsDeFiches, livraisonsDuProjet, sondeDuProjet } from '../mesure-entrees.js';

let depot: string;
const dossiers: string[] = [];
afterAll(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});

const git = (args: string[], date?: string): void => {
  execFileSync('git', args, {
    cwd: depot,
    stdio: 'pipe',
    env: { ...process.env, ...(date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}) },
  });
};
const ecrire = (fichier: string, texte: string): void => {
  mkdirSync(dirname(join(depot, fichier)), { recursive: true });
  writeFileSync(join(depot, fichier), texte);
};
const fiche = (id: string, status: string): string => `---\nid: "${id}"\ntitle: "t"\nstatus: ${status}\n---\n`;

beforeAll(() => {
  depot = mkdtempSync(join(tmpdir(), 'mesure-entrees-'));
  dossiers.push(depot);
  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.email', 't@example.invalid']);
  git(['config', 'user.name', 'T']);
  git(['config', 'commit.gpgsign', 'false']);
  ecrire('features/20261201000000001_livree.md', fiche('20261201000000001', 'ready'));
  ecrire('features/20261201000000002_remplacee.md', fiche('20261201000000002', 'ready'));
  ecrire('features/20261201000000003_attendue.md', fiche('20261201000000003', 'ready'));
  git(['add', '-A']);
  git(['commit', '-q', '-m', 'docs: fiches'], '2026-12-01T10:00:00');
  // Le rangement dans done/ est un renommage : la date doit se lire malgré la détection de renommage.
  mkdirSync(join(depot, 'features/done'), { recursive: true });
  git(['mv', 'features/20261201000000001_livree.md', 'features/done/20261201000000001_livree.md']);
  ecrire('features/done/20261201000000001_livree.md', fiche('20261201000000001', 'shipped'));
  git(['mv', 'features/20261201000000002_remplacee.md', 'features/done/20261201000000002_remplacee.md']);
  ecrire('features/done/20261201000000002_remplacee.md', fiche('20261201000000002', 'superseded'));
  git(['add', '-A']);
  git(['commit', '-q', '-m', 'docs(features): ship'], '2026-12-05T14:30:00');
  ecrire('docs/sprints/2026-12-07-sprint-b.md', '# b\n');
  ecrire('docs/sprints/2026-12-07-sprint-b.json', JSON.stringify({ generatedAt: '2026-12-07T10:00:00.000Z' }));
  ecrire('docs/sprints/2026-12-03-sprint-a.md', '# a\n');
  ecrire('docs/sprints/2026-12-03-sprint-a.json', JSON.stringify({ generatedAt: '2026-12-03T10:00:00.000Z' }));
  ecrire('docs/sprints/2026-12-09-sprint-c.md', '# c\n');
  ecrire('docs/sprints/2026-12-09-sprint-c.json', '{ cassé');
  ecrire('docs/sprints/2026-12-10-sprint-d.md', '# d sans json\n');
  ecrire('docs/sprints/2026-12-11-sprint-e.md', '# e\n');
  ecrire('docs/sprints/2026-12-11-sprint-e.json', JSON.stringify({ sans: 'generatedAt' }));
});

describe('cloturesDuProjet', () => {
  it('lit generatedAt de chaque compte rendu JSON, du plus ancien au plus récent, et ignore ce qui n’en a pas', () => {
    expect(cloturesDuProjet(depot, () => {}).map((d) => d.toISOString())).toEqual(['2026-12-03T10:00:00.000Z', '2026-12-07T10:00:00.000Z']);
  });

  it('un compte rendu JSON illisible est signalé par son nom, jamais avalé en silence', () => {
    const signales: string[] = [];
    cloturesDuProjet(depot, (nom) => signales.push(nom));
    expect(signales).toEqual(['2026-12-09-sprint-c.json']);
  });

  it('un projet sans docs/sprints n’a aucune clôture', () => {
    expect(cloturesDuProjet(join(depot, 'inexistant'), () => {})).toEqual([])
  });
});

describe('livraisonsDuProjet', () => {
  it('une fiche livrée porte l’instant de son rangement dans done/', () => {
    const l = livraisonsDuProjet(depot)('20261201000000001');
    expect(l.etat).toBe('livree');
    if (l.etat === 'livree') expect(l.instant.getTime()).toBe(new Date(2026, 11, 5, 14, 30, 0).getTime());
  });

  it('une fiche rangée sans livraison est « remplacée », une fiche encore active « attendue », un id sans fiche « inconnue »', () => {
    const livraison = livraisonsDuProjet(depot);
    expect(livraison('20261201000000002').etat).toBe('remplacee');
    expect(livraison('20261201000000003').etat).toBe('attendue');
    expect(livraison('20269999999999999').etat).toBe('inconnue');
  });

  it('hors d’un dépôt git, une fiche livrée n’a pas de date : « sans-date », jamais une date inventée', () => {
    const d = mkdtempSync(join(tmpdir(), 'mesure-nogit-'));
    dossiers.push(d);
    mkdirSync(join(d, 'features/done'), { recursive: true });
    writeFileSync(join(d, 'features/done/20261201000000001_x.md'), fiche('20261201000000001', 'shipped'));
    expect(livraisonsDuProjet(d)('20261201000000001').etat).toBe('sans-date');
  });

  it('idsDeFiches liste les fiches actives et livrées', () => {
    expect([...idsDeFiches(depot)].sort()).toEqual(['20261201000000001', '20261201000000002', '20261201000000003']);
  });
});

describe('sondeDuProjet', () => {
  it('publie le catalogue de la méthode avec le chemin de chaque fichier, relatif à la racine du dépôt de la méthode', () => {
    const { catalogue } = sondeDuProjet(depot);
    expect(catalogue.map((m) => m.id)).toEqual(expect.arrayContaining(['formatage-json-compte-rendu', 'revue-dans-mauvais-dossier']));
    expect(catalogue.find((m) => m.id === 'formatage-json-compte-rendu')).toMatchObject({
      sonde: 'git',
      fichier: 'products/mega-city/metrics/formatage-json-compte-rendu.yml',
    });
  });

  it('une métrique inconnue du catalogue rend « sans donnée », pas un zéro', () => {
    const m = sondeDuProjet(depot).mesurer('inconnue', { depuis: null, jusqu_a: '2026-12-12' });
    expect(m).toEqual({ sans_donnee: expect.stringContaining('manque au catalogue') });
  });

  it('lit la source du projet une seule fois par fenêtre', () => {
    let lectures = 0;
    const sonde = sondeDuProjet(depot, {
      lire: () => {
        lectures += 1;
        return { instantane: { commits: [] } };
      },
    });
    const f = { depuis: null, jusqu_a: '2026-12-12' };
    expect(sonde.mesurer('formatage-json-compte-rendu', f)).toEqual({ valeur: 0, preuves: [] });
    sonde.mesurer('formatage-json-compte-rendu', f);
    expect(lectures).toBe(1);
  });
});
