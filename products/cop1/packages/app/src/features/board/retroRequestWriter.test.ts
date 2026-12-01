/**
 * La rétro demandée depuis mission control (fiche 20261114131617010). Mission control ne lance jamais la
 * rétro : il dépose une demande par la commande de la méthode (`ezk retro note … --type demande`), sans
 * shell, après avoir contrôlé chaque slug. Les tests injectent un faux lanceur, sauf le dernier qui prouve
 * que seul `ezk` est lancé.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EzkExecRunner } from './ezkExec.js';

const exec = vi.hoisted(() => ({
  calls: [] as Array<{ program: string; args: string[]; options: Record<string, unknown> }>,
}));
vi.mock('node:child_process', () => ({
  execFile: (
    program: string,
    args: string[],
    options: Record<string, unknown>,
    done: (error: Error | null, stdout: string, stderr: string) => void,
  ) => {
    exec.calls.push({ program, args, options });
    done(null, '/repos/vectorz/.git/ezk/retro-notes/20261105100000000-retro-demandee-a.md\n', '');
  },
}));

import { execEzkRunner } from './ezkExec.js';
import { requestRetroThroughEzk } from './retroRequestWriter.js';

const projects = () => [
  { name: 'vectorz', root: '/repos/vectorz' },
  { name: 'muti', root: '/repos/muti' },
];

function deps(result: { code: number; stdout?: string; stderr?: string }) {
  const run = vi.fn<EzkExecRunner>(async () => ({ stdout: '', stderr: '', ...result }));
  const onWritten = vi.fn();
  return { run, onWritten, deps: { projects, run, onWritten } };
}

beforeEach(() => {
  exec.calls.length = 0;
});

describe('requestRetroThroughEzk — la demande passe par la méthode', () => {
  it('lance `ezk --root <dossier du projet> retro note "Rétro demandée : a, b" --type demande a b`, puis fait relire les alertes', async () => {
    const d = deps({
      code: 0,
      stdout: '/repos/vectorz/.git/ezk/retro-notes/20261105100000000-retro-demandee-a-b.md\n',
    });
    const res = await requestRetroThroughEzk({ projet: 'vectorz', sprints: ['a', 'b'] }, d.deps);
    expect(d.run).toHaveBeenCalledTimes(1);
    expect(d.run).toHaveBeenCalledWith([
      '--root',
      '/repos/vectorz',
      'retro',
      'note',
      'Rétro demandée : a, b',
      '--type',
      'demande',
      'a',
      'b',
    ]);
    expect(res).toEqual({
      status: 200,
      body: { ok: true, sprints: ['a', 'b'], note: '20261105100000000-retro-demandee-a-b.md' },
    });
    expect(d.onWritten).toHaveBeenCalledWith('/repos/vectorz');
  });

  it('lance la ligne que la fenêtre « Lancer une rétro » montre avant le clic (même ligne en dur dans RetroDemande.test.tsx)', async () => {
    const SHOWN_BY_THE_SCREEN = 'ezk retro note "Rétro demandée : a, b" --type demande a b';
    const d = deps({ code: 0 });
    await requestRetroThroughEzk({ projet: 'vectorz', sprints: ['a', 'b'] }, d.deps);
    const [, , ...args] = d.run.mock.calls[0]?.[0] ?? [];
    // Les arguments qui contiennent une espace s'écrivent entre guillemets, comme à l'écran.
    const line = ['ezk', ...args.map((a: string) => (/\s/.test(a) ? `"${a}"` : a))].join(' ');
    expect(line).toBe(SHOWN_BY_THE_SCREEN);
  });

  it('le dossier vient du registre, par le nom du projet : jamais un chemin de la requête', async () => {
    const d = deps({ code: 0 });
    const res = await requestRetroThroughEzk({ projet: '/etc', sprints: ['a'] }, d.deps);
    expect(res.status).toBe(404);
    expect(d.run).not.toHaveBeenCalled();
  });

  it('un même sprint coché deux fois n’est demandé qu’une fois', async () => {
    const d = deps({ code: 0 });
    await requestRetroThroughEzk({ projet: 'muti', sprints: ['a', 'a', 'b'] }, d.deps);
    expect(d.run).toHaveBeenCalledWith([
      '--root',
      '/repos/muti',
      'retro',
      'note',
      'Rétro demandée : a, b',
      '--type',
      'demande',
      'a',
      'b',
    ]);
  });
});

describe('requestRetroThroughEzk — refuse avant de lancer quoi que ce soit', () => {
  const invalid: Array<[string, unknown]> = [
    ['un corps qui n’est pas un objet', 'a'],
    ['un projet absent', { sprints: ['a'] }],
    ['aucun sprint', { projet: 'vectorz', sprints: [] }],
    ['des sprints qui ne sont pas une liste', { projet: 'vectorz', sprints: 'a' }],
    ['un sprint qui n’est pas un texte', { projet: 'vectorz', sprints: [1] }],
    ['un slug qui remonte un dossier', { projet: 'vectorz', sprints: ['../x'] }],
    ['un slug qui est une option', { projet: 'vectorz', sprints: ['--type'] }],
    ['un slug avec une barre', { projet: 'vectorz', sprints: ['a/b'] }],
    ['un slug avec une majuscule', { projet: 'vectorz', sprints: ['A'] }],
    ['un slug avec un espace', { projet: 'vectorz', sprints: ['a b'] }],
    ['un slug avec un point-virgule', { projet: 'vectorz', sprints: ['a;ls'] }],
    ['un slug vide', { projet: 'vectorz', sprints: [''] }],
    [
      'trop de sprints',
      { projet: 'vectorz', sprints: Array.from({ length: 51 }, (_, i) => `s${i}`) },
    ],
  ];
  for (const [cas, body] of invalid) {
    it(`${cas} → 400, la commande n’est pas lancée`, async () => {
      const d = deps({ code: 0 });
      const res = await requestRetroThroughEzk(body, d.deps);
      expect(res.status).toBe(400);
      expect(d.run).not.toHaveBeenCalled();
      expect(d.onWritten).not.toHaveBeenCalled();
    });
  }
});

describe('requestRetroThroughEzk — rend la réponse de la méthode', () => {
  it('un sprint déjà relu : la commande refuse (code 1), 400 avec son message, alertes non relues', async () => {
    const d = deps({
      code: 1,
      stderr:
        'ezk : dépôt visé : /repos/vectorz\nsprint déjà relu : « a » est cité par docs/captures/2026-11-04-retro-x.md (relecture volontaire : --relire)\n✗ demande refusée — rien écrit.\n',
    });
    const res = await requestRetroThroughEzk({ projet: 'vectorz', sprints: ['a'] }, d.deps);
    expect(res).toEqual({
      status: 400,
      body: {
        ok: false,
        error:
          'sprint déjà relu : « a » est cité par docs/captures/2026-11-04-retro-x.md (relecture volontaire : --relire)',
      },
    });
    expect(d.onWritten).not.toHaveBeenCalled();
  });

  it('une panne d’ezk (code 127) rend 502', async () => {
    const d = deps({ code: 127, stderr: 'spawn ezk ENOENT' });
    const res = await requestRetroThroughEzk({ projet: 'vectorz', sprints: ['a'] }, d.deps);
    expect(res.status).toBe(502);
  });
});

describe('mission control ne lance aucun processus autre que ezk', () => {
  it('avec le vrai lanceur : un seul execFile, le programme `ezk`, des arguments en liste, sans shell', async () => {
    const run = execEzkRunner(['ezk']);
    const res = await requestRetroThroughEzk(
      { projet: 'vectorz', sprints: ['a'] },
      { projects, run, onWritten: () => undefined },
    );
    expect(res.status).toBe(200);
    expect(exec.calls).toHaveLength(1);
    expect(exec.calls[0]?.program).toBe('ezk');
    expect(exec.calls[0]?.args).toEqual([
      '--root',
      '/repos/vectorz',
      'retro',
      'note',
      'Rétro demandée : a',
      '--type',
      'demande',
      'a',
    ]);
    expect(exec.calls[0]?.options.shell).toBeUndefined();
  });

  it('le module n’importe aucune API de processus et ne nomme aucune session Claude', () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), 'retroRequestWriter.ts'),
      'utf8',
    );
    expect(source).not.toMatch(/child_process|spawn|exec(File|Sync)?\(|claude/i);
  });
});
