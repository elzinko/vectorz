/**
 * Le contrat de `ezk dor show --json` (fiche 20261129163317180, ADR-086).
 *
 * En clair : la commande publie le socle, les ajouts du projet et le seuil de lot, `schema_version` 1 en
 * tête. Le schéma et l'exemple rangés pour les consommateurs sont ceux que le code produit, et l'exemple
 * respecte le schéma.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { DorShowSchema } from '../core/dor-show.js';
import { DOR_SHOW_EXAMPLE_FILE, DOR_SHOW_SCHEMA_FILE, renderContractFiles } from '../io/contract-files.js';

// Le lancement de tsx est lent sous la charge de la gate (même réglage que glossaire-contract.test.ts).
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');
const stored = (rel: string) => readFileSync(join(megaCity, rel), 'utf8');

describe('ezk dor show --json (le vrai processus)', () => {
  it('sort le contrat au schéma, sur le projet visé par --root', () => {
    const r = spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'ezk-dor.ts'), 'show', '--json', '--root', megaCity], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    const data = JSON.parse(r.stdout);
    expect(Object.keys(data)[0]).toBe('schema_version');
    expect(DorShowSchema.safeParse(data).success).toBe(true);
    expect(data.socle.length).toBeGreaterThanOrEqual(4);
  });
});

describe('contracts/dor-show/v1 — schéma et exemple rangés', () => {
  it('sont ceux que le code produit (pnpm board:contract --write)', () => {
    const files = renderContractFiles();
    expect(stored(DOR_SHOW_SCHEMA_FILE)).toBe(files[DOR_SHOW_SCHEMA_FILE]);
    expect(stored(DOR_SHOW_EXAMPLE_FILE)).toBe(files[DOR_SHOW_EXAMPLE_FILE]);
  });

  it('l’exemple ouvre par schema_version 1, respecte le schéma et porte un ajout et un seuil', () => {
    const example = JSON.parse(stored(DOR_SHOW_EXAMPLE_FILE));
    expect(Object.keys(example)[0]).toBe('schema_version');
    expect(example.schema_version).toBe(1);
    expect(DorShowSchema.safeParse(example).success).toBe(true);
    expect(example.fichier).toBe('.vectorz/dor.yml');
    expect(example.ajouts).toHaveLength(1);
    expect(example.seuil_de_lot).toBe(2);
  });

  it('le schéma est tolérant : un champ ajouté ne le casse pas', () => {
    const schema = JSON.parse(stored(DOR_SHOW_SCHEMA_FILE));
    expect(JSON.stringify(schema)).not.toContain('"additionalProperties":false');
    expect(schema.properties.schema_version.const).toBe(1);
  });
});
