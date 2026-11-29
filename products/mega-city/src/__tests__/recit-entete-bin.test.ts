/**
 * `bin/recit-entete.ts` — l'extracteur du trio « récit de session » (fiche 20261114131614243) :
 * il sort l'en-tête YAML d'un récit depuis le journal de branche et les comptes rendus de sprint.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadRuns } from '../loaders/runs.js';

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');

let root: string;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'recit-entete-'));
  mkdirSync(join(root, 'docs', 'sprints'), { recursive: true });
  mkdirSync(join(root, 'docs', 'sessions'), { recursive: true });
  // Un compte rendu minimal : le bloc « En-tête » que `close` écrit (numéro continu, branche).
  const rapport = (jour: string, slug: string, numero: number, branche: string): void =>
    writeFileSync(
      join(root, `docs/sprints/${jour}-sprint-${slug}.md`),
      `# Rapport de sprint — ${slug}\n\n## En-tête\n\n- **Numéro** : ${numero}\n- **Branche** : ${branche}\n`,
    );
  rapport('2026-11-14', 'a', 41, 'feat/x');
  rapport('2026-11-15', 'b', 42, 'feat/x');
  rapport('2026-11-15', 'c', 43, 'autre');
  writeFileSync(
    join(root, 'journal.md'),
    '# Sprint 2 — but\nStatut: clos   Ouvert: 2026-11-14   Clos: 2026-11-15\nBranche: feat/x\n',
  );
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const run = (...args: string[]) =>
  spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'recit-entete.ts'), '--root', root, ...args], {
    encoding: 'utf8',
  });

describe('recit:entete', () => {
  it('sort un en-tête que le chargeur relit : branche, période, sprints de la branche, comptes rendus', () => {
    const r = run('--journal', join(root, 'journal.md'), '--fiches', '20261114131614243');
    expect(r.status).toBe(0);
    writeFileSync(join(root, 'docs/sessions/2026-11-15-session.md'), `${r.stdout}# Session\n`);
    expect(loadRuns(root)[0]).toMatchObject({
      fiches: ['20261114131614243'],
      branche: 'feat/x',
      debut: '2026-11-14',
      fin: '2026-11-15',
      dureeMs: 86_400_000,
      sprints: [41, 42],
      comptesRendus: ['docs/sprints/2026-11-14-sprint-a.md', 'docs/sprints/2026-11-15-sprint-b.md'],
    });
  });

  it('un journal introuvable est une erreur nommée, pas un en-tête vide', () => {
    const r = run('--journal', join(root, 'absent.md'));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('absent.md');
    expect(r.stdout).toBe('');
  });

  it('sans --journal : mauvais usage (code 2)', () => {
    expect(run().status).toBe(2);
  });
});
