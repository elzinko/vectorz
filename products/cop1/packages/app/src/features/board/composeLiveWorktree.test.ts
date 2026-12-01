/**
 * Fiche 20261201142115136 — `composeLive` lit les runs de supervision du dépôt PRINCIPAL quand
 * le daemon tourne depuis un worktree (`.supervision/` est partagé, comme `.git/ezk/`).
 * Vrai dépôt git jetable + vraie fixture de run (journal-validator) : aucune donnée inventée.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resolveSupervisionRoot } from '../supervision/infrastructure/WorktreeEnumerator.js';
import { composeLive } from './boardProvider.js';

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../journal-validator/fixtures/contrat-0.2-session/events.jsonl',
);

let tmp: string;
beforeEach(() => {
  tmp = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-supervision-root-')));
});
afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

function git(cwd: string, ...args: string[]): void {
  execFileSync('git', args, {
    cwd,
    stdio: 'ignore',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    },
  });
}

/** Dépôt principal avec un commit, puis un worktree lié. */
function makeRepoWithWorktree(): { main: string; worktree: string } {
  const main = join(tmp, 'main');
  mkdirSync(main);
  git(main, 'init', '-q');
  git(main, 'commit', '-q', '--allow-empty', '-m', 'init');
  const worktree = join(tmp, 'wt');
  git(main, 'worktree', 'add', '-q', '--detach', worktree);
  return { main, worktree };
}

/** Pose la fixture réelle `contrat-0.2-session` avec une clé de chantier sur son `run.started` (cas post-G5). */
function seedRun(root: string): void {
  const dir = join(root, '.supervision', 'runs', 'run-test-02');
  mkdirSync(dir, { recursive: true });
  const lines = readFileSync(FIXTURE, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const ev = JSON.parse(l) as { type: string; payload: Record<string, unknown> };
      if (ev.type === 'run.started') ev.payload.chantier = 'v0.99.0';
      return JSON.stringify(ev);
    });
  writeFileSync(join(dir, 'events.jsonl'), `${lines.join('\n')}\n`);
}

describe('composeLive — racine de supervision', () => {
  it('depuis un worktree, rend les chantiers du run du dépôt principal', () => {
    const { main, worktree } = makeRepoWithWorktree();
    seedRun(main);

    const live = composeLive(worktree);

    expect(resolveSupervisionRoot(worktree)).toBe(main);
    expect(live.chantiers.length).toBeGreaterThan(0);
    expect(live).toEqual(composeLive(main));
  });

  it('un dépôt normal lit son propre .supervision/runs', () => {
    const solo = join(tmp, 'solo');
    mkdirSync(solo);
    git(solo, 'init', '-q');
    seedRun(solo);

    expect(resolveSupervisionRoot(solo)).toBe(solo);
    expect(composeLive(solo).chantiers.length).toBeGreaterThan(0);
  });

  it('un principal sans runs reste vide (jamais un faux run)', () => {
    const { worktree } = makeRepoWithWorktree();
    expect(composeLive(worktree)).toEqual({ runs: {}, chantiers: [] });
  });

  it('en mode par-worktree, lit le journal du worktree, pas celui du principal', () => {
    // L'émetteur honore SUPERVISION_PER_WORKTREE (= écrit par worktree) ; le lecteur doit viser
    // le MÊME dossier. On sème un run dans le worktree, aucun dans le principal : si le lecteur
    // normalisait quand même vers le principal, il ne verrait rien.
    const { main, worktree } = makeRepoWithWorktree();
    seedRun(worktree);

    expect(resolveSupervisionRoot(worktree, { SUPERVISION_PER_WORKTREE: '1' })).toBe(worktree);
    expect(resolveSupervisionRoot(worktree, { SUPERVISION_MULTI_SESSION: 'true' })).toBe(worktree);

    const saved = process.env.SUPERVISION_PER_WORKTREE;
    process.env.SUPERVISION_PER_WORKTREE = '1';
    try {
      expect(composeLive(worktree).chantiers.length).toBeGreaterThan(0);
      expect(composeLive(main)).toEqual({ runs: {}, chantiers: [] });
    } finally {
      if (saved === undefined) Reflect.deleteProperty(process.env, 'SUPERVISION_PER_WORKTREE');
      else process.env.SUPERVISION_PER_WORKTREE = saved;
    }
  });

  it('hors dépôt git ou plomberie illisible : repli sur root, sans plantage', () => {
    const plain = join(tmp, 'plain');
    mkdirSync(plain);
    expect(resolveSupervisionRoot(plain)).toBe(plain);
    expect(resolveSupervisionRoot(join(tmp, 'absent'))).toBe(join(tmp, 'absent'));

    const broken = join(tmp, 'broken');
    mkdirSync(broken);
    writeFileSync(join(broken, '.git'), 'garbage');
    expect(resolveSupervisionRoot(broken)).toBe(broken);
    expect(composeLive(broken)).toEqual({ runs: {}, chantiers: [] });
  });
});
