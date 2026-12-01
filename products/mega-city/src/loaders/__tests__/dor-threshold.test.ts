/**
 * Le seuil de lot de la DoR que `ezk dor threshold` écrit (fiche 20261130184136504) : `health.min-ready`
 * de `.vectorz/dor.yml`, relu par le même lecteur que `ezk dor show` (`parseDorManifest`).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseDorManifest } from '../../core/dor-manifest.js';
import { loadDor, writeDorThreshold } from '../dor.js';

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ezk-dor-threshold-'));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const dorPath = (): string => join(root, '.vectorz', 'dor.yml');
const readDor = (): string => readFileSync(dorPath(), 'utf8');
function seed(yaml: string): void {
  mkdirSync(join(root, '.vectorz'), { recursive: true });
  writeFileSync(dorPath(), yaml, 'utf8');
}
function minReady(): number | undefined {
  const parsed = parseDorManifest(loadDor(root)?.raw);
  if (!parsed.ok) throw new Error(parsed.errors.join(';'));
  return parsed.manifest.minReady;
}

describe('writeDorThreshold', () => {
  it('crée le fichier s’il manque et pose le seuil', () => {
    expect(existsSync(dorPath())).toBe(false);
    expect(writeDorThreshold(root, 3)).toBe(dorPath());
    expect(minReady()).toBe(3);
  });

  it('change le seuil en gardant les critères ajoutés et les commentaires', () => {
    const slots = '# critères du projet\nslots:\n  - id: surfaces\n    heading: Surfaces\n    ask: "Quoi ?"\n';
    seed(`${slots}health:\n  min-ready: 2\n`);
    writeDorThreshold(root, 5);
    expect(readDor()).toBe(`${slots}health:\n  min-ready: 5\n`);
    expect(minReady()).toBe(5);
  });

  it('`none` retire le seuil et la table health devenue vide, garde le reste', () => {
    seed('slots: []\nhealth:\n  min-ready: 2\n');
    writeDorThreshold(root, null);
    expect(readDor()).toBe('slots: []\n');
    expect(minReady()).toBeUndefined();
  });

  it('`none` sans fichier n’en crée pas et rend undefined', () => {
    expect(writeDorThreshold(root, null)).toBeUndefined();
    expect(existsSync(dorPath())).toBe(false);
  });

  it('`none` sur un fichier sans seuil : rien à retirer, fichier non réécrit (octet pour octet)', () => {
    const text = '# critères\r\nslots: []\r\nhealth: {}\r\n';
    seed(text);
    expect(writeDorThreshold(root, null)).toBeUndefined();
    expect(readDor()).toBe(text);
  });

  it('un YAML malformé est refusé sans rien écraser', () => {
    seed('health: [oups\n');
    expect(() => writeDorThreshold(root, 2)).toThrow(/malformé/);
    expect(readDor()).toBe('health: [oups\n');
  });
});
