/**
 * `ezk review emit --verdict GO|NO-GO --relecteur <id>` (fiche 20261114131615719) : la vraie
 * commande écrit le verdict en tête du pack, refuse l'incohérence sans rien écrire, et n'écrase
 * aucune revue précédente.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 60_000 });

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');

let reviews: string;
beforeEach(() => {
  reviews = mkdtempSync(join(tmpdir(), 'review-emit-'));
});
afterEach(() => rmSync(reviews, { recursive: true, force: true }));

const BASE = [
  '--fiche', '20261114131615719', '--branch', 'feat/20261114131615719-essai', '--product', 'mega-city',
  '--method-name', 'ezk-sprint', '--method-version', 'essai', '--resume', 'essai', '--matrice', '-',
  '--a-tester', '-', '--provisioning', '-',
];

function emit(...args: string[]) {
  return spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'review-emit.ts'), ...BASE, '--reviews-root', reviews, ...args], {
    encoding: 'utf8',
    env: { ...process.env, EZK_ROOT: reviews },
  });
}

const packDir = () => join(reviews, '20261114131615719-essai');
const files = () => readdirSync(packDir()).filter((n) => n.endsWith('.md')).sort();

describe('ezk review emit --verdict', () => {
  it('un NO-GO écrit un pack avec verdict, relecteur, date et critères', () => {
    const criteres = JSON.stringify([{ n: 1, prouve: false, preuve: 'le test manque' }]);
    const r = emit('--status', 'changes-requested', '--verdict', 'NO-GO', '--relecteur', 'ezk-reviewer', '--criteres', criteres);
    expect(r.status).toBe(0);
    const head = readFileSync(join(packDir(), 'REVIEW.md'), 'utf8').split('---')[1];
    expect(head).toContain('schema: method-review@0.2');
    expect(head).toContain('verdict: NO-GO');
    expect(head).toContain('relecteur: "ezk-reviewer"');
    expect(head).toMatch(/date: "\d{4}-\d{2}-\d{2}"/);
    expect(head).toContain('    prouve: false\n    preuve: "le test manque"');
  });

  it('refuse approved avec NO-GO (et l’inverse) en code 1, sans rien écrire', () => {
    const wrong = emit('--status', 'approved', '--verdict', 'NO-GO', '--relecteur', 'ezk-reviewer');
    expect(wrong.status).toBe(1);
    expect(wrong.stderr).toContain('approved');
    expect(emit('--status', 'changes-requested', '--verdict', 'GO', '--relecteur', 'ezk-reviewer').status).toBe(1);
    expect(readdirSync(reviews)).toEqual([]);
  });

  it('refuse un verdict sans relecteur, et une option mal formée en code 2', () => {
    expect(emit('--status', 'approved', '--verdict', 'GO').status).toBe(1);
    expect(emit('--status', 'approved', '--verdict', 'PEUT-ETRE', '--relecteur', 'x').status).toBe(2);
    expect(emit('--status', 'approved', '--verdict', 'GO', '--relecteur', 'x', '--criteres', 'pas du json').status).toBe(2);
    expect(readdirSync(reviews)).toEqual([]);
  });

  it('deux lancements gardent deux entrées, et REVIEW.md reprend la dernière', () => {
    emit('--status', 'changes-requested', '--verdict', 'NO-GO', '--relecteur', 'ezk-reviewer');
    emit('--status', 'approved', '--verdict', 'GO', '--relecteur', 'ezk-reviewer');
    const entries = files().filter((n) => n !== 'REVIEW.md');
    expect(entries).toHaveLength(2);
    expect(entries.every((n) => /^REVIEW-ezk-reviewer-\d{8}-\d{6}(-2)?\.md$/.test(n))).toBe(true);
    expect(readFileSync(join(packDir(), 'REVIEW.md'), 'utf8')).toContain('verdict: GO');
  });
});
