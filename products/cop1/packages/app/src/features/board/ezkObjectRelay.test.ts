/**
 * Les relais à la demande (fiches 20261129134050107 et 20261129134050138) : un objet de la loi et une
 * fiche, lus par `ezk law show <genre>:<id> --json` et `ezk backlog show <id> --json`. Le lanceur est
 * simulé : on vérifie les arguments (sans shell), les refus avant toute commande, et chaque échec dit
 * pourquoi.
 */
import { describe, expect, it, vi } from 'vitest';
import type { EzkExecRunner } from './ezkExec.js';
import { readDor, readFiche, readLawObject } from './ezkObjectRelay.js';
import { RelayCache } from './ezkRelayCache.js';

const ROOT = '/projets/vectorz';

const ok = (json: unknown): EzkExecRunner =>
  vi.fn(async () => ({ code: 0, stdout: JSON.stringify(json), stderr: '' }));
const failing = (code: number, stderr: string): EzkExecRunner =>
  vi.fn(async () => ({ code, stdout: '', stderr }));

describe('readLawObject', () => {
  it('rend le texte d’une règle, la commande étant lancée sans shell avec des arguments séparés', async () => {
    const run = ok({
      schema_version: 1,
      type: 'regle',
      objet: 'regle:a/b',
      id: 'a/b',
      texte: 'Le texte.',
    });
    const reply = await readLawObject(run, ROOT, 'regle', 'a/b');
    expect(run).toHaveBeenCalledWith(['--root', ROOT, 'law', 'show', 'regle:a/b', '--json']);
    expect(reply).toEqual({
      status: 200,
      body: { state: 'ok', objet: { genre: 'regle', id: 'a/b', texte: 'Le texte.' } },
    });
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
      objet: {
        genre: 'bundle',
        id: 'base',
        extends: [],
        regles: ['r/x'],
        skills: ['s1'],
        agents: [],
        profils: ['p1'],
      },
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
      objet: {
        genre: 'profile',
        id: 'p1',
        extends: ['base'],
        bundles: ['b3', 'base'],
        agents: ['ezk-dev'],
        skills: ['ezk-backlog'],
        regles: ['r/x'],
      },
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
    const run = failing(
      1,
      'Projet visé : /x\nlaw show : objet inconnu « regle:a/b ».\nezk : « bin/law-show.ts » s’est terminé avec le code 1.',
    );
    const reply = await readLawObject(run, ROOT, 'regle', 'a/b');
    expect(reply).toEqual({
      status: 200,
      body: { state: 'unavailable', reason: 'law show : objet inconnu « regle:a/b ».' },
    });
  });

  it('une règle sans texte (méthode plus ancienne) : non publié, et dit pourquoi', async () => {
    const reply = await readLawObject(
      ok({ type: 'regle', objet: 'regle:a/b', id: 'a/b', titre: 'T' }),
      ROOT,
      'regle',
      'a/b',
    );
    expect(reply.body).toEqual({ state: 'unavailable', reason: expect.stringMatching(/texte/) });
  });

  it('une sortie qui n’est pas du JSON : non publié, et dit pourquoi', async () => {
    const run: EzkExecRunner = async () => ({ code: 0, stdout: 'pas du json', stderr: '' });
    const reply = await readLawObject(run, ROOT, 'regle', 'a/b');
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/illisible/),
    });
  });

  it('un objet d’un autre genre ou d’un autre identifiant que celui demandé : refusé', async () => {
    const reply = await readLawObject(
      ok({
        type: 'bundle',
        objet: 'bundle:base',
        id: 'base',
        regles: [],
        extends: [],
        skills: [],
        agents: [],
        profils: [],
      }),
      ROOT,
      'profile',
      'base',
    );
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/mal formée/),
    });
  });

  it('un profil dont une liste est mal formée : non publié', async () => {
    const reply = await readLawObject(
      ok({
        type: 'profile',
        objet: 'profile:p1',
        id: 'p1',
        extends: [],
        bundles: 'base',
        agents: [],
        skills: [],
        regles: [],
      }),
      ROOT,
      'profile',
      'p1',
    );
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/mal formée/),
    });
  });

  it('la commande introuvable (127) le dit', async () => {
    const reply = await readLawObject(failing(127, 'spawn ezk ENOENT'), ROOT, 'regle', 'a/b');
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/spawn ezk ENOENT/),
    });
  });

  it('avec un cache : deux demandes identiques lancent une seule commande, un refus n’en lance aucune', async () => {
    const run = ok({ type: 'regle', objet: 'regle:a/b', id: 'a/b', texte: 'T' });
    const cache = new RelayCache();
    await Promise.all([
      readLawObject(run, ROOT, 'regle', 'a/b', cache),
      readLawObject(run, ROOT, 'regle', 'a/b', cache),
    ]);
    await readLawObject(run, ROOT, 'regle', 'a/b', cache);
    await readLawObject(run, ROOT, 'regle', '../x', cache);
    expect(run).toHaveBeenCalledTimes(1);
    await readLawObject(run, '/autre', 'regle', 'a/b', cache);
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe('readFiche', () => {
  const published = {
    schema_version: 1,
    id: '20261129134050138',
    title: 'T',
    file: 'features/done/20261129134050138_x.md',
    enClair: 'Le résumé.',
    contexte: 'Le contexte.',
    criteres: [
      { texte: 'un', coche: true },
      { texte: 'deux', coche: false },
    ],
    commentVerifier: 'pnpm test',
  };

  it('rend le corps d’une fiche, la commande étant lancée sans shell', async () => {
    const run = ok(published);
    const reply = await readFiche(run, ROOT, '20261129134050138');
    expect(run).toHaveBeenCalledWith([
      '--root',
      ROOT,
      'backlog',
      'show',
      '20261129134050138',
      '--json',
    ]);
    expect(reply).toEqual({
      status: 200,
      body: {
        state: 'ok',
        fiche: {
          id: '20261129134050138',
          file: 'features/done/20261129134050138_x.md',
          enClair: 'Le résumé.',
          contexte: 'Le contexte.',
          criteres: [
            { texte: 'un', coche: true },
            { texte: 'deux', coche: false },
          ],
          commentVerifier: 'pnpm test',
        },
      },
    });
  });

  it('rend « Proposition » et « Notes » quand la méthode les publie, et les omet quand elles sont vides ou absentes', async () => {
    const withSections = await readFiche(
      ok({ ...published, proposition: '1. Faire A.', notes: '- décidé.' }),
      ROOT,
      '20261129134050138',
    );
    expect(withSections.body).toMatchObject({
      state: 'ok',
      fiche: { proposition: '1. Faire A.', notes: '- décidé.' },
    });
    const empty = await readFiche(
      ok({ ...published, proposition: '', notes: '' }),
      ROOT,
      '20261129134050138',
    );
    expect(empty.body).not.toHaveProperty('fiche.proposition');
    expect(empty.body).not.toHaveProperty('fiche.notes');
    const older = await readFiche(
      ok({ ...published, proposition: 3, notes: null }),
      ROOT,
      '20261129134050138',
    );
    expect(older.body).toMatchObject({ state: 'ok' });
    expect(older.body).not.toHaveProperty('fiche.notes');
  });

  it('rend la revue adverse de la fiche quand la méthode la publie, sans la deviner sinon', async () => {
    const revue = {
      verdict: 'GO',
      verdictSource: 'verdict',
      status: 'approved',
      date: '2026-11-29',
      relecteur: 'ezk-reviewer',
      fichier: 'features/reviews/x/REVIEW.md',
    };
    const withRevue = await readFiche(ok({ ...published, revue }), ROOT, '20261129134050138');
    expect(withRevue.body).toMatchObject({ state: 'ok', fiche: { revue } });
    const sans = await readFiche(ok({ ...published, revue: null }), ROOT, '20261129134050138');
    expect(sans.body).not.toHaveProperty('fiche.revue');
  });

  it.each(['', '--help', '../x', 'a b', '1;2', 'x'.repeat(121)])(
    'refuse l’identifiant « %s » : 400, sans commande',
    async (id) => {
      const run = ok(published);
      const reply = await readFiche(run, ROOT, id);
      expect(reply.status).toBe(400);
      expect(run).not.toHaveBeenCalled();
    },
  );

  it('une fiche inconnue : non publié avec la raison de la commande', async () => {
    const reply = await readFiche(
      failing(2, 'backlog show : fiche 9999 introuvable'),
      ROOT,
      '9999',
    );
    expect(reply).toEqual({
      status: 200,
      body: { state: 'unavailable', reason: 'backlog show : fiche 9999 introuvable' },
    });
  });

  it('une réponse mal formée (sans critères) : non publié, et dit pourquoi', async () => {
    const reply = await readFiche(
      ok({ ...published, criteres: 'oups' }),
      ROOT,
      '20261129134050138',
    );
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/mal formée/),
    });
  });

  it('une fiche d’un autre identifiant que celui demandé : refusée', async () => {
    const reply = await readFiche(ok({ ...published, id: '1' }), ROOT, '20261129134050138');
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/mal formée/),
    });
  });

  it('avec un cache : la deuxième lecture de la même fiche ne relance pas la commande, une erreur n’est pas gardée', async () => {
    const run = ok(published);
    const cache = new RelayCache();
    await readFiche(run, ROOT, '20261129134050138', cache);
    await readFiche(run, ROOT, '20261129134050138', cache);
    expect(run).toHaveBeenCalledTimes(1);
    const failed = failing(2, 'introuvable');
    await readFiche(failed, ROOT, '9', cache);
    await readFiche(failed, ROOT, '9', cache);
    expect(failed).toHaveBeenCalledTimes(2);
  });
});

