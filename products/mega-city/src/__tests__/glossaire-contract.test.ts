/**
 * Le contrat de `ezk glossaire show --json` (fiche 20261114131616634, ADR-086).
 *
 * En clair : la commande publie le vrai glossaire, `schema_version` 1 en tête, et rend la même liste
 * en texte sans `--json`. Le schéma et l'exemple rangés pour les consommateurs sont ceux que le code
 * produit, et l'exemple respecte le schéma.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { GlossaireShowSchema } from '../core/glossaire.js';
import { GLOSSAIRE_EXAMPLE_FILE, GLOSSAIRE_SCHEMA_FILE, renderContractFiles } from '../io/contract-files.js';

// Le lancement de tsx est lent sous la charge de la gate (même réglage que process-show.test.ts).
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');
const run = (...args: string[]) =>
  spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'glossaire-show.ts'), ...args], { encoding: 'utf8' });
const stored = (rel: string) => readFileSync(join(megaCity, rel), 'utf8');

describe('ezk glossaire show', () => {
  it('--json sort schema_version 1 en tête, puis chaque terme, au schéma du contrat', () => {
    const r = run('--json');
    expect(r.status).toBe(0);
    const data = JSON.parse(r.stdout);
    expect(Object.keys(data)[0]).toBe('schema_version');
    expect(data.schema_version).toBe(1);
    expect(GlossaireShowSchema.safeParse(data).success).toBe(true);
    expect(data.termes.length).toBeGreaterThanOrEqual(77);
  });

  it('sans --json, rend la même liste en texte lisible', () => {
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^En clair : le glossaire compte \d+ termes/);
    expect(r.stdout).toContain('Lot (Scrum : Sprint Backlog) — garder');
  });

  it('refuse une option inconnue, code 2', () => {
    const r = run('--xml');
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/option inconnue : --xml/);
  });
});

describe('contracts/glossaire/v1 — schéma et exemple rangés', () => {
  it('sont ceux que le code produit (pnpm board:contract --write)', () => {
    const files = renderContractFiles();
    expect(stored(GLOSSAIRE_SCHEMA_FILE)).toBe(files[GLOSSAIRE_SCHEMA_FILE]);
    expect(stored(GLOSSAIRE_EXAMPLE_FILE)).toBe(files[GLOSSAIRE_EXAMPLE_FILE]);
  });

  it('l’exemple ouvre par schema_version 1 et respecte le schéma de zod', () => {
    const example = JSON.parse(stored(GLOSSAIRE_EXAMPLE_FILE));
    expect(Object.keys(example)[0]).toBe('schema_version');
    expect(example.schema_version).toBe(1);
    expect(GlossaireShowSchema.safeParse(example).success).toBe(true);
  });

  it('le schéma est tolérant : un champ ajouté ne le casse pas', () => {
    const schema = JSON.parse(stored(GLOSSAIRE_SCHEMA_FILE));
    expect(JSON.stringify(schema)).not.toContain('"additionalProperties":false');
    expect(schema.properties.schema_version.const).toBe(1);
  });
});
