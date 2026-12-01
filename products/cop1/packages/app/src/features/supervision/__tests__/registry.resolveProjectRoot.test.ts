import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resolveProjectRoot, resolveWatchRoots } from '../infrastructure/registry.js';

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

describe('resolveProjectRoot (fiche 20261201120000303)', () => {
  let tmp: string;
  let mainDir: string;
  let worktreeDir: string;

  beforeEach(() => {
    tmp = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-root-')));
    mainDir = join(tmp, 'main');
    worktreeDir = join(tmp, 'wt');
    mkdirSync(mainDir);
    git(mainDir, 'init', '-q');
    git(mainDir, 'commit', '-q', '--allow-empty', '-m', 'init');
    git(mainDir, 'worktree', 'add', '-q', '--detach', worktreeDir);
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  it('un chemin relatif lu depuis un worktree lié remonte au dossier principal', () => {
    expect(resolveProjectRoot('.', worktreeDir)).toBe(mainDir);
  });

  it('un chemin relatif lu depuis le dossier principal reste le dossier principal', () => {
    expect(resolveProjectRoot('.', mainDir)).toBe(mainDir);
  });

  it('un chemin absolu garde sa valeur, même dans un worktree', () => {
    expect(resolveProjectRoot(worktreeDir, mainDir)).toBe(worktreeDir);
  });

  it('un dossier hors git garde sa valeur', () => {
    const outside = join(tmp, 'outside');
    mkdirSync(outside);
    expect(resolveProjectRoot('.', outside)).toBe(outside);
  });

  it('un sous-dossier lu depuis le worktree lié donne le même sous-dossier du dossier principal', () => {
    mkdirSync(join(worktreeDir, 'sous', 'dossier'), { recursive: true });
    expect(resolveProjectRoot('./sous/dossier', worktreeDir)).toBe(
      join(mainDir, 'sous', 'dossier'),
    );
  });

  it('la résolution est gardée en mémoire : un second appel ne relance pas git', () => {
    expect(resolveProjectRoot('.', worktreeDir)).toBe(mainDir);
    rmSync(join(worktreeDir, '.git'));
    expect(resolveProjectRoot('.', worktreeDir)).toBe(mainDir);
  });

  it('git absent : le chemin revient tel quel, sans exception', () => {
    const fresh = join(tmp, 'fresh');
    mkdirSync(fresh);
    const savedPath = process.env.PATH;
    process.env.PATH = '';
    try {
      expect(resolveProjectRoot('.', fresh)).toBe(fresh);
    } finally {
      process.env.PATH = savedPath;
    }
  });

  it('resolveWatchRoots passe par la même résolution', () => {
    const registry = { projects: [{ id: 'p', path: '.', method: 'm' }] };
    expect(resolveWatchRoots(registry, worktreeDir)).toEqual([mainDir]);
  });
});
