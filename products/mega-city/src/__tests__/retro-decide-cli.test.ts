/**
 * `ezk retro decide` (fiche 20261130184137614) : la commande, sur un dépôt jetable.
 *
 * En clair : la décision du PO s'écrit sur la bonne proposition, le reste de la capture ne bouge pas, et la
 * capture écrite passe le contrôle des captures. Chaque refus sort en erreur sans rien écrire.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const mega = resolve(here, '..', '..');
const tsx = createRequire(import.meta.url).resolve('tsx/cli');

const NAME = '2026-11-30-retro-essai.md';
const CAPTURE = `---
type: retro
date: 2026-11-30
theme: "Un thème"
scope: "Un périmètre"
actions:
  - proposition: "Première, déjà tranchée"
    kind: feature
    status: ✅
    decision: "Retenue par le PO."
    date: 2026-11-28
  - proposition: "Deuxième, en attente"
    kind: action
    by: [dev]
    status: ⏳
---

**En clair :** le récit ne bouge pas.
`;

interface Run {
  code: number | null;
  out: string;
  err: string;
}

let root: string;
let file: string;

const bin = (script: string, ...args: string[]): Run => {
  const r = spawnSync(process.execPath, [tsx, join(mega, 'bin', script), '--root', root, ...args], { encoding: 'utf8', cwd: mega });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const decide = (...args: string[]): Run => bin('retro-decide.ts', ...args);
const read = (): string => readFileSync(file, 'utf8');

describe('ezk retro decide — la commande', { timeout: 30_000 }, () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'retro-decide-'));
    mkdirSync(join(root, 'docs', 'captures'), { recursive: true });
    file = join(root, 'docs', 'captures', NAME);
    writeFileSync(file, CAPTURE);
  });

  it('écrit la décision sur la proposition en attente, par le nom de la capture, et la capture reste valide', () => {
    const r = decide(NAME, '2', 'accept', '--decision', 'Retenue : fiche à créer.');
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/Proposition 2 ✅/);
    const day = /^ {4}date: (\d{4}-\d{2}-\d{2})$/m.exec(read().split('Deuxième')[1] ?? '')?.[1];
    expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(read()).toBe(
      CAPTURE.replace('    status: ⏳\n', `    status: ✅\n    decision: "Retenue : fiche à créer."\n    date: ${day}\n`),
    );
    const check = bin('retro-captures.ts', '--check', `docs/captures/${NAME}`, '--lens');
    expect(check.code, check.err).toBe(0);
  });

  it('laisse la promesse d’une proposition intacte, à l’octet près (fiche 20261212140709207)', () => {
    const promesse = [
      '    mesure: "Sur 5 clôtures, 0 lint rouge."',
      '    promesse:',
      '      metrique: formatage-json-compte-rendu',
      '      seuil: { max: 0 }',
      '      fenetre: { n: 5, horloge: clotures }',
      '      depart: { livraison: "20261209213344236" }',
      '      juge: sonde',
    ].join('\n');
    const avecPromesse = CAPTURE.replace('    by: [dev]\n    status: ⏳\n', `    by: [dev]\n${promesse}\n    status: ⏳\n`);
    expect(avecPromesse).not.toBe(CAPTURE);
    writeFileSync(file, avecPromesse);
    const r = decide(NAME, '2', 'accept', '--decision', 'Retenue.');
    expect(r.code, r.err).toBe(0);
    const apres = read();
    expect(apres).toContain(`${promesse}\n    status: ✅\n    decision: "Retenue."\n`);
    expect(apres.replace(/    status: ✅\n    decision: "Retenue\."\n    date: \d{4}-\d{2}-\d{2}\n/, '    status: ⏳\n')).toBe(avecPromesse);
  });

  it('accepte le chemin de la capture depuis le projet, et reject écrit ❌', () => {
    const r = decide(`docs/captures/${NAME}`, '2', 'reject', '--decision', 'Écartée.');
    expect(r.code).toBe(0);
    expect(read()).toContain('    status: ❌\n    decision: "Écartée."\n');
  });

  it('refuse une capture introuvable, sans rien écrire', () => {
    const r = decide('2026-01-01-retro-absente.md', '1', 'accept', '--decision', 'Oui.');
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/introuvable/);
    expect(read()).toBe(CAPTURE);
  });

  it('refuse un rang hors de la liste, sans rien écrire', () => {
    for (const rank of ['0', '3']) {
      const r = decide(NAME, rank, 'accept', '--decision', 'Oui.');
      expect(r.code, rank).toBe(1);
      expect(r.err).toMatch(/rang hors de la liste/);
    }
    expect(read()).toBe(CAPTURE);
  });

  it('refuse une proposition déjà tranchée, sans rien écrire ; --force la réécrit', () => {
    const refused = decide(NAME, '1', 'reject', '--decision', 'Non.');
    expect(refused.code).toBe(1);
    expect(refused.err).toMatch(/déjà tranchée/);
    expect(read()).toBe(CAPTURE);
    const forced = decide(NAME, '1', 'reject', '--decision', 'Non.', '--force');
    expect(forced.code).toBe(0);
    expect(read()).toContain('    status: ❌\n    decision: "Non."\n');
  });

  it('refuse une décision absente ou vide (usage, code 2), sans rien écrire', () => {
    expect(decide(NAME, '2', 'accept').code).toBe(2);
    expect(decide(NAME, '2', 'accept', '--decision').code).toBe(2);
    expect(decide(NAME, '2', 'accept', '--decision', '   ').code).toBe(2);
    expect(read()).toBe(CAPTURE);
  });

  it('refuse un verbe inconnu ou un rang qui n’est pas un nombre (usage, code 2), sans rien écrire', () => {
    expect(decide(NAME, '2', 'approve', '--decision', 'Oui.').code).toBe(2);
    expect(decide(NAME, 'deux', 'accept', '--decision', 'Oui.').code).toBe(2);
    expect(decide(NAME, '2').code).toBe(2);
    expect(read()).toBe(CAPTURE);
  });

  it('accepte --decision=<phrase>, même quand la phrase commence par --', () => {
    const r = decide(NAME, '2', 'accept', '--decision=-- retenue telle quelle');
    expect(r.code, r.err).toBe(0);
    expect(read()).toContain('    decision: "-- retenue telle quelle"\n');
    expect(decide(NAME, '1', 'accept', '--decision=', '--force').code).toBe(2);
  });

  it('--force sur une décision en bloc YAML : la capture se relit', () => {
    writeFileSync(file, CAPTURE.replace('decision: "Retenue par le PO."', 'decision: |\n      Retenue par le PO,\n      sur deux lignes.'));
    const r = decide(NAME, '1', 'reject', '--decision', 'Finalement non.', '--force');
    expect(r.code, r.err).toBe(0);
    const check = bin('retro-captures.ts', '--check', `docs/captures/${NAME}`);
    expect(check.code, check.err).toBe(0);
  });

  describe('la cible reste dans le dossier des captures', () => {
    const outside = (): string => {
      const other = mkdtempSync(join(tmpdir(), 'retro-decide-out-'));
      const path = join(other, NAME);
      writeFileSync(path, CAPTURE);
      return path;
    };

    it('refuse ../, un chemin absolu hors du dossier et un fichier du projet hors du dossier, sans rien écrire', () => {
      const away = outside();
      writeFileSync(join(root, 'README.md'), CAPTURE);
      for (const target of [`../${NAME}`, join('docs', 'captures', '..', '..', 'README.md'), away, 'README.md']) {
        const r = decide(target, '2', 'accept', '--decision', 'Oui.');
        expect(r.code, target).toBe(1);
        expect(r.err, target).toMatch(/dossier des captures|introuvable/);
      }
      expect(readFileSync(away, 'utf8')).toBe(CAPTURE);
      expect(readFileSync(join(root, 'README.md'), 'utf8')).toBe(CAPTURE);
      expect(read()).toBe(CAPTURE);
    });

    it('refuse un lien symbolique du dossier qui sort du dossier', () => {
      const away = outside();
      symlinkSync(away, join(root, 'docs', 'captures', '2026-11-30-retro-lien.md'));
      const r = decide('2026-11-30-retro-lien.md', '2', 'accept', '--decision', 'Oui.');
      expect(r.code).toBe(1);
      expect(r.err).toMatch(/dossier des captures/);
      expect(readFileSync(away, 'utf8')).toBe(CAPTURE);
    });

    it('refuse un fichier mal nommé, même dans le bon dossier', () => {
      const bad = join(root, 'docs', 'captures', 'notes.md');
      writeFileSync(bad, CAPTURE);
      const r = decide('notes.md', '2', 'accept', '--decision', 'Oui.');
      expect(r.code).toBe(1);
      expect(r.err).toMatch(/pas une capture de rétro/);
      expect(readFileSync(bad, 'utf8')).toBe(CAPTURE);
    });
  });

  it('l’aide dit que seul le PO tranche et qu’aucun agent ne la lance seul', () => {
    const r = decide('--help');
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/SEUL LE PO TRANCHE/);
    expect(r.out).toMatch(/aucun agent/);
  });
});
