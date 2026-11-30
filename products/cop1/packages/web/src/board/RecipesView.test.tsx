/**
 * La vue Recettes (fiches 20261104090518109 et 20261126170000111) : une liste compacte réunissant le catalogue
 * de la méthode et les recettes du projet, avec recherche, filtres, état en français et « Afficher plus » ;
 * sans données, la vue dit pourquoi.
 */
import type { ComponentProps } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecipesView, type Recipe } from './RecipesView.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = { ...(BOARD_DATA.vectorz as BoardProject), name: 'samplerz' };
const recipe = (id: string, over: Partial<Recipe> = {}): Recipe => ({
  id,
  title: `Recette ${id}`,
  makes: `fabrique ${id}`,
  status: 'ready',
  source: `tools/${id}`,
  dir: `recipes/${id}.md`,
  complete: true,
  missing: [],
  ...over,
});

const view = (over: Partial<ComponentProps<typeof RecipesView>> = {}) => (
  <RecipesView project={project} initialOpen={null} onFocusChange={() => undefined} onOpenCatalogue={() => undefined} onOpenObjet={() => undefined} onOpenRules={() => undefined} {...over} />
);

const serve = (body: unknown) => {
  const fetchMock = vi.fn(async () => ({ status: 200, json: async () => body }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('RecipesView', () => {
  const counts = (total: number, parStatut: Record<string, number>, completes = total, incompletes = 0) => ({
    total,
    par_statut: parStatut,
    completes,
    incompletes,
  });
  const ok = (catalogue: Recipe[], projet: Recipe[] = [], comptes: unknown = null) =>
    serve({ state: 'ok', recipes: { catalogue, projet, comptes } });
  const rows = (): HTMLElement[] => within(screen.getByRole('list', { name: 'Recettes' })).getAllByRole('listitem');

  it('réunit catalogue et recettes du projet en une ligne chacune, avec état en français et marque', async () => {
    const fetchMock = ok(
      [
        recipe('a', { status: 'ready', ici: true }),
        recipe('b', { status: 'draft' }),
        recipe('c', { status: 'draft', complete: false, missing: ['source'], source: '' }),
        recipe('d', { status: '' }),
      ],
      [recipe('z', { title: 'Recette du projet seul', dir: 'apps/outil' })],
    );
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    expect(fetchMock).toHaveBeenCalledWith('/api/recipes/samplerz');
    expect(rows()).toHaveLength(5);
    const [a, z, b, d, c] = rows().map((r) => within(r));
    expect(a.getByText('Recette a')).toBeTruthy();
    expect(a.getByText('prête')).toBeTruthy();
    expect(a.getByText('Ajoutée')).toBeTruthy();
    expect(b.getByText('brouillon')).toBeTruthy();
    expect(b.queryByText('Ajoutée')).toBeNull();
    expect(c.getByText('Incomplète').getAttribute('title')).toContain('source');
    expect(d.getByText('non publié')).toBeTruthy();
    expect(z.getByText('Recette du projet seul')).toBeTruthy();
    expect(z.getByText('Ajoutée')).toBeTruthy();
    expect(screen.queryByText('ready')).toBeNull();
    expect(screen.queryByText('draft')).toBeNull();
  });

  it('à l’image de la maquette : titre en texte gras, « Ajoutée » avec sa coche, « Incomplète » en bouton grisé', async () => {
    ok([recipe('a', { ici: true }), recipe('c', { complete: false, missing: ['source'] })]);
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    const [a, c] = rows().map((r) => within(r));
    expect(a.queryByRole('link')).toBeNull();
    expect(a.queryByRole('button')).toBeNull();
    expect(a.getByText('Recette a').tagName).toBe('B');
    expect(rows()[0]!.querySelector('.added svg')).not.toBeNull();
    const incomplete = c.getByRole('button', { name: 'Incomplète' }) as HTMLButtonElement;
    expect(incomplete.disabled).toBe(true);
    expect(incomplete.title).toContain('source');
  });

  it('une recette du projet déjà au catalogue ne compte qu’une fois, et ajoutée', async () => {
    ok([recipe('a')], [recipe('a', { dir: 'apps/outil' })]);
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    expect(rows()).toHaveLength(1);
    expect(within(rows()[0]!).getByText('Ajoutée')).toBeTruthy();
  });

  it('le titre porte un « i » ; les comptes viennent de la méthode, jamais recalculés par la page', async () => {
    // Des comptes volontairement différents de la liste : la page affiche ceux de la méthode.
    ok([recipe('a', { ici: true }), recipe('b')], [], {
      catalogue: counts(16, { ready: 3, draft: 12, sans_statut: 1 }, 11, 5),
      projet: counts(3, { ready: 3 }),
    });
    render(view());
    const head = await screen.findByRole('heading', { name: /Recettes disponibles/ });
    expect(within(head).getByRole('button', { name: /Aide/ })).toBeTruthy();
    // Le titre compte la liste reçue (2 recettes, 1 ajoutée), pas les comptes de la méthode.
    expect(head.textContent).toContain('2 · 1 ajoutées');
    expect(screen.getByLabelText('Comptes').textContent).toBe('3 prêtes · 12 brouillons · 1 sans statut · 11 complètes · 5 incomplètes');
  });

  it('le M du titre égale le nombre de lignes du filtre « ajoutées »', async () => {
    ok([recipe('a', { ici: true }), recipe('b'), recipe('c', { ici: true }), recipe('d')], [recipe('z', { dir: 'apps/z' })]);
    render(view());
    const head = await screen.findByRole('heading', { name: /Recettes disponibles/ });
    fireEvent.click(screen.getByRole('button', { name: 'ajoutées' }));
    expect(rows()).toHaveLength(3);
    expect(head.textContent).toContain('5 · 3 ajoutées');
  });

  it('sans comptes publiés, la page dit « comptes non publiés » au lieu de les calculer', async () => {
    ok([recipe('a'), recipe('b')]);
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    expect(screen.getByLabelText('Comptes').textContent).toContain('comptes non publiés');
  });

  it('une ligne ouvre la page de sa recette ; le retour de la vue rend la liste', async () => {
    ok([recipe('a'), recipe('b', { title: 'Domaine Vercel' })]);
    const onFocusChange = vi.fn();
    render(view({ onFocusChange }));
    await screen.findByRole('list', { name: 'Recettes' });
    fireEvent.click(within(rows()[1]!).getByText('Domaine Vercel'));
    expect(onFocusChange).toHaveBeenCalledWith({ id: 'b', title: 'Domaine Vercel' });
    expect(screen.getByRole('heading', { name: 'Domaine Vercel' })).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Recettes' })).toBeNull();
  });

  it('au clavier, Entrée sur une ligne l’ouvre ; « Incomplète » garde son action propre', async () => {
    ok([recipe('a', { complete: false, missing: ['source'] })]);
    const onFocusChange = vi.fn();
    render(view({ onFocusChange }));
    await screen.findByRole('list', { name: 'Recettes' });
    fireEvent.click(within(rows()[0]!).getByRole('button', { name: 'Incomplète' }));
    expect(onFocusChange).not.toHaveBeenCalled();
    fireEvent.keyDown(rows()[0]!, { key: 'Enter' });
    expect(onFocusChange).toHaveBeenCalledWith({ id: 'a', title: 'Recette a' });
  });

  it('ouverte d’emblée sur une recette (retour de navigation), la vue montre sa page', async () => {
    ok([recipe('a', { title: 'Recette a' })]);
    render(view({ initialOpen: 'a' }));
    expect(await screen.findByRole('heading', { name: 'Recette a' })).toBeTruthy();
  });

  it('les filtres prêtes et ajoutées restreignent la liste ; toutes la rend', async () => {
    ok([recipe('a', { status: 'ready', ici: true }), recipe('b', { status: 'ready' }), recipe('c', { status: 'draft', ici: true })]);
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    fireEvent.click(screen.getByRole('button', { name: 'prêtes' }));
    expect(rows().map((r) => r.textContent)).toEqual([expect.stringContaining('Recette a'), expect.stringContaining('Recette b')]);
    fireEvent.click(screen.getByRole('button', { name: 'ajoutées' }));
    expect(rows().map((r) => r.textContent)).toEqual([expect.stringContaining('Recette a'), expect.stringContaining('Recette c')]);
    fireEvent.click(screen.getByRole('button', { name: 'toutes' }));
    expect(rows()).toHaveLength(3);
  });

  it('range les ajoutées, puis les prêtes, les brouillons complets et les incomplètes ; ordre stable dans un groupe, comptes inchangés', async () => {
    ok(
      [
        recipe('incomplete', { status: 'draft', complete: false, missing: ['source'] }),
        recipe('draft1', { status: 'draft' }),
        recipe('ready1', { status: 'ready' }),
        recipe('added1', { status: 'draft', ici: true }),
        recipe('draft2', { status: '' }),
        recipe('ready2', { status: 'ready' }),
        recipe('added2', { status: 'ready', ici: true }),
      ],
      [],
    );
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    expect(rows().map((r) => r.querySelector('.rcp-t')?.textContent?.replace('Recette ', ''))).toEqual(['added1', 'added2', 'ready1', 'ready2', 'draft1', 'draft2', 'incomplete']);
    expect(screen.getByRole('status').textContent).toBe('7 sur 7 recettes');
    expect(screen.getByText('7 · 2 ajoutées')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'prêtes' }));
    expect(rows().map((r) => r.querySelector('.rcp-t')?.textContent?.replace('Recette ', ''))).toEqual(['added2', 'ready1', 'ready2']);
  });

  it('la recherche filtre sur le titre et le résumé', async () => {
    ok([recipe('a', { makes: 'un trousseau' }), recipe('b', { title: 'Domaine Vercel' })]);
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Rechercher une recette' }), { target: { value: 'TROUSSEAU' } });
    expect(rows()).toHaveLength(1);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Rechercher une recette' }), { target: { value: 'vercel' } });
    expect(within(rows()[0]!).getByText('Domaine Vercel')).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Rechercher une recette' }), { target: { value: 'zzz' } });
    expect(screen.getByText('aucune recette ne correspond')).toBeTruthy();
  });

  it('la page montre 7 lignes ; « Afficher plus » ouvre le catalogue entier, sans ajouter de lignes', async () => {
    ok(Array.from({ length: 10 }, (_, i) => recipe(`r${i}`)));
    const onOpenCatalogue = vi.fn();
    render(view({ onOpenCatalogue }));
    await screen.findByRole('list', { name: 'Recettes' });
    expect(rows()).toHaveLength(7);
    expect(screen.getByRole('status').textContent).toBe('7 sur 10 recettes');
    fireEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(onOpenCatalogue).toHaveBeenCalledTimes(1);
    expect(rows()).toHaveLength(7);
  });

  it('sans recette au-delà des 7, « Afficher plus » n’est pas offert', async () => {
    ok(Array.from({ length: 7 }, (_, i) => recipe(`r${i}`)));
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });

  it('jamais de faux vide : un résumé non publié s’écrit « non publié »', async () => {
    ok([recipe('a', { makes: '' })]);
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    expect(within(rows()[0]!).getByText('non publié')).toBeTruthy();
  });

  it('« + Ajouter » apparaît sur une recette prête, complète et pas encore ajoutée, et sur elle seule', async () => {
    ok([
      recipe('pret', { title: 'Prête à ajouter' }),
      recipe('ajoutee', { ici: true }),
      recipe('brouillon', { status: 'draft' }),
      recipe('brouillon-complet', { status: 'draft', complete: true }),
      recipe('incomplete', { status: 'draft', complete: false, missing: ['source'] }),
      recipe('prete-incomplete', { complete: false, missing: ['source'] }),
      recipe('sans-statut', { status: '' }),
    ]);
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    const withButton = rows()
      .filter((r) => within(r).queryByRole('button', { name: '+ Ajouter' }) !== null)
      .map((r) => r.textContent);
    expect(withButton).toHaveLength(1);
    expect(withButton[0]).toContain('Prête à ajouter');
  });

  it('le clic montre `ezk recipes add <id>` sans rien lancer ni ouvrir la page', async () => {
    const fetchMock = ok([recipe('20260830104013541', { title: 'Une recette prête' })]);
    const onFocusChange = vi.fn();
    render(view({ onFocusChange }));
    await screen.findByRole('list', { name: 'Recettes' });
    expect(screen.queryByText(/ezk recipes add/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ Ajouter' }));
    expect(within(rows()[0]!).getByRole('status').textContent).toContain('ezk recipes add 20260830104013541');
    expect(onFocusChange).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/recipes/samplerz');
  });

  it('une fois ajoutée et la page relue, la recette affiche « Ajoutée » et le bouton disparaît', async () => {
    const fetchMock = ok([recipe('a', { title: 'Recette a' })]);
    const { unmount } = render(view());
    await screen.findByRole('button', { name: '+ Ajouter' });
    unmount();
    fetchMock.mockImplementation(async () => ({
      status: 200,
      json: async () => ({ state: 'ok', recipes: { catalogue: [recipe('a', { ici: true })], projet: [recipe('a', { dir: '.vectorz/recipes/a' })], comptes: null } }),
    }));
    render(view());
    await screen.findByRole('list', { name: 'Recettes' });
    expect(within(rows()[0]!).getByText('Ajoutée')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '+ Ajouter' })).toBeNull();
  });

  it('changer de projet relit les recettes de ce projet', async () => {
    const fetchMock = ok([]);
    const { rerender } = render(view());
    await screen.findByText('aucune recette publiée');
    rerender(view({ project: { ...project, name: 'muti' } }));
    await waitFor(() => expect(fetchMock).toHaveBeenLastCalledWith('/api/recipes/muti'));
  });

  it('sans données, la vue dit pourquoi au lieu d’une page vide', async () => {
    serve({ state: 'unavailable', reason: 'ezk introuvable' });
    render(view());
    expect(await screen.findByText('recettes indisponibles : ezk introuvable')).toBeTruthy();
  });
});
