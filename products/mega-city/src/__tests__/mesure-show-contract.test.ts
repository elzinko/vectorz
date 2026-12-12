/**
 * Le contrat de `ezk mesure show --json` (fiche 20261212140709207, ADR-086, ADR-091).
 *
 * En clair : la commande publie le dernier relevé tel quel, `schema_version` 1 en tête. Le schéma et
 * l'exemple rangés pour mission control sont ceux que le code produit, et l'exemple montre les six
 * verdicts, pour qu'un écran s'essaie sur chacun sans lancer `ezk`.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { MESURE_SHOW_SCHEMA_VERSION, MesureShowSchema } from '../core/mesure-contract.js';
import { releveVide } from '../core/mesure-releve.js';
import { VERDICTS } from '../core/verdict.js';
import { MESURE_SHOW_EXAMPLE_FILE, MESURE_SHOW_SCHEMA_FILE, renderContractFiles } from '../io/contract-files.js';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');
const stored = (rel: string): string => readFileSync(join(megaCity, rel), 'utf8');
const dossiers: string[] = [];
afterAll(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});

describe('ezk mesure show --json (le vrai processus)', () => {
  it('sans relevé, sort le relevé vide au schéma', () => {
    const root = mkdtempSync(join(tmpdir(), 'mesure-show-'));
    dossiers.push(root);
    const r = spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'ezk-mesure.ts'), 'show', '--json', '--root', root], { encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const data = JSON.parse(r.stdout);
    expect(Object.keys(data)[0]).toBe('schema_version');
    expect(data).toEqual(releveVide());
    expect(MesureShowSchema.safeParse(data).success).toBe(true);
  });
});

describe('contracts/mesure-show/v1 — schéma et exemple rangés', () => {
  it('sont ceux que le code produit (pnpm board:contract --write)', () => {
    const files = renderContractFiles();
    expect(stored(MESURE_SHOW_SCHEMA_FILE)).toBe(files[MESURE_SHOW_SCHEMA_FILE]);
    expect(stored(MESURE_SHOW_EXAMPLE_FILE)).toBe(files[MESURE_SHOW_EXAMPLE_FILE]);
    expect(MESURE_SHOW_SCHEMA_FILE).toBe('contracts/mesure-show/v1/schema.json');
  });

  it('l’exemple ouvre par schema_version, respecte le schéma strict et montre les six verdicts', () => {
    const example = JSON.parse(stored(MESURE_SHOW_EXAMPLE_FILE));
    expect(Object.keys(example)[0]).toBe('schema_version');
    expect(example.schema_version).toBe(MESURE_SHOW_SCHEMA_VERSION);
    expect(MesureShowSchema.safeParse(example).success).toBe(true);
    expect(MesureShowSchema.safeParse({ ...example, inconnu: 1 }).success).toBe(false);
    expect([...new Set(example.promesses.map((p: { verdict: string }) => p.verdict))].sort()).toEqual([...VERDICTS].sort());
  });

  it('l’exemple porte aussi une métrique sans donnée, une mesure à outiller et une capture illisible', () => {
    const example = JSON.parse(stored(MESURE_SHOW_EXAMPLE_FILE));
    expect(example.metriques.some((m: { sans_donnee: string | null }) => m.sans_donnee !== null)).toBe(true);
    expect(example.a_outiller.length).toBeGreaterThan(0);
    expect(example.captures_illisibles.length).toBeGreaterThan(0);
  });

  it('le schéma publié tolère un champ ajouté (règle du README des contrats)', () => {
    const schema = JSON.parse(stored(MESURE_SHOW_SCHEMA_FILE));
    expect(JSON.stringify(schema)).not.toContain('"additionalProperties":false');
  });
});
