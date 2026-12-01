/**
 * La route de fermeture d'une alerte (fiche 20261126170000113) : `POST /api/now/close`. Preuve de
 * bout en bout, avec le VRAI lanceur de la méthode (`execEzkRunner`) et un `execFile` espionné : le
 * seul processus lancé est `ezk`, sans shell, avec une liste d'arguments ; une requête refusée ne
 * lance rien.
 */
import { request } from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const execFileSpy = vi.hoisted(() => vi.fn());
vi.mock('node:child_process', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:child_process')>()),
  execFile: execFileSpy,
}));

import { closeAlertThroughEzk } from '../../board/alertCloser.js';
import { execEzkRunner } from '../../board/ezkExec.js';
import { HttpServer } from '../infrastructure/HttpServer.js';

const PORT = 14300; // un port à lui : 14300 à 14309 sont à cette fiche

function post(
  headers: Record<string, string>,
  body: string,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: PORT,
        method: 'POST',
        path: '/api/now/close',
        agent: false,
        headers: { host: `127.0.0.1:${PORT}`, ...headers },
      },
      (res) => {
        let text = '';
        res.on('data', (c) => {
          text += c;
        });
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body: text }));
      },
    );
    req.on('error', reject);
    req.end(body);
  });
}

const JSON_HEADERS = { 'content-type': 'application/json' };
const onWritten = vi.fn();

describe('POST /api/now/close — seul `ezk` est lancé', () => {
  let server: HttpServer;

  beforeEach(async () => {
    vi.clearAllMocks();
    execFileSpy.mockImplementation((_file, _args, _options, done) => done(null, '', ''));
    server = new HttpServer();
    const run = execEzkRunner(['ezk']);
    server.setAlertCloseHandler({
      execute: (body) =>
        closeAlertThroughEzk(body, {
          projects: () => [{ name: 'vectorz', root: '/repos/vectorz' }],
          run,
          onWritten,
        }),
    });
    await server.start(PORT);
  });
  afterEach(async () => {
    await server.stop();
  });

  it('une fermeture valide lance UN processus : `ezk`, sans shell, arguments en liste', async () => {
    const res = await post(
      JSON_HEADERS,
      JSON.stringify({ projet: 'vectorz', type: 'fiche-bloquee', id: '20261008182705779' }),
    );
    expect(res.status).toBe(200);
    expect(execFileSpy).toHaveBeenCalledTimes(1);
    const [file, args, options] = execFileSpy.mock.calls[0] as [
      string,
      string[],
      Record<string, unknown>,
    ];
    expect(file).toBe('ezk');
    expect(args).toEqual([
      '--root',
      '/repos/vectorz',
      'now',
      'close',
      'fiche-bloquee',
      '20261008182705779',
    ]);
    expect(options.shell).toBeUndefined();
    expect(onWritten).toHaveBeenCalledWith('/repos/vectorz');
  });

  it.each([
    [
      'un identifiant à injection',
      { projet: 'vectorz', type: 'fiche-bloquee', id: '1; touch /tmp/x' },
    ],
    [
      'une substitution de commande',
      { projet: 'vectorz', type: 'fiche-bloquee', id: '$(touch /tmp/x)' },
    ],
    ['un type piégé', { projet: 'vectorz', type: 'fiche-bloquee --root /', id: '1' }],
    [
      'un chemin à la place du projet',
      { projet: '/repos/vectorz', type: 'fiche-bloquee', id: '1' },
    ],
  ])('%s : refusé, aucun processus lancé', async (_what, body) => {
    const res = await post(JSON_HEADERS, JSON.stringify(body));
    expect([400, 404]).toContain(res.status);
    expect(execFileSpy).not.toHaveBeenCalled();
  });

  it('une requête d’un autre site, ou qui n’est pas du JSON, est refusée par la garde : aucun processus lancé', async () => {
    const body = JSON.stringify({ projet: 'vectorz', type: 'fiche-bloquee', id: '1' });
    expect((await post({ ...JSON_HEADERS, origin: 'https://exemple.test' }, body)).status).toBe(
      403,
    );
    expect((await post({ 'content-type': 'text/plain' }, body)).status).toBe(415);
    expect(execFileSpy).not.toHaveBeenCalled();
  });

  it('503 si la fermeture n’est pas branchée', async () => {
    await server.stop();
    server = new HttpServer();
    await server.start(PORT);
    const res = await post(
      JSON_HEADERS,
      JSON.stringify({ projet: 'vectorz', type: 'fiche-bloquee', id: '1' }),
    );
    expect(res.status).toBe(503);
    expect(execFileSpy).not.toHaveBeenCalled();
  });
});
