/**
 * `ezk config` — l'aide et les options inconnues (fiche 20261004083838781).
 *
 * Le bug : `ezk config --help` prenait `--help` pour un dossier de projet, lisait une config
 * absente et affichait un faux « GitHub tout ON » en code 0. On fige ici le bon comportement :
 * `--help`/`-h` → usage code 0 ; option inconnue → code 2 nommant l'option ; dossier absent de
 * l'ancienne forme → erreur, jamais le faux défaut ; `show`/`github` inchangés.
 *
 * Le VRAI bin, lancé comme `pnpm --dir products/mega-city` le lance : depuis mega-city, le dépôt
 * visé par `INIT_CWD` (un backlog jetable, github: false).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsx = createRequire(import.meta.url).resolve('tsx/cli');
let repo: string;

/** Le bin ezk-config, INIT_CWD = le dépôt jouet (comme le routeur résout le projet visé). */
function cfg(args: string[]) {
  const r = spawnSync(process.execPath, [tsx, join(megaCity, 'bin', 'ezk-config.ts'), ...args], {
    cwd: megaCity,
    encoding: 'utf8',
    env: { ...process.env, INIT_CWD: repo, EZK_ROOT: '' },
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), 'ezk-config-'));
  mkdirSync(join(repo, 'features'), { recursive: true });
  writeFileSync(join(repo, 'features', 'README.md'), '---\nbacklog_title: "Backlog jouet"\n---\n\n# Guide\n');
  mkdirSync(join(repo, '.vectorz'), { recursive: true });
  writeFileSync(join(repo, '.vectorz', 'config.yml'), 'github: false\n');
});
afterAll(() => rmSync(repo, { recursive: true, force: true }));


// Ces tests lancent de vrais sous-process (git, la commande ezk) : sous la charge de la gate complète,
// ils ont dépassé le délai par défaut de 5 s (fiche 20261104095412223). Délai large, comme
// backlog-show.test.ts.
vi.setConfig({ testTimeout: 60_000 });

