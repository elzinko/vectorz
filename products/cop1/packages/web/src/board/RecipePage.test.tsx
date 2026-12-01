/**
 * La page Recette (fiche 20261114131616451) : le corps d'une recette section par section, ses recettes
 * composées en liens, et les projets inscrits qui l'implémentent. Tout vient de `/api/recipes/<projet>/<id>`
 * (le daemon lit `ezk recipes show --json`) ; sans réponse, la page dit pourquoi.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LawData, LawRule } from './lawModel.js';
import { agentRef } from './objetModel.js';
import { RecipePage, relativeToProject, type RecipeDetail } from './RecipePage.js';
import type { Recipe } from './RecipesView.js';
import { isPublished } from './testing/methodPublished.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = { ...(BOARD_DATA.vectorz as BoardProject), name: 'vectorz' };
const listed = (id: string, title: string): Recipe => ({
  id,
  title,
  makes: '',
  status: 'ready',
  source: '',
  dir: `recipes/${id}.md`,
  complete: true,
  missing: [],
});
const known = { catalogue: [listed('autre', 'Une autre recette')], projet: [], comptes: null };

const detail = (over: Partial<RecipeDetail> = {}): RecipeDetail => ({
  id: 'abc',
  title: 'Ranger des secrets',
  makes: 'Une commande qui range un secret',
  status: 'ready',
  source: '~/vectorz/recipes/secrets',
  source_resolue: '/home/moi/vectorz/recipes/secrets',
  dir: 'recipes/secrets.md',
  complete: true,
  missing: [],
  ici: true,
  composes: [],
  home: 'central',
  created: '2026-08-29',
  updated: '2026-10-03',
  sections: [
    { titre: 'En clair', texte: 'Un secret ne traîne nulle part.' },
    { titre: 'Les étapes', texte: '1. Installer la commande.\n2. Ranger un secret.\n\n```sh\nezk-secret set x\n```' },
  ],
  ...over,
});

const rule = (id: string, over: Partial<LawRule> = {}): LawRule => ({
  id,
  titre: id,
  niveau: 'SHOULD',
  categorie: 'recipe',
  fichier: `r/${id}.md`,
  bundles: [],
  profils: [],
  appliqueePar: [],
  verifieePar: ['ezk-chef'],
  portee: 'orpheline',
  ...over,
});
const lawOf = (regles: LawRule[]): LawData => ({
  comptes: { total: regles.length, partout: 0, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: regles.length },
  regles,
  objets: [],
});
/** Sept règles de catégorie recette, plus deux autres dont l'identifiant commence par « recipe/ » ou non. */
const RECIPE_LAW = lawOf([
  ...['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => rule(`recipe/${n}`)),
  rule('clean-code/no-dead-code', { categorie: 'clean-code', verifieePar: ['agent:ezk-reviewer'] }),
  rule('recipe/etranger', { categorie: 'autre', verifieePar: ['agent:ezk-steward'] }),
]);

/** Sert la recette et la loi, chacune sur sa route : l'écran les lit toutes deux. */
const serve = (body: unknown, status = 200, law: unknown = { state: 'ok', law: RECIPE_LAW }) => {
  const fetchMock = vi.fn(async (url: string) =>
    url.startsWith('/api/law/') ? { status: 200, json: async () => law } : { status, json: async () => body },
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};
const ok = (recipe: RecipeDetail, implementedIn: string[] = ['vectorz'], law?: unknown) =>
  serve({ state: 'ok', recipe, implementedIn }, 200, law);
const open = (onOpenRecipe = vi.fn(), onOpenObjet = vi.fn(), onOpenRules = vi.fn()) =>
  render(
    <RecipePage
      project={project}
      id="abc"
      fallbackTitle="Titre de la liste"
      known={known}
      onOpenRecipe={onOpenRecipe}
      onOpenObjet={onOpenObjet}
      onOpenRules={onOpenRules}
    />,
  );

describe('RecipePage', () => {
  it('demande la recette au daemon, par projet et par identifiant', async () => {
    const fetchMock = ok(detail());
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(fetchMock).toHaveBeenCalledWith('/api/recipes/vectorz/abc');
  });

  it('montre le titre de la liste tant que la recette se charge', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => undefined)));
    open();
    expect(screen.getByRole('heading', { name: 'Titre de la liste' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('en cours de lecture');
  });

  it('montre ce qu’elle fabrique, son statut, sa source résolue, ses dates et sa fiche du livre', async () => {
    ok(detail());
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByText('Une commande qui range un secret')).toBeTruthy();
    expect(screen.getAllByText('prête').length).toBeGreaterThan(0);
    expect(screen.getAllByText('/home/moi/vectorz/recipes/secrets').length).toBeGreaterThan(0);
    expect(screen.getByText(/créée le 29 août 2026/)).toBeTruthy();
    expect(screen.getByText(/mise à jour le 3 octobre 2026/)).toBeTruthy();
    expect(screen.getByText('recipes/secrets.md')).toBeTruthy();
  });

  it('rend les sections dans l’ordre, avec leurs listes numérotées et leurs blocs de code', async () => {
    ok(detail());
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    const titles = screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent);
    expect(titles).toEqual(['En clair', 'Les étapes']);
    const body = screen.getByRole('region', { name: 'Le corps' });
    expect(within(body).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Installer la commande.',
      'Ranger un secret.',
    ]);
    expect(body.querySelector('pre')?.textContent).toContain('ezk-secret set x');
  });

  it('nomme chaque projet inscrit qui l’implémente, et le dit quand il n’y en a aucun', async () => {
    ok(detail(), ['vectorz', 'muti']);
    open();
    const where = await screen.findByRole('region', { name: 'Où elle est implémentée' });
    expect(within(where).getAllByText('vectorz').length).toBeGreaterThan(0);
    expect(within(where).getByText('muti')).toBeTruthy();
    cleanup();
    ok(detail({ ici: false }), []);
    open();
    const none = await screen.findByRole('region', { name: 'Où elle est implémentée' });
    expect(none.textContent).toContain('aucun projet inscrit');
  });

  it('met la marque « implémentée ici » en tête quand le projet affiché l’implémente, et seulement alors', async () => {
    ok(detail(), ['muti', 'vectorz']);
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByText('implémentée ici')).toBeTruthy();
    cleanup();
    ok(detail(), ['muti']);
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.queryByText('implémentée ici')).toBeNull();
  });

  it('rend le code en ligne de ce qu’elle fabrique, sans les accents graves', async () => {
    ok(detail({ makes: 'Une commande `ezk-secret` qui range' }));
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByText('ezk-secret').tagName).toBe('CODE');
  });

  it('dit « non publié » pour une source que la méthode n’a pas résolue', async () => {
    ok(detail({ source_resolue: null, source: '' }), []);
    open();
    const where = await screen.findByRole('region', { name: 'Où elle est implémentée' });
    expect(where.textContent).toContain('non publié');
  });

  it('transforme une recette composée connue en lien vers sa page, et laisse l’inconnue en texte', async () => {
    ok(detail({ composes: ['autre', 'fantome'] }));
    const onOpenRecipe = vi.fn();
    open(onOpenRecipe);
    const link = await screen.findByRole('button', { name: 'Une autre recette' });
    fireEvent.click(link);
    expect(onOpenRecipe).toHaveBeenCalledWith('autre', 'Une autre recette');
    expect(screen.getByText('fantome').closest('button')).toBeNull();
  });

  it('dit « aucune autre recette » quand elle n’en compose aucune', async () => {
    ok(detail());
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByText('aucune autre recette')).toBeTruthy();
  });

  it('une recette incomplète dit ce qui manque', async () => {
    ok(detail({ complete: false, missing: ['source', 'status'] }));
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByText(/incomplète : source, status/)).toBeTruthy();
  });

  it('dit pourquoi quand la méthode ne répond pas, ou refuse le format', async () => {
    serve({ state: 'unavailable', reason: 'ezk recipes show --json : schema_version 2 inconnu (attendu 1)' });
    open();
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('schema_version 2 inconnu'));
    cleanup();
    serve({ error: 'identifiant de recette refusé' }, 400);
    open();
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('identifiant de recette refusé'));
  });

  it('dit que le serveur est injoignable quand la requête échoue', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('réseau'))));
    open();
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('injoignable'));
  });

  describe('« Qui en répond » (fiche 20261129175147914)', () => {
    const block = () => screen.findByRole('region', { name: 'Qui en répond' });

    it('nomme le gardien lu dans la loi publiée, et un clic ouvre la page de l’agent', async () => {
      ok(detail());
      const onOpenObjet = vi.fn();
      open(vi.fn(), onOpenObjet);
      const who = await block();
      await waitFor(() => expect(within(who).getByRole('button', { name: 'ezk-chef' })).toBeTruthy());
      fireEvent.click(within(who).getByRole('button', { name: 'ezk-chef' }));
      expect(onOpenObjet).toHaveBeenCalledWith(agentRef('ezk-chef'));
      expect(within(who).queryByRole('button', { name: 'ezk-reviewer' })).toBeNull();
    });

    it('nomme tous les vérificateurs quand les règles n’en ont pas un seul, sans en choisir un', async () => {
      const mixed = lawOf([rule('recipe/a'), rule('recipe/b', { verifieePar: ['agent:ezk-steward'] })]);
      ok(detail(), ['vectorz'], { state: 'ok', law: mixed });
      open();
      const who = await block();
      await waitFor(() => expect(within(who).getAllByRole('button').map((b) => b.textContent)).toContain('ezk-chef'));
      expect(within(who).getByRole('button', { name: 'ezk-steward' })).toBeTruthy();
    });

    it('compte les règles de la catégorie recette sur la liste publiée, et le lien demande cette catégorie', async () => {
      ok(detail());
      const onOpenRules = vi.fn();
      open(vi.fn(), vi.fn(), onOpenRules);
      const who = await block();
      const link = await within(who).findByRole('button', { name: '7 règles de la catégorie recette' });
      fireEvent.click(link);
      expect(onOpenRules).toHaveBeenCalledWith('recipe');
    });

    it('dit « 1 règle » au singulier, et « aucune règle » quand la loi n’en publie pas', async () => {
      ok(detail(), ['vectorz'], { state: 'ok', law: lawOf([rule('recipe/a')]) });
      open();
      expect(await screen.findByRole('button', { name: '1 règle de la catégorie recette' })).toBeTruthy();
      cleanup();
      ok(detail(), ['vectorz'], { state: 'ok', law: lawOf([rule('clean-code/x', { categorie: 'clean-code' })]) });
      open();
      const who = await block();
      await waitFor(() => expect(who.textContent).toContain('aucune règle de la catégorie recette'));
      expect(within(who).queryByRole('button', { name: /de la catégorie recette$/ })).toBeNull();
    });

    it('écrit « non publié » pour le point d’entrée, avec une infobulle, sans nom de compétence en dur', async () => {
      ok(detail());
      open();
      const who = await block();
      await within(who).findByRole('button', { name: 'ezk-chef' });
      const row = within(who).getByText('Point d’entrée').parentElement as HTMLElement;
      expect(within(row).getByText('non publié').closest('[title]')?.getAttribute('title')).toMatch(/relie/);
      expect(who.textContent).not.toContain('/ezk-chef');
      expect(within(who).queryByRole('button', { name: /vérifier la recette|ouvrir le dossier/i })).toBeNull();
    });

    it('dit « lecture… » tant que la loi se charge, sans chiffre d’une autre source', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn((url: string) =>
          url.startsWith('/api/law/') ? new Promise(() => undefined) : Promise.resolve({ status: 200, json: async () => ({ state: 'ok', recipe: detail(), implementedIn: [] }) }),
        ),
      );
      open();
      const who = await block();
      expect(who.textContent).toContain('lecture…');
      expect(who.textContent).not.toMatch(/\d règle/);
    });

    it('loi illisible : le bloc dit « non publié » avec la raison, la page reste lisible', async () => {
      ok(detail(), ['vectorz'], { state: 'unavailable', reason: 'ezk law show --json : schema_version 2 inconnu' });
      open();
      const who = await block();
      await waitFor(() => expect(who.textContent).toContain('schema_version 2 inconnu'));
      expect(who.textContent).toContain('non publié');
      expect(screen.getByRole('region', { name: 'Le corps' })).toBeTruthy();
      expect(screen.getByRole('region', { name: 'Où elle est implémentée' })).toBeTruthy();
    });

    it('loi incomplète (méthode plus ancienne) : « non publié » avec la raison', async () => {
      ok(detail(), ['vectorz'], { state: 'ok', law: { comptes: {} } });
      open();
      const who = await block();
      await waitFor(() => expect(who.textContent).toContain('loi incomplète'));
    });

    it('vient après « Où elle est implémentée », comme sur la maquette', async () => {
      ok(detail());
      open();
      await block();
      const names = screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'));
      expect(names).toEqual(['En-tête', 'Le corps', 'Où elle est implémentée', 'Qui en répond']);
    });
  });

  describe('Ingrédients et Ustensiles côte à côte (fiche 20261129175147914)', () => {
    const both = [
      { titre: 'En clair', texte: 'Un secret.' },
      { titre: 'Ingrédients (prérequis)', texte: 'Un Mac.' },
      { titre: 'Ustensiles (outils)', texte: 'ezk-secret.' },
      { titre: 'Les étapes', texte: 'Faire.' },
    ];

    it('les pose dans un même rang quand la recette porte les deux, le reste gardant l’ordre publié', async () => {
      ok(detail({ sections: both }));
      open();
      const body = await screen.findByRole('region', { name: 'Le corps' });
      const pair = body.querySelector('.rcp-pair') as HTMLElement;
      expect(within(pair).getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['Ingrédients (prérequis)', 'Ustensiles (outils)']);
      expect(within(body).getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual([
        'En clair',
        'Ingrédients (prérequis)',
        'Ustensiles (outils)',
        'Les étapes',
      ]);
    });

    it('garde une seule colonne quand il manque l’une des deux sections, ou les deux', async () => {
      ok(detail({ sections: both.filter((s) => !s.titre.startsWith('Ustensiles')) }));
      open();
      const body = await screen.findByRole('region', { name: 'Le corps' });
      expect(body.querySelector('.rcp-pair')).toBeNull();
      cleanup();
      ok(detail());
      open();
      expect((await screen.findByRole('region', { name: 'Le corps' })).querySelector('.rcp-pair')).toBeNull();
    });
  });
});

