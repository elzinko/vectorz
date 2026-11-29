/**
 * La page Recette (fiche 20261114131616451) : le corps d'une recette section par section, ses recettes
 * composées en liens, et les projets inscrits qui l'implémentent. Tout vient de `/api/recipes/<projet>/<id>`
 * (le daemon lit `ezk recipes show --json`) ; sans réponse, la page dit pourquoi.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecipePage, type RecipeDetail } from './RecipePage.js';
import type { Recipe } from './RecipesView.js';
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

const serve = (body: unknown, status = 200) => {
  const fetchMock = vi.fn(async () => ({ status, json: async () => body }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};
const ok = (recipe: RecipeDetail, implementedIn: string[] = ['vectorz']) =>
  serve({ state: 'ok', recipe, implementedIn });
const open = (onOpenRecipe = vi.fn()) =>
  render(<RecipePage project={project} id="abc" fallbackTitle="Titre de la liste" known={known} onOpenRecipe={onOpenRecipe} />);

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
});
