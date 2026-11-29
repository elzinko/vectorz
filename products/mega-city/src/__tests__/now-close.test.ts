/**
 * `ezk now close` / `ezk now reopen` (fiche 20261126170000113).
 *
 * En clair : une alerte fermée disparaît de `ezk now --json` et ne revient pas tant qu'on ne la rouvre
 * pas ; la fermeture vit dans un fichier local hors de l'arbre git ; la commande refuse ce qui n'est
 * pas une alerte publiée, sans rien écrire.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_FERMEES, parseFermees, serializeFermees, withClosed, withoutClosed } from '../core/alertes-fermees.js';
import { alertKey } from '../core/now-contract.js';
import { makeContractFixture } from '../io/contract-files.js';
import { fermeesPath } from '../io/alertes-fermees.js';
import { runNowClose } from '../io/now-close.js';
import { nowShowData } from '../io/now-show.js';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');

let fixture: string;
beforeAll(() => {
  fixture = makeContractFixture();
});
afterAll(() => rmSync(fixture, { recursive: true, force: true }));
beforeEach(() => {
  const file = fermeesPath(fixture);
  if (file && existsSync(file)) rmSync(file);
});

const ids = (type: string): string[] => nowShowData(fixture).alertes.filter((a) => a.type === type).map((a) => a.id);
const git = (...args: string[]) => spawnSync('git', ['-C', fixture, ...args], { encoding: 'utf8' });

describe('le format (cœur pur)', () => {
  it('ferme une fois, rouvre, et reconnaît un fichier cassé', () => {
    const entry = { type: 'fiche-bloquee', id: '1', fermee: '2026-11-29' } as const;
    const once = withClosed(EMPTY_FERMEES, entry);
    expect(withClosed(once, entry)).toBe(once);
    expect(withoutClosed(once, 'fiche-bloquee', '1').fermees).toEqual([]);
    expect(parseFermees('{pas du json').ok).toBe(false);
    expect(parseFermees('{"schema_version":2,"fermees":[]}').ok).toBe(false);
    expect(alertKey('fiche-bloquee', '1')).not.toBe(alertKey('idee-a-groomer', '1'));
  });
});

describe('ezk now close / reopen — sur la fixture', () => {
  it('une alerte fermée n’est plus republiée, les autres restent, et rouvrir la ramène', () => {
    const before = ids('fiche-bloquee');
    expect(before).toEqual(['20990101000000003']);
    const others = nowShowData(fixture).alertes.length - 1;

    const closed = runNowClose('close', fixture, ['fiche-bloquee', '20990101000000003']);
    expect(closed).toMatchObject({ code: 0 });
    expect(closed.message).toMatch(/ezk now reopen fiche-bloquee 20990101000000003/);
    expect(ids('fiche-bloquee')).toEqual([]);
    expect(nowShowData(fixture).alertes).toHaveLength(others);

    expect(runNowClose('reopen', fixture, ['fiche-bloquee', '20990101000000003']).code).toBe(0);
    expect(ids('fiche-bloquee')).toEqual(before);
  });

  it('ferme une idée à groomer sans toucher aux autres alertes de la même famille', () => {
    const [first, ...rest] = ids('idee-a-groomer');
    expect(runNowClose('close', fixture, ['idee-a-groomer', first as string]).code).toBe(0);
    expect(ids('idee-a-groomer')).toEqual(rest);
  });

  it('ferme aussi une proposition de rétro, dont l’identifiant porte un « # »', () => {
    const id = 'docs/captures/2026-10-31-retro-premiere.md#2';
    expect(runNowClose('close', fixture, ['proposition-retro', id]).code).toBe(0);
    expect(ids('proposition-retro')).toEqual([]);
  });

  it('la fermeture survit : un nouveau processus (la commande) ne republie pas l’alerte', () => {
    runNowClose('close', fixture, ['version-a-poser', 'v1.5.0']);
    const r = spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'ezk-now.ts'), '--json', '--root', fixture], { encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    expect((JSON.parse(r.stdout) as { alertes: { id: string }[] }).alertes.map((a) => a.id)).not.toContain('v1.5.0');
  });

  it('le fichier est local : dans le dossier git commun, jamais dans l’arbre suivi', () => {
    runNowClose('close', fixture, ['version-a-poser', 'v1.5.0']);
    const file = fermeesPath(fixture) as string;
    expect(file.startsWith(join(realpathSync(fixture), '.git'))).toBe(true);
    expect(parseFermees(readFileSync(file, 'utf8')).ok).toBe(true);
    expect(git('status', '--porcelain').stdout).toBe('');
  });

  it('refuse sans rien écrire : type inconnu, alerte non publiée, fermeture d’une alerte fermée', () => {
    expect(runNowClose('close', fixture, ['inconnu', '1']).code).toBe(1);
    // Une demande de rétro ne se ferme pas : c'est un travail en attente, la commande le dit.
    const demande = runNowClose('close', fixture, ['retro-demandee', 'demande-1']);
    expect(demande.code).toBe(1);
    expect(demande.message).toContain('ne se ferme pas');
    expect(runNowClose('close', fixture, ['fiche-bloquee', '999']).code).toBe(1);
    expect(runNowClose('reopen', fixture, ['fiche-bloquee', '20990101000000003']).code).toBe(1);
    expect(runNowClose('close', fixture, ['fiche-bloquee']).code).toBe(2);
    expect(existsSync(fermeesPath(fixture) as string)).toBe(false);
    runNowClose('close', fixture, ['fiche-bloquee', '20990101000000003']);
    expect(runNowClose('close', fixture, ['fiche-bloquee', '20990101000000003'])).toMatchObject({ code: 0 });
  });

  it('un fichier de fermetures illisible est dit : aucune alerte masquée, la fermeture est refusée', () => {
    const file = fermeesPath(fixture) as string;
    runNowClose('close', fixture, ['version-a-poser', 'v1.5.0']);
    writeFileSync(file, '{cassé');
    const data = nowShowData(fixture);
    expect(data.alertes.map((a) => a.id)).toContain('v1.5.0');
    expect(data.non_mesure.join(' ')).toMatch(/Alertes fermées.*illisible/);
    expect(runNowClose('close', fixture, ['fiche-bloquee', '20990101000000003']).code).toBe(1);
    expect(readFileSync(file, 'utf8')).toBe('{cassé');
  });

  it('la trace : `fermees.total` compte les alertes masquées, la sortie texte le dit, et 0 ne dit rien', () => {
    const text = () => spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'ezk-now.ts'), '--root', fixture], { encoding: 'utf8' }).stdout;
    expect(nowShowData(fixture).fermees).toEqual({ total: 0 });
    expect(text()).not.toMatch(/alertes fermées/);
    runNowClose('close', fixture, ['version-a-poser', 'v1.5.0']);
    runNowClose('close', fixture, ['fiche-bloquee', '20990101000000003']);
    expect(nowShowData(fixture).fermees).toEqual({ total: 2 });
    expect(text()).toMatch(/alertes fermées : 2 \(pour en rouvrir une : ezk now reopen <type> <id>\)/);
    runNowClose('reopen', fixture, ['version-a-poser', 'v1.5.0']);
    expect(nowShowData(fixture).fermees).toEqual({ total: 1 });
  });

  it('une fermeture dont l’alerte a disparu d’elle-même ne compte pas', () => {
    const file = fermeesPath(fixture) as string;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, serializeFermees({ schema_version: 1, fermees: [{ type: 'fiche-bloquee', id: 'disparue', fermee: '2026-11-01' }] }));
    expect(nowShowData(fixture).fermees).toEqual({ total: 0 });
  });

  it('plusieurs fermetures lancées en même temps par de vrais processus : toutes sont gardées (10 répétitions)', async () => {
    const [, ...ideas] = ids('idee-a-groomer');
    const targets: Array<[string, string]> = [
      ['fiche-bloquee', '20990101000000003'],
      ['version-a-poser', 'v1.5.0'],
      ['proposition-retro', 'docs/captures/2026-10-31-retro-premiere.md#2'],
      ...ids('idee-a-groomer').map((id): [string, string] => ['idee-a-groomer', id]),
    ];
    expect(ideas.length).toBeGreaterThan(0);
    const file = fermeesPath(fixture) as string;
    for (let round = 0; round < 10; round++) {
      if (existsSync(file)) rmSync(file);
      const codes = await Promise.all(
        targets.map(
          ([type, id]) =>
            new Promise<number>((done) => {
              const child = spawn(process.execPath, [tsxCli, join(megaCity, 'bin', 'ezk-now-close.ts'), 'close', type, id, '--root', fixture]);
              child.on('close', (code) => done(code ?? -1));
            }),
        ),
      );
      expect(codes, `tour ${round}`).toEqual(targets.map(() => 0));
      const parsed = parseFermees(readFileSync(file, 'utf8'));
      expect(parsed.ok, `tour ${round}`).toBe(true);
      expect(parsed.ok && parsed.file.fermees.length, `tour ${round}`).toBe(targets.length);
      expect(existsSync(`${file}.lock`)).toBe(false);
    }
  });

  it('un verrou périmé (processus mort) est repris ; un dépôt sans .git est refusé proprement, sans trace', () => {
    const file = fermeesPath(fixture) as string;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(`${file}.lock`, '');
    const old = new Date(Date.now() - 60_000);
    utimesSync(`${file}.lock`, old, old);
    expect(runNowClose('close', fixture, ['version-a-poser', 'v1.5.0']).code).toBe(0);

    const bare = mkdtempSync(join(tmpdir(), 'sans-git-'));
    try {
      const outcome = runNowClose('close', bare, ['version-a-poser', 'v1.5.0']);
      expect(outcome.code).toBe(1);
      expect(outcome.message).toMatch(/^✗ .*n'est pas un dépôt git/);
      expect(outcome.message.split('\n')).toHaveLength(1);
    } finally {
      rmSync(bare, { recursive: true, force: true });
    }
  });

  it('la commande ezk passe par le routeur : ezk now close / reopen', () => {
    const ezk = (...args: string[]) =>
      spawnSync(process.execPath, [tsxCli, join(megaCity, 'bin', 'ezk.ts'), '--root', fixture, ...args], { encoding: 'utf8' });
    const closed = ezk('now', 'close', 'version-a-poser', 'v1.5.0');
    expect(closed.status, closed.stderr).toBe(0);
    expect(ids('version-a-poser')).toEqual([]);
    const reopened = ezk('now', 'reopen', 'version-a-poser', 'v1.5.0');
    expect(reopened.status, reopened.stderr).toBe(0);
    expect(ids('version-a-poser')).toEqual(['v1.5.0']);
    expect(ezk('now', 'close', 'version-a-poser', 'v9').status).toBe(1);
  });
});