describe('relativeToProject — le chemin d’une recette, court dans le projet, entier dehors', () => {
  it('un chemin dans le dossier du projet s’écrit relatif à ce dossier', () => {
    expect(relativeToProject('/home/moi/vectorz/tools/launcher', '/home/moi/vectorz')).toBe('tools/launcher');
    expect(relativeToProject('/home/moi/vectorz/tools/launcher', '/home/moi/vectorz/')).toBe('tools/launcher');
  });
  it('un chemin dans l’arbre principal reste relatif quand la racine publiée est un worktree', () => {
    expect(relativeToProject('/home/moi/vectorz/tools/launcher', '/home/moi/vectorz/.claude/worktrees/w1')).toBe('tools/launcher');
    expect(relativeToProject('/home/moi/vectorz/.claude/worktrees/w1/tools/launcher', '/home/moi/vectorz/.claude/worktrees/w1')).toBe('tools/launcher');
  });
  it('un chemin hors du projet reste entier, comme un chemin sans racine publiée', () => {
    expect(relativeToProject('/home/moi/ailleurs/outil', '/home/moi/vectorz')).toBe('/home/moi/ailleurs/outil');
    expect(relativeToProject('/home/moi/vectorz-autre/x', '/home/moi/vectorz')).toBe('/home/moi/vectorz-autre/x');
    expect(relativeToProject('/home/moi/vectorz/tools', undefined)).toBe('/home/moi/vectorz/tools');
  });

  it('la page écrit le chemin court et garde le chemin complet au survol', async () => {
    ok(detail({ source_resolue: '/home/moi/vectorz/tools/launcher' }));
    const withRoot = { ...project, config: { ...(project.config as NonNullable<BoardProject['config']>), root: '/home/moi/vectorz' } };
    render(
      <RecipePage project={withRoot} id="abc" fallbackTitle="t" known={known} onOpenRecipe={vi.fn()} onOpenObjet={vi.fn()} onOpenRules={vi.fn()} />,
    );
    const short = await screen.findByText('tools/launcher');
    expect(short.getAttribute('title')).toBe('/home/moi/vectorz/tools/launcher');
  });

  it('la page garde le chemin entier d’une source hors du projet', async () => {
    ok(detail({ source_resolue: '/home/moi/ailleurs/outil' }));
    const withRoot = { ...project, config: { ...(project.config as NonNullable<BoardProject['config']>), root: '/home/moi/vectorz' } };
    render(
      <RecipePage project={withRoot} id="abc" fallbackTitle="t" known={known} onOpenRecipe={vi.fn()} onOpenObjet={vi.fn()} onOpenRules={vi.fn()} />,
    );
    expect((await screen.findAllByText('/home/moi/ailleurs/outil')).length).toBeGreaterThan(0);
  });
});

