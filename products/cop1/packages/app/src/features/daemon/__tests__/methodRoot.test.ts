/**
 * Où se trouve le dossier de la méthode (fiche 20261128093846710) : la racine du dépôt qui porte le
 * lanceur `ezk`, lien symbolique suivi. Vrais fichiers, vrais liens, dossier temporaire.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { locateMethodRoot } from '../infrastructure/methodRoot.js';

let sandbox: string;
let repo: string;
let launcher: string;

beforeEach(() => {
  sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-method-')));
  repo = join(sandbox, 'depot');
  mkdirSync(join(repo, '.git'), { recursive: true });
  mkdirSync(join(repo, 'products', 'mega-city', 'bin'), { recursive: true });
  launcher = join(repo, 'products', 'mega-city', 'bin', 'ezk.mjs');
  writeFileSync(launcher, '// lanceur');
});

afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

describe('locateMethodRoot', () => {
  it('rend la racine du dépôt qui porte le lanceur donné par chemin', () => {
    expect(locateMethodRoot([launcher], '')).toBe(repo);
  });

  it('suit un lien symbolique posé sur le PATH, comme ~/.local/bin/ezk', () => {
    const bin = join(sandbox, 'bin');
    mkdirSync(bin);
    symlinkSync(launcher, join(bin, 'ezk'));
    expect(locateMethodRoot(['ezk'], bin)).toBe(repo);
  });

  it('rend null quand la commande ne se trouve pas', () => {
    expect(locateMethodRoot(['ezk-absent'], sandbox)).toBeNull();
  });

  it('rend null quand la commande est vide', () => {
    expect(locateMethodRoot([], sandbox)).toBeNull();
  });

  it('rend null quand le lanceur ne vit dans aucun dépôt git', () => {
    const nu = join(sandbox, 'nu');
    mkdirSync(nu);
    writeFileSync(join(nu, 'ezk'), '// sans dépôt');
    expect(locateMethodRoot([join(nu, 'ezk')], '')).toBeNull();
  });
});
