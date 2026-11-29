/**
 * La route du glossaire (fiche 20261129144920465) : GET /api/glossaire/<projet> rend ce que le daemon
 * a en mémoire, sans attendre `ezk`. Un chemin d'une autre forme rend 404 ; sans gestionnaire, 503.
 */
import { request } from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HttpServer } from '../infrastructure/HttpServer.js';

const PORT = 14310;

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

describe('GET /api/glossaire/<projet>', () => {
  let server: HttpServer;
  beforeEach(() => {
    server = new HttpServer();
  });
  afterEach(async () => {
    await server.stop();
  });

  it('rend l’état du glossaire du projet, tel que le daemon le tient', async () => {
    server.setGlossaireHandler({
      read: (projet) => ({ status: 200, body: { state: 'loading', projet } }),
    });
    await server.start(PORT);
    const res = await get('/api/glossaire/vectorz');
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ state: 'loading', projet: 'vectorz' });
  });

  it('un chemin d’une autre forme : 404 ; sans gestionnaire : 503', async () => {
    server.setGlossaireHandler({ read: () => ({ status: 200, body: {} }) });
    await server.start(PORT);
    expect((await get('/api/glossaire/')).status).toBe(404);
    expect((await get('/api/glossaire/a/b')).status).toBe(404);
    await server.stop();
    server = new HttpServer();
    await server.start(PORT);
    expect((await get('/api/glossaire/vectorz')).status).toBe(503);
  });
});
