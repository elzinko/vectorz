/**
 * La route de la rétro demandée (fiche 20261114131617010) : `POST /api/retro-request` passe le corps à son
 * gestionnaire, qui lance la commande de la méthode. Une requête d'un autre site, ou d'un autre type que
 * JSON, est refusée par la garde du daemon SANS que le gestionnaire soit appelé.
 */
import { request } from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpServer } from '../infrastructure/HttpServer.js';

const PORT = 14320; // la plage 14320-14329 est à cette fiche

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
        path: '/api/retro-request',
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

const BODY = JSON.stringify({ projet: 'vectorz', sprints: ['a', 'b'] });

describe('POST /api/retro-request', () => {
  let server: HttpServer;
  const execute = vi.fn(async (_body: unknown) => ({ status: 200, body: { ok: true } }));

  beforeEach(() => {
    vi.clearAllMocks();
    server = new HttpServer();
  });
  afterEach(async () => {
    await server.stop();
  });

  it('passe le corps au gestionnaire et rend sa réponse', async () => {
    server.setRetroRequestHandler({ execute });
    await server.start(PORT);
    const res = await post({ 'content-type': 'application/json' }, BODY);
    expect(res.status).toBe(200);
    expect(execute).toHaveBeenCalledWith(JSON.parse(BODY));
  });

  it('503 si le gestionnaire n’est pas branché', async () => {
    await server.start(PORT);
    const res = await post({ 'content-type': 'application/json' }, BODY);
    expect(res.status).toBe(503);
  });

  it('une requête d’un autre site est refusée, sans lancer la commande', async () => {
    server.setRetroRequestHandler({ execute });
    await server.start(PORT);
    const res = await post(
      { 'content-type': 'application/json', origin: 'https://exemple.test' },
      BODY,
    );
    expect(res.status).toBe(403);
    expect(execute).not.toHaveBeenCalled();
  });

  it('un corps d’un autre type que JSON est refusé, sans lancer la commande', async () => {
    server.setRetroRequestHandler({ execute });
    await server.start(PORT);
    const res = await post({ 'content-type': 'text/plain' }, BODY);
    expect(res.status).toBe(415);
    expect(execute).not.toHaveBeenCalled();
  });
});