describe('RecipePage — les gestes montrés, jamais lancés (fiche 20261130184138720)', () => {
  const lancer = (name: string): string => {
    fireEvent.click(screen.getByRole('button', { name }));
    return screen.getByRole('status').textContent ?? '';
  };

  it('« Vérifier la recette » montre /ezk-chef check avec l’identifiant de la recette, et cette commande existe', async () => {
    ok(detail());
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(lancer('Vérifier la recette')).toBe('à lancer : /ezk-chef check abc');
    expect(isPublished('/ezk-chef check abc')).toBe(true);
  });

  it('« Ouvrir le dossier » montre la commande de l’éditeur sur la source, seulement si la recette est implémentée ici', async () => {
    ok(detail({ source_resolue: '/home/moi/vectorz/recipes/secrets' }), ['vectorz']);
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByRole('button', { name: 'Ouvrir le dossier' }).getAttribute('title')).toBe('code /home/moi/vectorz/recipes/secrets');
    cleanup();
    ok(detail(), ['muti']);
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.queryByRole('button', { name: 'Ouvrir le dossier' })).toBeNull();
  });

  it('« Ouvrir le dossier » protège un chemin à espace ou à apostrophe, et laisse un chemin simple nu', async () => {
    ok(detail({ source_resolue: "/p/dossier d'essai/recette" }), ['vectorz']);
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByRole('button', { name: 'Ouvrir le dossier' }).getAttribute('title')).toBe("code '/p/dossier d'\\''essai/recette'");
    cleanup();
    ok(detail({ source_resolue: '/p/tools/launcher' }), ['vectorz']);
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.getByRole('button', { name: 'Ouvrir le dossier' }).getAttribute('title')).toBe('code /p/tools/launcher');
  });

  it('sans source résolue, pas de « Ouvrir le dossier » : la méthode n’a pas de dossier à donner', async () => {
    ok(detail({ source_resolue: null }), ['vectorz']);
    open();
    await screen.findByRole('heading', { name: 'Ranger des secrets' });
    expect(screen.queryByRole('button', { name: 'Ouvrir le dossier' })).toBeNull();
  });
});
