/**
 * Le relais à la demande (fiche 20261129134050107) : un objet de la loi, lu par `ezk law show <genre>:<id> --json`. Le lanceur est
 * simulé : on vérifie les arguments (sans shell), les refus avant toute commande, et chaque échec dit
 * pourquoi.
 */
import { describe, expect, it, vi } from 'vitest';
import type { EzkExecRunner } from './ezkExec.js';
import { readLawObject } from './ezkObjectRelay.js';
import { RelayCache } from './ezkRelayCache.js';

const ROOT = '/projets/vectorz';

const ok = (json: unknown): EzkExecRunner =>
  vi.fn(async () => ({ code: 0, stdout: JSON.stringify(json), stderr: '' }));
const failing = (code: number, stderr: string): EzkExecRunner =>
  vi.fn(async () => ({ code, stdout: '', stderr }));

describe('readLawObject', () => {
  it('rend le texte d’une règle, la commande étant lancée sans shell avec des arguments séparés', async () => {
    const run = ok({ schema_version: 1, type: 'regle', objet: 'regle:a/b', id: 'a/b', texte: 'Le texte.' });
    const reply = await readLawObject(run, ROOT, 'regle', 'a/b');
    expect(run).toHaveBeenCalledWith(['--root', ROOT, 'law', 'show', 'regle:a/b', '--json']);
    expect(reply).toEqual({ status: 200, body: { state: 'ok', objet: { genre: 'regle', id: 'a/b', texte: 'Le texte.' } } });
  });

  it('rend le détail d’un paquet', async () => {
    const run = ok({
      schema_version: 1,
      type: 'bundle',
      objet: 'bundle:base',
      id: 'base',
      extends: [],
      regles: [{ id: 'r/x', via: 'direct' }],
      skills: ['s1'],
      agents: [],
      profils: ['p1'],
    });
    const reply = await readLawObject(run, ROOT, 'bundle', 'base');
    expect(reply.body).toEqual({
      state: 'ok',
      objet: { genre: 'bundle', id: 'base', extends: [], regles: ['r/x'], skills: ['s1'], agents: [], profils: ['p1'] },
    });
  });

  it('rend le détail d’un profil : paquets, agents, skills', async () => {
    const run = ok({
      schema_version: 1,
      type: 'profile',
      objet: 'profile:p1',
      id: 'p1',
      extends: ['base'],
      bundles: ['b3', 'base'],
      agents: ['ezk-dev'],
      skills: ['ezk-backlog'],
      regles: [{ id: 'r/x', via: 'bundle:base' }],
      nb_regles: 1,
      lie_a: null,
    });
    const reply = await readLawObject(run, ROOT, 'profile', 'p1');
    expect(reply.body).toEqual({
      state: 'ok',
      objet: { genre: 'profile', id: 'p1', extends: ['base'], bundles: ['b3', 'base'], agents: ['ezk-dev'], skills: ['ezk-backlog'], regles: ['r/x'] },
    });
  });

  it.each([
    ['un genre hors liste', 'skill', 'ezk-dev'],
    ['un identifiant avec une remontée', 'regle', '../etc'],
    ['un identifiant avec un point-virgule', 'regle', 'a;ls'],
    ['un identifiant trop long', 'regle', 'a'.repeat(500)],
    ['un identifiant vide', 'profile', ''],
  ])('refuse %s : 400, sans lancer de commande', async (_nom, genre, id) => {
    const run = ok({});
    const reply = await readLawObject(run, ROOT, genre, id);
    expect(reply.status).toBe(400);
    expect(JSON.stringify(reply.body)).toMatch(/refus/i);
    expect(run).not.toHaveBeenCalled();
  });

  it('une méthode plus ancienne qui ne connaît pas l’objet : « non publié » avec la raison de la commande', async () => {
    const run = failing(1, 'Projet visé : /x\nlaw show : objet inconnu « regle:a/b ».\nezk : « bin/law-show.ts » s’est terminé avec le code 1.');
    const reply = await readLawObject(run, ROOT, 'regle', 'a/b');
    expect(reply).toEqual({ status: 200, body: { state: 'unavailable', reason: 'law show : objet inconnu « regle:a/b ».' } });
  });

  it('une règle sans texte (méthode plus ancienne) : non publié, et dit pourquoi', async () => {
    const reply = await readLawObject(ok({ type: 'regle', objet: 'regle:a/b', id: 'a/b', titre: 'T' }), ROOT, 'regle', 'a/b');
    expect(reply.body).toEqual({ state: 'unavailable', reason: expect.stringMatching(/texte/) });
  });

  it('une sortie qui n’est pas du JSON : non publié, et dit pourquoi', async () => {
    const run: EzkExecRunner = async () => ({ code: 0, stdout: 'pas du json', stderr: '' });
    const reply = await readLawObject(run, ROOT, 'regle', 'a/b');
    expect(reply.body).toEqual({ state: 'unavailable', reason: expect.stringMatching(/illisible/) });
  });

  it('un objet d’un autre genre ou d’un autre identifiant que celui demandé : refusé', async () => {
    const reply = await readLawObject(ok({ type: 'bundle', objet: 'bundle:base', id: 'base', regles: [], extends: [], skills: [], agents: [], profils: [] }), ROOT, 'profile', 'base');
    expect(reply.body).toEqual({ state: 'unavailable', reason: expect.stringMatching(/mal formée/) });
  });

  it('un profil dont une liste est mal formée : non publié', async () => {
    const reply = await readLawObject(
      ok({ type: 'profile', objet: 'profile:p1', id: 'p1', extends: [], bundles: 'base', agents: [], skills: [], regles: [] }),
      ROOT,
      'profile',
      'p1',
    );
    expect(reply.body).toEqual({ state: 'unavailable', reason: expect.stringMatching(/mal formée/) });
  });

  it('la commande introuvable (127) le dit', async () => {
    const reply = await readLawObject(failing(127, 'spawn ezk ENOENT'), ROOT, 'regle', 'a/b');
    expect(reply.body).toEqual({ state: 'unavailable', reason: expect.stringMatching(/spawn ezk ENOENT/) });
  });

  it('avec un cache : deux demandes identiques lancent une seule commande, un refus n’en lance aucune', async () => {
    const run = ok({ type: 'regle', objet: 'regle:a/b', id: 'a/b', texte: 'T' });
    const cache = new RelayCache();
    await Promise.all([readLawObject(run, ROOT, 'regle', 'a/b', cache), readLawObject(run, ROOT, 'regle', 'a/b', cache)]);
    await readLawObject(run, ROOT, 'regle', 'a/b', cache);
    await readLawObject(run, ROOT, 'regle', '../x', cache);
    expect(run).toHaveBeenCalledTimes(1);
    await readLawObject(run, '/autre', 'regle', 'a/b', cache);
    expect(run).toHaveBeenCalledTimes(2);
  });
});

