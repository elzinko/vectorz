/**
 * Fermer une alerte de la cloche depuis mission control (fiche 20261126170000113). Mission control
 * n'écrit jamais le fichier : il lance `ezk now close` (ADR-086). Les tests injectent un faux lanceur
 * et vérifient les arguments exacts, les refus (rien n'est lancé) et la relecture des alertes.
 */
import { describe, expect, it, vi } from 'vitest';
import { closeAlertThroughEzk } from './alertCloser.js';
import type { EzkExecRunner } from './ezkExec.js';

const projects = () => [
  { name: 'vectorz', root: '/repos/vectorz' },
  { name: 'muti', root: '/repos/muti' },
];

function deps(result: { code: number; stdout?: string; stderr?: string }) {
  const run = vi.fn<EzkExecRunner>(async () => ({ stdout: '', stderr: '', ...result }));
  const onWritten = vi.fn();
  return { run, onWritten, deps: { projects, run, onWritten } };
}

describe('closeAlertThroughEzk — la fermeture passe par la méthode', () => {
  it('lance `ezk --root <dossier du projet> now close <type> <id>`, puis fait relire les alertes', async () => {
    const d = deps({ code: 0 });
    const res = await closeAlertThroughEzk(
      { projet: 'vectorz', type: 'fiche-bloquee', id: '20261008182705779' },
      d.deps,
    );
    expect(res).toEqual({
      status: 200,
      body: { ok: true, type: 'fiche-bloquee', id: '20261008182705779' },
    });
    expect(d.run).toHaveBeenCalledWith([
      '--root',
      '/repos/vectorz',
      'now',
      'close',
      'fiche-bloquee',
      '20261008182705779',
    ]);
    expect(d.onWritten).toHaveBeenCalledWith('/repos/vectorz');
  });

  it('une version et une proposition de rétro (`<capture>#<rang>`) se ferment aussi', async () => {
    const d = deps({ code: 0 });
    await closeAlertThroughEzk({ projet: 'muti', type: 'version-a-poser', id: 'v1.5.0' }, d.deps);
    await closeAlertThroughEzk(
      { projet: 'muti', type: 'proposition-retro', id: 'docs/captures/2026-11-28-retro-x.md#2' },
      d.deps,
    );
    expect(d.run.mock.calls.map((c) => c[0].slice(-2))).toEqual([
      ['version-a-poser', 'v1.5.0'],
      ['proposition-retro', 'docs/captures/2026-11-28-retro-x.md#2'],
    ]);
  });

  it('une promesse ratée ou à juger (`<capture>#<rang>`, fiche 20261212140709423) se ferme aussi', async () => {
    const d = deps({ code: 0 });
    const id = 'docs/captures/2026-12-09-retro-run-process-et-regles.md#1';
    await closeAlertThroughEzk({ projet: 'vectorz', type: 'promesse-ratee', id }, d.deps);
    await closeAlertThroughEzk({ projet: 'vectorz', type: 'promesse-a-juger', id }, d.deps);
    expect(d.run.mock.calls.map((c) => c[0].slice(-2))).toEqual([
      ['promesse-ratee', id],
      ['promesse-a-juger', id],
    ]);
  });

  it('les identifiants que publie la méthode (fiche 20261129175151232) passent : version depuis une étiquette, sprint, proposition', async () => {
    const d = deps({ code: 0 });
    const ids = [
      ['version-a-poser', 'depuis-v0.23.0'],
      ['sprint-sans-retro', 'mission-control-se-lit-comme-la-maquette-une-seu'],
      [
        'proposition-retro',
        'docs/captures/2026-11-24-retro-run-interface-mission-control-process.md#5',
      ],
    ] as const;
    for (const [type, id] of ids) {
      const res = await closeAlertThroughEzk({ projet: 'vectorz', type, id }, d.deps);
      expect(res.status, `${type} ${id}`).toBe(200);
    }
    expect(d.run.mock.calls.map((c) => c[0].slice(-2))).toEqual(
      ids.map(([type, id]) => [type, id]),
    );
  });

  it('le dossier vient du registre, par le nom du projet : jamais un chemin de la requête', async () => {
    const d = deps({ code: 0 });
    const res = await closeAlertThroughEzk(
      { projet: '/etc', type: 'fiche-bloquee', id: '1' },
      d.deps,
    );
    expect(res.status).toBe(404);
    expect(d.run).not.toHaveBeenCalled();
  });

  it.each([
    ['un identifiant avec un point-virgule', 'fiche-bloquee', '1; rm -rf /'],
    ['un identifiant qui remonte (..)', 'fiche-bloquee', '../../etc/passwd'],
    ['un identifiant qui ressemble à une option', 'fiche-bloquee', '--root'],
    ['un identifiant avec un retour de ligne', 'fiche-bloquee', '1\n2'],
    ['un identifiant vide', 'fiche-bloquee', ''],
    ['une demande de rétro, qui ne se ferme pas', 'retro-demandee', 'demande-1'],
    ['un identifiant trop long', 'fiche-bloquee', 'a'.repeat(121)],
    ['une proposition de rétro sans rang', 'proposition-retro', 'docs/captures/x.md'],
    ['une proposition de rétro au chemin qui remonte', 'proposition-retro', '../x.md#1'],
    ['une proposition de rétro au rang piégé', 'proposition-retro', 'docs/x.md#1;ls'],
    ['un « # » hors d’une proposition de rétro', 'fiche-bloquee', 'docs/x.md#1'],
    ['une promesse sans rang', 'promesse-ratee', 'docs/captures/x.md'],
    ['une promesse au chemin qui remonte', 'promesse-a-juger', '../x.md#1'],
  ])('refuse en 400, sans rien lancer : %s', async (_what, type, id) => {
    const d = deps({ code: 0 });
    const res = await closeAlertThroughEzk({ projet: 'vectorz', type, id }, d.deps);
    expect(res.status).toBe(400);
    expect(d.run).not.toHaveBeenCalled();
    expect(d.onWritten).not.toHaveBeenCalled();
  });

  it.each([
    ['un type inconnu', { projet: 'vectorz', type: 'rm', id: '1' }],
    ['un type absent', { projet: 'vectorz', id: '1' }],
    ['un id absent', { projet: 'vectorz', type: 'fiche-bloquee' }],
    ['un id qui n’est pas du texte', { projet: 'vectorz', type: 'fiche-bloquee', id: 1 }],
    ['un projet absent', { type: 'fiche-bloquee', id: '1' }],
    ['un corps qui n’est pas un objet', 'oups'],
    ['un tableau', []],
    ['rien', null],
  ])('refuse en 400, sans rien lancer : %s', async (_what, body) => {
    const d = deps({ code: 0 });
    expect((await closeAlertThroughEzk(body, d.deps)).status).toBe(400);
    expect(d.run).not.toHaveBeenCalled();
  });

  it('un refus de la méthode (code 1) devient un 400 qui dit pourquoi, sans relire les alertes', async () => {
    const d = deps({
      code: 1,
      stderr:
        "ezk : dépôt visé : /repos/vectorz\nrefusé : fiche-bloquee 9 n'est pas une alerte publiée",
    });
    const res = await closeAlertThroughEzk(
      { projet: 'vectorz', type: 'fiche-bloquee', id: '9' },
      d.deps,
    );
    expect(res).toEqual({
      status: 400,
      body: { ok: false, error: "refusé : fiche-bloquee 9 n'est pas une alerte publiée" },
    });
    expect(d.onWritten).not.toHaveBeenCalled();
  });

  it('un autre échec (code 127, ezk introuvable) devient un 502', async () => {
    const d = deps({ code: 127, stderr: 'spawn ezk ENOENT' });
    const res = await closeAlertThroughEzk(
      { projet: 'vectorz', type: 'fiche-bloquee', id: '9' },
      d.deps,
    );
    expect(res.status).toBe(502);
    expect(d.onWritten).not.toHaveBeenCalled();
  });
});
