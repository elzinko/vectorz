/**
 * La route d'UNE recette (fiche 20261114131616451) : GET /api/recipes/<projet>/<id>. La route lit les deux
 * segments, les décode et les passe au gestionnaire ; un segment vide, ou un « / » caché dans l'un d'eux,
 * donne 404 sans que le gestionnaire soit appelé. La liste `/api/recipes/<projet>` reste servie comme avant.
 */
import { request } from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpServer } from '../infrastructure/HttpServer.js';

const PORT = 14290; // un port à lui : cette suite prend 14290 à 14299

function get(path: string, port = PORT): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port,
        method: 'GET',
        path,
        agent: false,
        headers: { host: `127.0.0.1:${port}` },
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

describe('GET /api/recipes/<projet>/<id>', () => {
  let server: HttpServer;
  const show = vi.fn((projet: string, id: string) => ({
    status: 200,
    body: { state: 'ok', projet, id },
  }));
  const list = vi.fn((projet: string) => ({ status: 200, body: { state: 'ok', liste: projet } }));

  beforeEach(async () => {
    show.mockClear();
    list.mockClear();
    server = new HttpServer();
    server.setRecipesHandler({ read: list });
    server.setRecipeShowHandler({ read: show });
    await server.start(PORT);
  });

  afterEach(async () => {
    await server.stop();
  });

  it('passe le projet et l’identifiant décodés au gestionnaire', async () => {
    const res = await get('/api/recipes/vectorz/20261003164801823');
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toMatchObject({ projet: 'vectorz', id: '20261003164801823' });
    expect(show).toHaveBeenCalledWith('vectorz', '20261003164801823');
  });

  it('laisse le gestionnaire refuser un identifiant : l’identifiant arrive tel quel, décodé', async () => {
    await get('/api/recipes/vectorz/--root');
    expect(show).toHaveBeenCalledWith('vectorz', '--root');
  });

  it('un « / » caché dans un segment, un segment vide ou un chemin de plus : 404, sans appel', async () => {
    for (const path of [
      '/api/recipes/vectorz/a%2Fb',
      '/api/recipes/vectorz%2F..%2Fx/abc',
      '/api/recipes/vectorz//',
      '/api/recipes//abc',
      '/api/recipes/vectorz/abc/def',
    ])
      expect((await get(path)).status, path).toBe(404);
    expect(show).not.toHaveBeenCalled();
  });

  it('un encodage cassé : 404, sans appel', async () => {
    expect((await get('/api/recipes/vectorz/%E0%A4%A')).status).toBe(404);
    expect(show).not.toHaveBeenCalled();
  });

  it('la liste d’un projet reste servie par son gestionnaire', async () => {
    const res = await get('/api/recipes/vectorz');
    expect(JSON.parse(res.body)).toMatchObject({ liste: 'vectorz' });
    expect(show).not.toHaveBeenCalled();
  });

  it('sans gestionnaire : 503', async () => {
    const bare = new HttpServer();
    await bare.start(PORT + 1);
    try {
      expect((await get('/api/recipes/vectorz/abc', PORT + 1)).status).toBe(503);
    } finally {
      await bare.stop();
    }
  });
});
