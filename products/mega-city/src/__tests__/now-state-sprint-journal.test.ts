/**
 * `ezk now` lit le journal de sprint là où `sprint.sh` l'écrit (fiche 20261201130451017).
 *
 * En clair : depuis que le journal vit dans `<git-common-dir>/ezk/sprints/<branche>.md`, la boussole
 * cherchait encore `SPRINT.md` à la racine et annonçait « sprint ouvert : non » en plein sprint.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { nowState, sprintJournalPath } from '../io/now-state.js';

const made: string[] = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function tmp(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'now-journal-')));
  made.push(dir);
  return dir;
}

function gitRepo(branch: string): string {
  const repo = tmp();
  execFileSync('git', ['-C', repo, 'init', '-q', '-b', branch]);
  return repo;
}

function writeJournal(repo: string, body: string): string {
  const file = sprintJournalPath(repo)!;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
  return file;
}

const OPEN = [
  '# Sprint 1 — objectif',
  'Statut: en cours   Ouvert: 2026-12-01',
  'Branche: integration/1.8.0',
  '',
  '## Lot',
  '- [ ] 20261201115152161 — une story ouverte',
  '- [x] 20261022161027665 — une story livrée (local abc1234)',
  '- [~] 20260917213710634 — une story reportée',
  '- [ ] 0042 — une story ouverte, id court',
  '',
].join('\n');

describe('nowState — le sprint ouvert se lit dans le journal de la branche', () => {
  it('range le journal sous le dossier git commun, un sous-dossier par « / » de la branche', () => {
    const repo = gitRepo('integration/1.8.0');
    expect(sprintJournalPath(repo)).toBe(join(repo, '.git', 'ezk', 'sprints', 'integration', '1.8.0.md'));
  });

  it('remplace octet par octet, comme sprint.sh : un caractère accentué fait deux tirets', () => {
    const repo = gitRepo('café/x');
    expect(sprintJournalPath(repo)).toBe(join(repo, '.git', 'ezk', 'sprints', 'caf--', 'x.md'));
  });

  it('depuis un worktree lié, lit le journal du dossier git commun', () => {
    const repo = gitRepo('main');
    execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '--allow-empty', '-m', 'init']);
    const linked = tmp();
    execFileSync('git', ['-C', repo, 'worktree', 'add', '-q', '-b', 'feat/wt', linked]);
    expect(sprintJournalPath(linked)).toBe(join(repo, '.git', 'ezk', 'sprints', 'feat', 'wt.md'));
    writeJournal(linked, OPEN);
    expect(nowState(linked).sprintOpenIds).toEqual(['20261201115152161', '0042']);
    expect(nowState(repo).sprintOpenIds).toEqual([]);
  });

  it('rend les stories ouvertes du journal, sans SPRINT.md à la racine', () => {
    const repo = gitRepo('integration/1.8.0');
    writeJournal(repo, OPEN);
    expect(nowState(repo).sprintOpenIds).toEqual(['20261201115152161', '0042']);
  });

  it('ne compte aucune story quand le sprint est clos, même avec des cases restées vides', () => {
    const repo = gitRepo('main');
    writeJournal(repo, OPEN.replace('Statut: en cours', 'Statut: clos'));
    expect(nowState(repo).sprintOpenIds).toEqual([]);
  });

  it('ne lit pas le journal d’une autre branche', () => {
    const repo = gitRepo('main');
    writeJournal(repo, OPEN);
    execFileSync('git', ['-C', repo, 'checkout', '-q', '-b', 'feat/autre']);
    expect(nowState(repo).sprintOpenIds).toEqual([]);
  });

  it('retombe sur le SPRINT.md de la racine quand la branche n’a pas de journal', () => {
    const repo = gitRepo('main');
    writeFileSync(join(repo, 'SPRINT.md'), OPEN);
    expect(nowState(repo).sprintOpenIds).toEqual(['20261201115152161', '0042']);
  });

  it('préfère le journal au SPRINT.md de la racine quand les deux existent', () => {
    const repo = gitRepo('main');
    writeFileSync(join(repo, 'SPRINT.md'), OPEN);
    writeJournal(repo, '# Sprint 2 — autre\nStatut: en cours\n\n## Lot\n- [ ] 0099 — la seule ouverte\n');
    expect(nowState(repo).sprintOpenIds).toEqual(['0099']);
  });

  it('hors dépôt git, lit encore le SPRINT.md du dossier', () => {
    const dir = tmp();
    expect(nowState(dir).sprintOpenIds).toEqual([]);
    writeFileSync(join(dir, 'SPRINT.md'), OPEN);
    expect(nowState(dir).sprintOpenIds).toEqual(['20261201115152161', '0042']);
  });
});
