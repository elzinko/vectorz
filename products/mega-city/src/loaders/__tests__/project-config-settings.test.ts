/**
 * Les réglages du process que `ezk config` écrit (fiche 20261130184136504) : revue adverse, gate de release,
 * grooming. Chaque écriture est relue par le lecteur que la méthode emploie déjà (`adverseReview`,
 * `releaseConfig`, `groomingTechniques`), garde le reste du fichier, et crée le fichier s'il manque.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  adverseReview,
  groomTechniqueIds,
  groomingTechniques,
  writeAdverseReviewConfig,
  writeGroomingConfig,
  writeReleaseGateConfig,
} from '../project-config.js';
import { releaseConfig } from '../release-passes.js';

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ezk-cfg-settings-'));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const configPath = (): string => join(root, '.vectorz', 'config.yml');
const readConfig = (): string => readFileSync(configPath(), 'utf8');
function seed(yaml: string): void {
  mkdirSync(join(root, '.vectorz'), { recursive: true });
  writeFileSync(configPath(), yaml, 'utf8');
}

describe('revue adverse', () => {
  it('`skip` écrit review.adverse et crée le fichier ; `run` retire la clé (retour au plancher)', () => {
    expect(existsSync(configPath())).toBe(false);
    writeAdverseReviewConfig(root, 'skip');
    expect(adverseReview(root)).toBe('skip');
    expect(readConfig()).toMatch(/review:\s*\n\s+adverse: skip/);
    writeAdverseReviewConfig(root, 'run');
    expect(adverseReview(root)).toBe('run');
    expect(readConfig()).not.toContain('review');
  });

  it('garde les clés voisines et les commentaires du fichier', () => {
    seed('# mon projet\ngithub: false\nreview:\n  adverse: skip\n  autre: 1 # gardé\n');
    writeAdverseReviewConfig(root, 'run');
    expect(readConfig()).toBe('# mon projet\ngithub: false\nreview:\n  autre: 1 # gardé\n');
  });

  it('`run` sur un fichier sans la clé ne le change pas', () => {
    seed('github: false\n');
    writeAdverseReviewConfig(root, 'run');
    expect(readConfig()).toBe('github: false\n');
  });

  it('un YAML malformé est refusé sans rien écraser', () => {
    seed('github: [oups\n');
    expect(() => writeAdverseReviewConfig(root, 'skip')).toThrow(/malformé/);
    expect(readConfig()).toBe('github: [oups\n');
  });
});

describe('gate de release', () => {
  it('`off` écrit release.gate, la gate se lit coupée ; `on` retire la clé', () => {
    writeReleaseGateConfig(root, 'off');
    expect(releaseConfig(root).gate).toBe(false);
    expect(readConfig()).toMatch(/release:\s*\n\s+gate: off/);
    writeReleaseGateConfig(root, 'on');
    expect(releaseConfig(root).gate).toBe(true);
    expect(readConfig()).not.toContain('release');
  });

  it('garde release.tests quand elle bascule la gate', () => {
    seed('release:\n  tests: pnpm test\n');
    writeReleaseGateConfig(root, 'off');
    expect(releaseConfig(root)).toEqual({ gate: false, tests: 'pnpm test' });
    writeReleaseGateConfig(root, 'on');
    expect(releaseConfig(root)).toEqual({ gate: true, tests: 'pnpm test' });
    expect(readConfig()).toBe('release:\n  tests: pnpm test\n');
  });
});

describe('grooming', () => {
  it('`all` puis `none` : le lecteur relit le mode et les ids du catalogue', () => {
    writeGroomingConfig(root, 'all');
    expect(groomingTechniques(root)).toEqual({ mode: 'all', ids: groomTechniqueIds() });
    expect(groomTechniqueIds().length).toBeGreaterThan(0);
    writeGroomingConfig(root, 'none');
    expect(groomingTechniques(root)).toEqual({ mode: 'none', ids: [] });
  });

  it('remplace une sélection par id, garde le reste', () => {
    const [first] = groomTechniqueIds();
    seed(`github: false\ngrooming:\n  techniques:\n    ${first}: true\n`);
    writeGroomingConfig(root, 'all');
    expect(groomingTechniques(root).mode).toBe('all');
    expect(readConfig()).toContain('github: false');
  });
});