describe('ezk config — aide et options (fiche 20261004083838781)', () => {
  it('--help affiche l’usage, code 0 (pas un faux statut « tout ON »)', () => {
    const r = cfg(['--help']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('usage : ezk');
    expect(r.out).not.toMatch(/ON\s+\(ouvrir une pull request\)/);
  });

  it('-h affiche l’usage, code 0', () => {
    const r = cfg(['-h']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('usage : ezk');
  });

  it('une option inconnue sort en 2 en la nommant', () => {
    const r = cfg(['--nimporte']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('--nimporte');
    expect(r.err).toMatch(/option inconnue/i);
  });

  it('un dossier absent (ancienne forme) sort en erreur, pas « tout ON »', () => {
    const r = cfg([join(tmpdir(), 'dossier-absent-ezk-config-xyz')]);
    expect(r.code).not.toBe(0);
    expect(r.err).toMatch(/introuvable/i);
  });

  it('show garde son comportement : statut du projet, code 0', () => {
    const r = cfg(['show']);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/github/i);
  });

  it('show dit la revue adverse : run par défaut, le plancher (fiche 20260830110131158)', () => {
    const r = cfg(['show']);
    expect(r.out).toMatch(/^review\.adverse\s+run\s/m);
    expect(r.out).not.toMatch(/review\.adverse\s+skip/);
  });

  it('show dit le menu de groom : menu par défaut, la sélection, ou l’erreur (fiche 20261009104401282)', () => {
    const config = join(repo, '.vectorz', 'config.yml');
    try {
      expect(cfg(['show']).out).toMatch(/^grooming\.techniques\s+menu\s/m);
      writeFileSync(config, 'github: false\ngrooming:\n  techniques:\n    avis-architecte: true\n');
      expect(cfg(['show']).out).toMatch(/^grooming\.techniques\s+avis-architecte\s/m);
      writeFileSync(config, 'github: false\ngrooming:\n  techniques:\n    archi: true\n');
      expect(cfg(['show']).out).toMatch(/^grooming\.techniques\s+ERREUR : .*« archi »/m);
    } finally {
      writeFileSync(config, 'github: false\n');
    }
  });

  it('show dit « skip » quand un humain pose le mode POC, et seulement avec la forme exacte', () => {
    const config = join(repo, '.vectorz', 'config.yml');
    try {
      writeFileSync(config, 'github: false\nreview:\n  adverse: skip\n');
      expect(cfg(['show']).out).toMatch(/^review\.adverse\s+skip\s+\(mode POC/m);
      writeFileSync(config, 'github: false\nreview:\n  adverse: Skip\n');
      expect(cfg(['show']).out).toMatch(/^review\.adverse\s+run\s/m);
    } finally {
      writeFileSync(config, 'github: false\n');
    }
  });
});

describe('ezk config show — les niveaux en français, les mêmes que le JSON (fiche 20261114131613503)', () => {
  it('le texte dit les niveaux et les efforts en français, jamais high / middle / low', () => {
    const r = cfg(['show']);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^Niveaux\b/m);
    expect(r.out).toMatch(/performant\s+claude-opus-4-8\s+élevé/);
    expect(r.out).toMatch(/standard\s+sonnet\s+moyen/);
    expect(r.out).toMatch(/économe\s+sonnet\s+faible/);
    expect(r.out).toMatch(/ezk-architect\s+performant\s+claude-opus-4-8\s+élevé\s+defaut/);
    expect(r.out).not.toMatch(/\b(high|middle|medium)\b/);
  });

  it('chaque libellé du texte est celui que le JSON publie', () => {
    const json = JSON.parse(cfg(['show', '--json']).out);
    const text = cfg(['show']).out;
    for (const n of json.niveaux) {
      expect(text).toContain(n.libelle);
      expect(text).toContain(n.effortLibelle);
    }
  });

  it('le texte dit la gate : ses passes avec leur origine, et la commande de tests', () => {
    const out = cfg(['show']).out;
    expect(out).toMatch(/^release\.gate\s+on\b/m);
    expect(out).toMatch(/dod-mecanique\s+defaut/);
    expect(out).toMatch(/^release\.tests\s+aucune\b/m);
  });
});

describe('ezk config integration — écrit la stratégie sans PR (fiche 20261114131613503)', () => {
  let alone: string;
  const file = (): string => join(alone, '.vectorz', 'config.yml');
  beforeEach(() => {
    alone = mkdtempSync(join(tmpdir(), 'ezk-config-integration-'));
    mkdirSync(join(alone, '.vectorz'), { recursive: true });
    writeFileSync(file(), '# mon projet\ngithub:\n  pr: false\nrelease:\n  tests: pnpm test\n');
  });
  afterEach(() => rmSync(alone, { recursive: true, force: true }));
  const run = (args: string[]) => {
    const r = spawnSync(process.execPath, [tsx, join(megaCity, 'bin', 'ezk-config.ts'), ...args], {
      cwd: megaCity,
      encoding: 'utf8',
      env: { ...process.env, INIT_CWD: alone, EZK_ROOT: '' },
    });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };

  it('écrit la clé sans toucher aux clés voisines ni aux commentaires, et le contrat la relit', () => {
    const r = run(['integration', 'push-ff']);
    expect(r.code, r.err).toBe(0);
    const text = readFileSync(file(), 'utf8');
    expect(text).toMatch(/^integration: push-ff$/m);
    expect(text).toContain('# mon projet');
    expect(text).toContain('pr: false');
    expect(text).toContain('tests: pnpm test');
    expect(JSON.parse(run(['show', '--json']).out).integration).toBe('push-ff');
  });

  it('la repasse en local-squash, et le fichier ne porte jamais deux fois la clé', () => {
    run(['integration', 'push-ff']);
    expect(run(['integration', 'local-squash']).code).toBe(0);
    const text = readFileSync(file(), 'utf8');
    expect(text.match(/^integration:/gm)).toHaveLength(1);
    expect(text).toMatch(/^integration: local-squash$/m);
  });

  it('crée le fichier de config d’un projet qui n’en a pas', () => {
    rmSync(file());
    expect(run(['integration', 'push-ff']).code).toBe(0);
    expect(readFileSync(file(), 'utf8')).toMatch(/^integration: push-ff$/m);
  });

  it('une stratégie inconnue est refusée en 2 AVANT d’écrire, en nommant les stratégies permises', () => {
    const before = readFileSync(file(), 'utf8');
    const r = run(['integration', 'rebase']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('« rebase »');
    expect(r.err).toContain('local-squash');
    expect(r.err).toContain('push-ff');
    expect(readFileSync(file(), 'utf8')).toBe(before);
  });

  it('sans stratégie, ou avec un mot en trop : refus en 2, rien d’écrit', () => {
    const before = readFileSync(file(), 'utf8');
    expect(run(['integration']).code).toBe(2);
    expect(run(['integration', 'push-ff', 'extra']).code).toBe(2);
    expect(readFileSync(file(), 'utf8')).toBe(before);
  });

  it('un YAML malformé est refusé sans être écrasé', () => {
    writeFileSync(file(), 'github: [\n');
    const r = run(['integration', 'push-ff']);
    expect(r.code).not.toBe(0);
    expect(readFileSync(file(), 'utf8')).toBe('github: [\n');
  });

  it('l’usage publie la commande', () => {
    expect(run(['--help']).out).toContain('ezk config integration local-squash|push-ff');
  });
});

describe('ezk config review|release|grooming — les réglages du process (fiche 20261130184136504)', () => {
  let alone: string;
  const file = (): string => join(alone, '.vectorz', 'config.yml');
  const SEED = '# mon projet\ngithub:\n  pr: false\nrelease:\n  tests: pnpm test\n';
  beforeEach(() => {
    alone = mkdtempSync(join(tmpdir(), 'ezk-config-process-'));
    mkdirSync(join(alone, '.vectorz'), { recursive: true });
    writeFileSync(file(), SEED);
  });
  afterEach(() => rmSync(alone, { recursive: true, force: true }));
  const run = (args: string[]) => {
    const r = spawnSync(process.execPath, [tsx, join(megaCity, 'bin', 'ezk-config.ts'), ...args], {
      cwd: megaCity,
      encoding: 'utf8',
      env: { ...process.env, INIT_CWD: alone, EZK_ROOT: '' },
    });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  const published = () => JSON.parse(run(['show', '--json']).out);

  it('review adverse skip : écrit la clé, garde le reste, et le contrat la relit ; run la retire', () => {
    expect(published().adverseReview).toBe('run');
    const r = run(['review', 'adverse', 'skip']);
    expect(r.code, r.err).toBe(0);
    const text = readFileSync(file(), 'utf8');
    expect(text).toMatch(/^review:\n {2}adverse: skip$/m);
    expect(text).toContain('# mon projet');
    expect(text).toContain('tests: pnpm test');
    expect(published().adverseReview).toBe('skip');
    expect(run(['review', 'adverse', 'run']).code).toBe(0);
    expect(readFileSync(file(), 'utf8')).toBe(SEED);
    expect(published().adverseReview).toBe('run');
  });

  it('release gate off : coupe la gate sans toucher release.tests ; on la rétablit', () => {
    expect(run(['release', 'gate', 'off']).code).toBe(0);
    expect(readFileSync(file(), 'utf8')).toMatch(/^ {2}gate: off$/m);
    expect(published().releaseGate.active).toBe(false);
    expect(published().releaseGate.tests).toBe('pnpm test');
    expect(run(['release', 'gate', 'on']).code).toBe(0);
    expect(readFileSync(file(), 'utf8')).toBe(SEED);
    expect(published().releaseGate.active).toBe(true);
  });

  it('grooming all|none : le contrat relit le mode choisi', () => {
    expect(run(['grooming', 'all']).code).toBe(0);
    expect(published().groomingTechniques.mode).toBe('all');
    expect(published().groomingTechniques.ids.length).toBeGreaterThan(0);
    expect(run(['grooming', 'none']).code).toBe(0);
    expect(published().groomingTechniques).toEqual({ mode: 'none', ids: [] });
    expect(readFileSync(file(), 'utf8')).toContain('# mon projet');
  });

  it('grooming remplace une sélection par technique et le dit, seulement dans ce cas', () => {
    writeFileSync(file(), 'grooming:\n  techniques:\n    avis-architecte: true\n');
    expect(run(['grooming', 'all']).out).toContain('La sélection par technique du fichier est remplacée par « all ».');
    expect(run(['grooming', 'none']).out).not.toContain('remplacée');
  });

  it('crée le fichier de config d’un projet qui n’en a pas', () => {
    rmSync(file());
    expect(run(['review', 'adverse', 'skip']).code).toBe(0);
    expect(readFileSync(file(), 'utf8')).toMatch(/adverse: skip/);
  });

  it('une valeur inconnue, manquante ou en trop : code 2, rien d’écrit', () => {
    const attempts = [
      ['review', 'adverse', 'maybe'],
      ['review', 'adverse'],
      ['review', 'adverse', 'skip', 'extra'],
      ['review', 'quality', 'skip'],
      ['review'],
      ['release', 'gate', 'maybe'],
      ['release', 'gate'],
      ['release', 'tests', 'on'],
      ['grooming', 'selection'],
      ['grooming'],
      ['grooming', 'all', 'extra'],
    ];
    for (const args of attempts) {
      const r = run(args);
      expect(r.code, args.join(' ')).toBe(2);
      expect(readFileSync(file(), 'utf8'), args.join(' ')).toBe(SEED);
    }
    expect(run(['review', 'adverse', 'maybe']).err).toContain('« maybe »');
  });

  it('un YAML malformé est refusé sans être écrasé', () => {
    writeFileSync(file(), 'github: [\n');
    for (const args of [['review', 'adverse', 'skip'], ['release', 'gate', 'off'], ['grooming', 'all']]) {
      expect(run(args).code, args.join(' ')).not.toBe(0);
      expect(readFileSync(file(), 'utf8')).toBe('github: [\n');
    }
  });

  it('l’usage publie les trois commandes et dit que skip et off affaiblissent un contrôle', () => {
    const out = run(['--help']).out;
    expect(out).toContain('ezk config review adverse run|skip');
    expect(out).toContain('ezk config release gate on|off');
    expect(out).toContain('ezk config grooming all|none');
    expect(out).toMatch(/AFFAIBLISSENT/);
    expect(out).toMatch(/réglages du PO/);
  });

  it('écrire skip ou off rappelle que le réglage affaiblit un contrôle', () => {
    expect(run(['review', 'adverse', 'skip']).out).toMatch(/affaiblit/);
    expect(run(['release', 'gate', 'off']).out).toMatch(/affaiblit/);
  });
});

describe('ezk config show --json — le contrat lu par mission control (ADR-086)', () => {
  it('show --json sort le contrat : le fichier lu et GitHub coupé', () => {
    const r = cfg(['show', '--json']);
    expect(r.code).toBe(0);
    const data = JSON.parse(r.out);
    expect(data.schema_version).toBe(2);
    expect(data.file).toBe('.vectorz/config.yml');
    expect(data.github).toEqual({ pr: false, ci: false, codexReview: false });
  });

  it('--json seul vaut show --json', () => {
    const r = cfg(['--json']);
    expect(r.code).toBe(0);
    expect(JSON.parse(r.out).schema_version).toBe(2);
  });

  it('une option inconnue après show sort en 2 en la nommant, jamais ignorée en silence', () => {
    const r = cfg(['show', '--nimporte']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('--nimporte');
  });

  it('un mot en trop après --json sort en 2 en nommant ce mot, pas --json', () => {
    const r = cfg(['--json', 'extra']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('« extra »');
    expect(r.err).not.toMatch(/option inconnue « --json »/);
  });
});