describe('readDor', () => {
  const published = {
    schema_version: 1,
    socle: [
      {
        id: 'probleme',
        critere: 'problème',
        doit_contenir: 'le contexte réel',
        condition: null,
        verifie_par: ['agent'],
      },
      {
        id: 'dependances',
        critere: 'dépendances',
        doit_contenir: 'chacune nommée',
        condition: 'quand la fiche en référence',
        verifie_par: ['agent'],
      },
    ],
    fichier: '.vectorz/dor.yml',
    emplacement: '.vectorz/dor.yml',
    ajouts: [
      {
        id: 'surfaces',
        section: 'Surfaces impactées',
        question: 'Laquelle ?',
        items: ['doc', 'site'],
      },
    ],
    seuil_de_lot: 2,
  };
  const view = {
    socle: [
      {
        id: 'probleme',
        critere: 'problème',
        doitContenir: 'le contexte réel',
        condition: null,
        verifiePar: ['agent'],
      },
      {
        id: 'dependances',
        critere: 'dépendances',
        doitContenir: 'chacune nommée',
        condition: 'quand la fiche en référence',
        verifiePar: ['agent'],
      },
    ],
    fichier: '.vectorz/dor.yml',
    emplacement: '.vectorz/dor.yml',
    ajouts: [
      {
        id: 'surfaces',
        section: 'Surfaces impactées',
        question: 'Laquelle ?',
        items: ['doc', 'site'],
      },
    ],
    seuilDeLot: 2,
  };

  it('rend le socle, les ajouts et le seuil, la commande étant lancée sans shell', async () => {
    const run = ok(published);
    const reply = await readDor(run, ROOT);
    expect(run).toHaveBeenCalledWith(['--root', ROOT, 'dor', 'show', '--json']);
    expect(reply).toEqual({ status: 200, body: { state: 'ok', dor: view } });
  });

  it('sans manifeste : aucun ajout, aucun seuil, ce n’est pas une erreur', async () => {
    const reply = await readDor(
      ok({ ...published, fichier: null, ajouts: [], seuil_de_lot: null }),
      ROOT,
    );
    expect(reply.body).toEqual({
      state: 'ok',
      dor: { ...view, fichier: null, ajouts: [], seuilDeLot: null },
    });
  });

  it('une méthode plus ancienne (sortie sans JSON) : non publié, avec la raison', async () => {
    const old = vi.fn(async () => ({ code: 0, stdout: 'Aucun manifeste DoR\n', stderr: '' }));
    const reply = await readDor(old, ROOT);
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/JSON invalide/),
    });
  });

  it('un format inconnu : refusé net, jamais deviné', async () => {
    const reply = await readDor(ok({ ...published, schema_version: 2 }), ROOT);
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/schema_version 2/),
    });
  });

  it('une réponse mal formée : non publié', async () => {
    const reply = await readDor(ok({ ...published, socle: 'oups' }), ROOT);
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: expect.stringMatching(/mal formée/),
    });
  });

  it('un manifeste invalide (la commande échoue) : non publié avec la raison de la commande', async () => {
    const reply = await readDor(failing(1, 'Manifeste DoR invalide (.vectorz/dor.yml) :'), ROOT);
    expect(reply.body).toEqual({
      state: 'unavailable',
      reason: 'Manifeste DoR invalide (.vectorz/dor.yml) :',
    });
  });

  it('avec un cache : la deuxième lecture ne relance pas la commande, et deux projets restent distincts', async () => {
    const run = ok(published);
    const cache = new RelayCache();
    await readDor(run, ROOT, cache);
    await readDor(run, ROOT, cache);
    expect(run).toHaveBeenCalledTimes(1);
    await readDor(run, '/projets/autre', cache);
    expect(run).toHaveBeenCalledTimes(2);
  });
});
