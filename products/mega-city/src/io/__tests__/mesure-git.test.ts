/**
 * Les adaptateurs git du mesureur (fiche 20261212140709101) : ils lisent un vrai dépôt, et rendent
 * « sans donnée » — jamais un zéro — quand l'historique ne couvre pas la fenêtre.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lireArbre, lireCommits } from '../mesure-git.js';

const dossiers: string[] = [];
const temp = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'mesure-git-'));
  dossiers.push(d);
  return d;
};

const git = (cwd: string, args: string[], date?: string): string =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe',
    env: { ...process.env, ...(date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}) },
  });

/** Un commit daté à midi, heure locale : son jour local est sans ambiguïté. */
function commiter(depot: string, jour: string, fichier: string, sujet: string): void {
  mkdirSync(join(depot, fichier, '..'), { recursive: true });
  writeFileSync(join(depot, fichier), `${sujet}\n`);
  git(depot, ['add', fichier]);
  git(depot, ['commit', '-q', '-m', sujet], `${jour}T12:00:00`);
}

function depotNeuf(): string {
  const d = temp();
  git(d, ['init', '-q', '-b', 'main']);
  git(d, ['config', 'user.email', 'test@example.invalid']);
  git(d, ['config', 'user.name', 'Test']);
  git(d, ['config', 'commit.gpgsign', 'false']);
  return d;
}

let depot: string;

beforeAll(() => {
  depot = depotNeuf();
  commiter(depot, '2026-11-01', 'docs/sprints/a.json', 'docs(sprints): compte rendu a');
  commiter(depot, '2026-11-05', 'docs/sprints/a.json', 'style(sprints): format a');
  commiter(depot, '2026-11-10', 'features/reviews/features/x.md/REVIEW.md', 'feat: une revue mal rangée');
  commiter(depot, '2026-11-15', 'src/b.ts', 'style: format b');
});

afterAll(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});

describe('lireCommits', () => {
  it('lit les commits de HEAD avec leur jour local, la première ligne du message et leurs chemins', () => {
    const lecture = lireCommits(depot, { depuis: '2026-11-05', jusqu_a: '2026-11-10' });
    expect(lecture).toEqual({
      instantane: {
        commits: [
          { sha: expect.any(String), instant: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/), jour: '2026-11-15', sujet: 'style: format b', chemins: ['src/b.ts'] },
          { sha: expect.any(String), instant: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/), jour: '2026-11-10', sujet: 'feat: une revue mal rangée', chemins: ['features/reviews/features/x.md/REVIEW.md'] },
          { sha: expect.any(String), instant: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/), jour: '2026-11-05', sujet: 'style(sprints): format a', chemins: ['docs/sprints/a.json'] },
          { sha: expect.any(String), instant: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/), jour: '2026-11-01', sujet: 'docs(sprints): compte rendu a', chemins: ['docs/sprints/a.json'] },
        ],
      },
    });
  });

  it('le sujet est la première ligne du message, pas tout le premier paragraphe', () => {
    const d = depotNeuf();
    writeFileSync(join(d, 'a.txt'), 'a\n');
    git(d, ['add', 'a.txt']);
    git(d, ['commit', '-q', '-m', 'docs: le sujet\nsuite du paragraphe qui parle de style(sprints)'], '2026-11-01T12:00:00');
    expect(lireCommits(d, { depuis: null, jusqu_a: null })).toMatchObject({ instantane: { commits: [{ sujet: 'docs: le sujet' }] } });
  });

  it('après une fusion --no-ff, les commits de la ligne principale de la fenêtre sont lus, et l’arbre est celui de la branche', () => {
    // main : style(sprints) le 12-02 ; branche de côté : 12-03 et 12-04, fusionnée le 12-06.
    // Le commit le plus récent avant le 12-05 est sur la branche de côté (revue adverse du 2026-12-12).
    const d = depotNeuf();
    commiter(d, '2026-12-01', 'base.txt', 'chore: base');
    git(d, ['switch', '-q', '-c', 'cote']);
    git(d, ['switch', '-q', 'main']);
    commiter(d, '2026-12-02', 'docs/sprints/f.json', 'style(sprints): format f');
    commiter(d, '2026-12-02', 'features/reviews/features/x.md/REVIEW.md', 'feat: revue mal rangée');
    git(d, ['switch', '-q', 'cote']);
    commiter(d, '2026-12-03', 'docs/sprints/c.json', 'docs(sprints): c');
    commiter(d, '2026-12-04', 'c2.txt', 'docs: c2');
    git(d, ['switch', '-q', 'main']);
    git(d, ['merge', '-q', '--no-ff', '-m', 'merge cote', 'cote'], '2026-12-06T12:00:00');
    const fenetre = { depuis: '2026-12-01', jusqu_a: '2026-12-05' };
    const commits = lireCommits(d, fenetre);
    expect(commits).toHaveProperty('instantane');
    if (!('instantane' in commits) || !('commits' in commits.instantane)) throw new Error('commits attendus');
    expect(commits.instantane.commits.map((c) => c.sujet)).toContain('style(sprints): format f');
    expect(commits.instantane.commits.map((c) => c.sujet)).not.toContain('merge cote');
    const arbre = lireArbre(d, fenetre);
    expect(arbre).toEqual({ instantane: { chemins: ['base.txt', 'docs/sprints/f.json', 'features/reviews/features/x.md/REVIEW.md'] } });
  });

  it('un dossier qui n’est pas un dépôt git rend « sans donnée », jamais 0', () => {
    expect(lireCommits(temp(), { depuis: null, jusqu_a: '2026-12-11' })).toEqual({ sans_donnee: 'pas un dépôt git' });
  });

  it('aucun commit avant la fin de la fenêtre rend « sans donnée »', () => {
    expect(lireCommits(depot, { depuis: null, jusqu_a: '2026-10-01' })).toEqual({
      sans_donnee: 'aucun commit avant la fin de la fenêtre (2026-10-01)',
    });
  });

  it('un clone superficiel coupé avant la fenêtre rend « sans donnée » ; couvrant la fenêtre, il compte', () => {
    const clone = join(temp(), 'clone');
    git(tmpdir(), ['clone', '-q', '--depth', '2', `file://${depot}`, clone]);
    // Le clone garde les deux derniers commits : il est coupé au 2026-11-10.
    expect(lireCommits(clone, { depuis: '2026-11-01', jusqu_a: '2026-11-30' })).toEqual({
      sans_donnee: expect.stringMatching(/^clone superficiel : l'historique est coupé au 2026-11-10, il ne couvre pas le début de la fenêtre \(2026-11-01\)/),
    });
    expect(lireCommits(clone, { depuis: null, jusqu_a: null })).toHaveProperty('sans_donnee');
    const couverte = lireCommits(clone, { depuis: '2026-11-11', jusqu_a: '2026-11-30' });
    expect(couverte).toMatchObject({ instantane: { commits: [{ sujet: 'style: format b' }, { sujet: 'feat: une revue mal rangée' }] } });
  });
});

