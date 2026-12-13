/**
 * La route de lecture d'un fichier (fiche 20261128093846710) : GET /api/file/<projet>?path=…&base=…
 * Le gestionnaire est réel (la lecture gardée sur de vrais fichiers) : on vérifie ici que la route le
 * câble bien, avec ses codes HTTP. Les refus de confinement sont prouvés un à un dans
 * markdownFileReader.test.ts.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HttpServer } from '../infrastructure/HttpServer.js';
import { METRICS_DIR } from '../infrastructure/metricFileReader.js';
import { readTextFile } from '../infrastructure/textFileReader.js';

const PORT = 14272; // un port à lui : les autres tests du daemon prennent 14242 à 14271

function get(path: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: PORT,
        method: 'GET',
        path,
        agent: false,
        headers: { host: `127.0.0.1:${PORT}` },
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
    req.end();
  });
}

describe('GET /api/file/<projet>', () => {
  let server: HttpServer;
  let sandbox: string;

  beforeEach(async () => {
    sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-file-route-')));
    const project = join(sandbox, 'projet');
    const outside = join(sandbox, 'dehors');
    const method = join(sandbox, 'methode');
    mkdirSync(join(project, 'docs'), { recursive: true });
    mkdirSync(join(method, METRICS_DIR), { recursive: true });
    writeFileSync(join(method, METRICS_DIR, 'tuyau.yml'), 'id: tuyau\n');
    writeFileSync(join(project, 'config.yml'), 'token: secret\n');
    mkdirSync(outside);
    writeFileSync(join(project, 'docs', 'sprint.md'), '# Sprint\n');
    writeFileSync(join(outside, 'secret.md'), '# Secret\n');
    symlinkSync(join(outside, 'secret.md'), join(project, 'fuite.md'));
    server = new HttpServer();
    server.setFileHandler({
      read: (projet, path, base) =>
        projet === 'vectorz'
          ? readTextFile({ projectRoot: project, methodRoot: method }, { path, base })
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

  it('rend le texte d’un fichier Markdown du projet', async () => {
    const res = await get('/api/file/vectorz?path=docs%2Fsprint.md');
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toMatchObject({ name: 'sprint.md', text: '# Sprint\n' });
  });

  it('la déclaration YAML d’une métrique de la méthode : son texte, tel quel', async () => {
    const res = await get(
      `/api/file/vectorz?path=${encodeURIComponent(`${METRICS_DIR}/tuyau.yml`)}&base=methode`,
    );
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toMatchObject({ name: 'tuyau.yml', text: 'id: tuyau\n' });
  });

  it('un YAML du projet qui n’est pas une métrique : 403, sans le contenu', async () => {
    const res = await get('/api/file/vectorz?path=config.yml&base=projet');
    expect(res.status).toBe(403);
    expect(res.body).not.toContain('secret');
  });

  it('un lien symbolique qui pointe dehors : 403, sans le contenu', async () => {
    const res = await get('/api/file/vectorz?path=fuite.md');
    expect(res.status).toBe(403);
    expect(res.body).not.toContain('# Secret');
  });

  it('une remontée par « .. » encodée dans l’URL : 403', async () => {
    expect((await get('/api/file/vectorz?path=..%2Fdehors%2Fsecret.md')).status).toBe(403);
  });

  it('un projet inconnu : 404 avec sa raison', async () => {
    const res = await get('/api/file/inconnu?path=docs%2Fsprint.md');
    expect(res.status).toBe(404);
    expect(JSON.parse(res.body)).toMatchObject({ error: 'projet_inconnu' });
  });

  it('sans paramètre path : 400', async () => {
    expect((await get('/api/file/vectorz')).status).toBe(400);
  });

  it('un nom de projet qui cache un chemin : 404, jamais une lecture', async () => {
    expect((await get('/api/file/vectorz%2F..?path=docs%2Fsprint.md')).status).toBe(404);
    expect((await get('/api/file/?path=docs%2Fsprint.md')).status).toBe(404);
  });

  it('une écriture sur la route : refusée, rien n’est lu', async () => {
    const res = await new Promise<number>((resolve, reject) => {
      const req = request(
        {
          host: '127.0.0.1',
          port: PORT,
          method: 'DELETE',
          path: '/api/file/vectorz?path=docs%2Fsprint.md',
          agent: false,
          headers: { host: `127.0.0.1:${PORT}` },
        },
        (r) => resolve(r.statusCode ?? 0),
      );
      req.on('error', reject);
      req.end();
    });
    expect(res).not.toBe(200);
  });

  it('sans gestionnaire : 503', async () => {
    await server.stop();
    server = new HttpServer();
    await server.start(PORT);
    expect((await get('/api/file/vectorz?path=docs%2Fsprint.md')).status).toBe(503);
  });
});
