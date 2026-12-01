/**
 * La route d'une image de preuve d'écran (fiche 20261129163317060) : GET /api/image/<projet>?path=…
 * Le gestionnaire est réel (la lecture gardée sur de vrais fichiers) : on vérifie ici que la route le câble
 * bien, avec ses codes HTTP et ses en-têtes. Les refus de confinement sont prouvés un à un dans
 * imageFileReader.test.ts ; ici on les rejoue par l'URL, encodages compris.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HttpServer } from '../infrastructure/HttpServer.js';
import { readImageFile } from '../infrastructure/imageFileReader.js';

const PORT = 14340; // un port à lui : 14340 à 14349 sont à cette fiche
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('pixels'),
]);

interface Reply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
}

function send(method: string, path: string): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: PORT,
        method,
        path,
        agent: false,
        headers: { host: `127.0.0.1:${PORT}` },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
          }),
        );
      },
    );
    req.on('error', reject);
    req.end();
  });
}

describe('GET /api/image/<projet>', () => {
  let server: HttpServer;
  let sandbox: string;

  beforeEach(async () => {
    sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-image-route-')));
    const project = join(sandbox, 'projet');
    const outside = join(sandbox, 'dehors');
    mkdirSync(join(project, 'docs'), { recursive: true });
    mkdirSync(outside);
    writeFileSync(join(project, 'docs', 'avant.png'), PNG);
    writeFileSync(join(project, 'docs', 'note.md'), '# Note\n');
    writeFileSync(join(outside, 'secret.png'), PNG);
    symlinkSync(join(outside, 'secret.png'), join(project, 'fuite.png'));
    server = new HttpServer();
    server.setImageHandler({
      read: (projet, path) =>
        projet === 'vectorz'
          ? readImageFile({ projectRoot: project }, { path })
          : Promise.resolve({
              status: 404,
              body: { error: 'projet_inconnu', message: `projet inconnu : ${projet}` },
            }),
    });
    await server.start(PORT);
  });

  afterEach(async () => {
    await server.stop();
    rmSync(sandbox, { recursive: true, force: true });
  });

  it('sert les octets de l’image, avec un type fixé par l’extension et sans reniflage', async () => {
    const res = await send('GET', '/api/image/vectorz?path=docs%2Favant.png');
    expect(res.status).toBe(200);
    expect(res.body.equals(PNG)).toBe(true);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-length']).toBe(String(PNG.length));
  });

  it('un refus rend du JSON avec sa raison, jamais une image', async () => {
    const res = await send('GET', '/api/image/vectorz?path=..%2Fdehors%2Fsecret.png');
    expect(res.status).toBe(403);
    expect(res.headers['content-type']).toContain('application/json');
    expect(JSON.parse(res.body.toString())).toMatchObject({ error: 'hors_racine' });
  });

  it('un chemin hors du projet est refusé sous toutes ses écritures', async () => {
    for (const path of [
      '..%2Fdehors%2Fsecret.png',
      '%2e%2e%2Fdehors%2Fsecret.png',
      '%252e%252e%252Fdehors%252Fsecret.png',
      encodeURIComponent(join(sandbox, 'dehors', 'secret.png')),
      'fuite.png',
      'docs%2F..%2F..%2Fdehors%2Fsecret.png',
    ]) {
      const res = await send('GET', `/api/image/vectorz?path=${path}`);
      expect([403, 404], path).toContain(res.status);
      expect(res.body.equals(PNG), path).toBe(false);
    }
  });

  it('une extension qui n’est pas une image : 415', async () => {
    expect((await send('GET', '/api/image/vectorz?path=docs%2Fnote.md')).status).toBe(415);
  });

  it('sans paramètre path : 400 ; projet inconnu : 404', async () => {
    expect((await send('GET', '/api/image/vectorz')).status).toBe(400);
    expect((await send('GET', '/api/image/inconnu?path=docs%2Favant.png')).status).toBe(404);
  });

  it('un nom de projet qui cache un chemin : 404, jamais une lecture', async () => {
    expect((await send('GET', '/api/image/vectorz%2F..?path=docs%2Favant.png')).status).toBe(404);
    expect((await send('GET', '/api/image/?path=docs%2Favant.png')).status).toBe(404);
  });

  it('une écriture sur la route : refusée, rien n’est lu', async () => {
    for (const method of ['POST', 'PUT', 'DELETE']) {
      expect(
        (await send(method, '/api/image/vectorz?path=docs%2Favant.png')).status,
        method,
      ).not.toBe(200);
    }
  });
});
