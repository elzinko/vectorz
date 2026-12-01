/**
 * Les routes à la demande (fiches 20261129134050107 et 20261129134050138) :
 * GET /api/law-object/<projet>?genre=&id= et GET /api/fiche/<projet>?id=. Le gestionnaire est branché
 * sur les vrais relais avec un lanceur simulé : on vérifie les codes HTTP, et qu'un identifiant refusé
 * ne lance aucune commande.
 */
import { request } from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EzkExecRunner } from '../../board/ezkExec.js';
import { readDor, readFiche, readLawObject } from '../../board/ezkObjectRelay.js';
import { HttpServer } from '../infrastructure/HttpServer.js';

const PORT = 14280; // un port à lui : 14280 à 14289 pour cette fiche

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

describe('routes à la demande', () => {
  let server: HttpServer;
  let run: ReturnType<typeof vi.fn<EzkExecRunner>>;

  beforeEach(async () => {
    server = new HttpServer();
    run = vi.fn<EzkExecRunner>(async (args) => ({
      code: 0,
      stdout: JSON.stringify(
        args.includes('dor')
          ? {
              schema_version: 1,
              socle: [],
              fichier: null,
              emplacement: '.vectorz/dor.yml',
              ajouts: [],
              seuil_de_lot: null,
            }
          : args.includes('backlog')
            ? {
                id: '42',
                file: 'features/done/42.md',
                enClair: 'E',
                contexte: 'C',
                criteres: [],
                commentVerifier: 'V',
              }
            : { type: 'regle', objet: 'regle:a/b', id: 'a/b', texte: 'Le texte' },
      ),
      stderr: '',
    }));
    server.setObjectHandler({
      lawObject: (projet, genre, id) =>
        projet === 'vectorz'
          ? readLawObject(run, '/racine', genre ?? '', id ?? '')
          : Promise.resolve({ status: 404, body: { error: 'projet_inconnu' } }),
      fiche: (projet, id) =>
        projet === 'vectorz'
          ? readFiche(run, '/racine', id ?? '')
          : Promise.resolve({ status: 404, body: { error: 'projet_inconnu' } }),
      dor: (projet) =>
        projet === 'vectorz'
          ? readDor(run, '/racine')
          : Promise.resolve({ status: 404, body: { error: 'projet_inconnu' } }),
    });
    await server.start(PORT);
  });
  afterEach(async () => {
    await server.stop();
  });

  it('rend le texte d’une règle', async () => {
    const res = await get('/api/law-object/vectorz?genre=regle&id=a%2Fb');
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toEqual({
      state: 'ok',
      objet: { genre: 'regle', id: 'a/b', texte: 'Le texte' },
    });
    expect(run).toHaveBeenCalledWith(['--root', '/racine', 'law', 'show', 'regle:a/b', '--json']);
  });

  it('rend le corps d’une fiche', async () => {
    const res = await get('/api/fiche/vectorz?id=42');
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body).fiche).toMatchObject({
      id: '42',
      enClair: 'E',
      file: 'features/done/42.md',
    });
  });

  it('rend la « prête » du projet : le serveur lance la lecture de la méthode sur SA racine', async () => {
    const res = await get('/api/dor/vectorz');
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toEqual({
      state: 'ok',
      dor: {
        socle: [],
        fichier: null,
        emplacement: '.vectorz/dor.yml',
        ajouts: [],
        seuilDeLot: null,
      },
    });
    expect(run).toHaveBeenCalledWith(['--root', '/racine', 'dor', 'show', '--json']);
  });

  it('la « prête » d’un projet inconnu ou d’un chemin d’une autre forme : 404, aucune commande', async () => {
    expect((await get('/api/dor/autre')).status).toBe(404);
    expect((await get('/api/dor/')).status).toBe(404);
    expect((await get('/api/dor/vectorz%2Fx')).status).toBe(404);
    expect(run).not.toHaveBeenCalled();
  });

  it.each([
    '/api/law-object/vectorz?genre=skill&id=a',
    '/api/law-object/vectorz?genre=regle',
    '/api/law-object/vectorz?genre=regle&id=..%2Fx',
    '/api/law-object/vectorz?id=a',
    '/api/fiche/vectorz',
    '/api/fiche/vectorz?id=a%3Bb',
    '/api/fiche/vectorz?id=--help',
  ])('un genre ou un identifiant mal formé (%s) : 400, aucune commande lancée', async (path) => {
    const res = await get(path);
    expect(res.status).toBe(400);
    expect(JSON.parse(res.body).message).toMatch(/refus/i);
    expect(run).not.toHaveBeenCalled();
  });

  it('un projet inconnu ou un chemin d’une autre forme : 404', async () => {
    expect((await get('/api/fiche/autre?id=42')).status).toBe(404);
    expect((await get('/api/law-object/vectorz%2Fx?genre=regle&id=a')).status).toBe(404);
    expect((await get('/api/fiche/')).status).toBe(404);
  });

  it('sans gestionnaire : 503', async () => {
    await server.stop();
    server = new HttpServer();
    await server.start(PORT);
    expect((await get('/api/fiche/vectorz?id=42')).status).toBe(503);
    expect((await get('/api/law-object/vectorz?genre=regle&id=a')).status).toBe(503);
    expect((await get('/api/dor/vectorz')).status).toBe(503);
  });

  it('un gestionnaire qui échoue : 500 avec une phrase, jamais une réponse vide', async () => {
    await server.stop();
    server = new HttpServer();
    server.setObjectHandler({
      lawObject: () => Promise.reject(new Error('boum')),
      fiche: () => Promise.reject(new Error('boum')),
      dor: () => Promise.reject(new Error('boum')),
    });
    await server.start(PORT);
    const res = await get('/api/fiche/vectorz?id=42');
    expect(res.status).toBe(500);
    expect(JSON.parse(res.body).message).toBeTruthy();
  });
});