describe('lireArbre', () => {
  it('lit l’arbre du dernier commit avant la fin de la fenêtre', () => {
    expect(lireArbre(depot, { depuis: null, jusqu_a: '2026-11-05' })).toEqual({ instantane: { chemins: ['docs/sprints/a.json'] } });
    expect(lireArbre(depot, { depuis: null, jusqu_a: null })).toEqual({
      instantane: { chemins: ['docs/sprints/a.json', 'features/reviews/features/x.md/REVIEW.md', 'src/b.ts'] },
    });
  });

  it('une fenêtre fermée à un instant ignore l’arbre d’un commit posé après lui, le même jour', () => {
    const d = depotNeuf();
    mkdirSync(join(d, 'docs'), { recursive: true });
    writeFileSync(join(d, 'a.txt'), 'a\n');
    git(d, ['add', 'a.txt']);
    git(d, ['commit', '-q', '-m', 'docs: a'], '2026-12-13T09:00:00');
    mkdirSync(join(d, 'features/reviews/features/x'), { recursive: true });
    writeFileSync(join(d, 'features/reviews/features/x/REVIEW.md'), 'r\n');
    git(d, ['add', 'features/reviews/features/x/REVIEW.md']);
    git(d, ['commit', '-q', '-m', 'feat: une revue mal rangée'], '2026-12-13T14:00:00');
    const fenetre = { depuis: null, jusqu_a: '2026-12-13', avant: new Date('2026-12-13T09:30:00') };
    expect(lireArbre(d, fenetre)).toEqual({ instantane: { chemins: ['a.txt'] } });
    // Borne exclue : un commit posé à l'instant exact de la fermeture n'est pas lu.
    expect(lireArbre(d, { ...fenetre, avant: new Date('2026-12-13T14:00:00') })).toEqual({ instantane: { chemins: ['a.txt'] } });
  });

  it('hors dépôt git, « sans donnée »', () => {
    expect(lireArbre(temp(), { depuis: null, jusqu_a: null })).toEqual({ sans_donnee: 'pas un dépôt git' });
  });
});
