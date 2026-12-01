/**
 * La page « Catalogue des recettes » (fiche 20261129163317140) : quatre tuiles de chiffres, des cartes en grille,
 * des filtres. Chaque chiffre se compte sur la liste de la grille qu'il résume : cliquer un chiffre montre
 * exactement ce nombre de cartes, même quand les comptes publiés à côté disent autre chose.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CatalogueView } from './CatalogueView.js';
import type { Recipe } from './RecipesView.js';
import { isPublished } from './testing/methodPublished.js';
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
  status: 'draft',
  source: `tools/${id}`,
  dir: `recipes/${id}.md`,
  complete: true,
  missing: [],
  ...over,
});

const serve = (catalogue: Recipe[], projet: Recipe[] = [], comptes: unknown = null) => {
  const fetchMock = vi.fn(async () => ({ status: 200, json: async () => ({ state: 'ok', recipes: { catalogue, projet, comptes } }) }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};
const cards = (): HTMLElement[] => within(screen.getByRole('list', { name: 'Cartes des recettes' })).getAllByRole('listitem');
const tile = (name: string): HTMLElement => screen.getByRole('button', { name });
const status = (): string | null => within(screen.getByRole('group', { name: 'Filtre' }).parentElement as HTMLElement).getByRole('status').textContent;
const open = vi.fn();
const show = async () => {
  render(<CatalogueView project={project} onOpenRecipe={open} />);
  await screen.findByRole('list', { name: 'Cartes des recettes' });
};

/** Seize recettes : 3 prêtes, 13 brouillons dont 5 incomplets, et trois « ici » de trois façons. */
const SIXTEEN = [
  recipe('r1', { status: 'ready', ici: true }),
  recipe('r2', { status: 'draft' }),
  recipe('r3', { status: 'ready' }),
  recipe('r4', { status: 'draft', ici: true }),
  recipe('r5', { status: 'draft', complete: false, missing: ['source'], source: '' }),
  recipe('r6', { status: 'draft', complete: false, missing: ['source'], source: '' }),
  recipe('r7', { status: 'draft', complete: false, missing: ['source'], source: '' }),
  recipe('r8', { status: 'draft', complete: false, missing: ['makes'], source: '' }),
  recipe('r9', { status: 'draft', complete: false, missing: ['source'], source: '' }),
  recipe('r10', { status: 'ready' }),
  ...Array.from({ length: 6 }, (_, i) => recipe(`d${i}`)),
];

describe('CatalogueView', () => {
  it('montre toutes les cartes, avec son titre, son état, « ici » et « fabrique »', async () => {
    serve([recipe('a', { status: 'ready', ici: true, makes: 'Une commande unique' }), recipe('b', { makes: '' })]);
    await show();
    expect(screen.getByRole('heading', { level: 2, name: 'Catalogue des recettes' })).toBeTruthy();
    expect(screen.getByText('2 recettes')).toBeTruthy();
    const [a, b] = cards();
    expect(within(a!).getByText('Recette a')).toBeTruthy();
    expect(within(a!).getByText('prête')).toBeTruthy();
    expect(within(a!).getByText('ici')).toBeTruthy();
    expect(within(a!).getByText('fabrique : Une commande unique')).toBeTruthy();
    expect(within(b!).getByText('brouillon')).toBeTruthy();
    expect(within(b!).queryByText('ici')).toBeNull();
    expect(within(b!).getByText('fabrique : non publié')).toBeTruthy();
  });

  it('chaque tuile montre le nombre de cartes que son clic garde', async () => {
    serve(SIXTEEN);
    await show();
    const wanted = { '3 prêtes': 3, '13 brouillons': 13, '5 incomplètes': 5, '2 implémentées ici': 2 };
    for (const [name, count] of Object.entries(wanted)) {
      fireEvent.click(tile(name));
      expect(cards()).toHaveLength(count);
      expect(status()).toBe(`${count} sur 16 recettes`);
      fireEvent.click(tile(name));
      expect(cards()).toHaveLength(16);
    }
  });

  it('les chiffres suivent la liste affichée, pas des comptes publiés qui la contredisent', async () => {
    const comptes = {
      catalogue: { total: 99, par_statut: { ready: 50, draft: 49 }, completes: 90, incompletes: 9 },
      projet: { total: 7, par_statut: {}, completes: 7, incompletes: 0 },
    };
    serve(SIXTEEN, [], comptes);
    await show();
    expect(tile('3 prêtes')).toBeTruthy();
    expect(tile('13 brouillons')).toBeTruthy();
    expect(tile('5 incomplètes')).toBeTruthy();
    expect(tile('2 implémentées ici')).toBeTruthy();
    expect(screen.getByText('16 recettes')).toBeTruthy();
  });

  it('« implémentée ici » compte aussi une recette que le projet déclare, comme la grille la marque', async () => {
    serve([recipe('a'), recipe('b', { ici: true }), recipe('c')], [recipe('c', { dir: '.vectorz/recipes/c' })]);
    await show();
    fireEvent.click(tile('2 implémentées ici'));
    expect(cards().map((c) => within(c).getByText(/^Recette /).textContent)).toEqual(['Recette b', 'Recette c']);
    fireEvent.click(tile('2 implémentées ici'));
    fireEvent.click(screen.getByRole('button', { name: 'utilisées ici' }));
    expect(cards()).toHaveLength(2);
  });

  it('le filtre « incomplètes » existe : il garde les incomplètes et le compte affiché le suit', async () => {
    serve(SIXTEEN);
    await show();
    expect(status()).toBe('16 sur 16 recettes');
    fireEvent.click(screen.getByRole('button', { name: 'incomplètes' }));
    expect(cards()).toHaveLength(5);
    expect(status()).toBe('5 sur 16 recettes');
    expect(screen.getByRole('button', { name: 'incomplètes' }).getAttribute('aria-pressed')).toBe('true');
    expect(tile('5 incomplètes').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'toutes' }));
    expect(cards()).toHaveLength(16);
  });

  it('« prêtes d’abord » garde toutes les cartes, les prêtes en tête, sans rien perdre', async () => {
    serve(SIXTEEN);
    await show();
    fireEvent.click(screen.getByRole('button', { name: "prêtes d'abord" }));
    const titles = cards().map((c) => within(c).getByText(/^Recette /).textContent);
    expect(titles.slice(0, 3)).toEqual(['Recette r1', 'Recette r3', 'Recette r10']);
    expect(titles).toHaveLength(16);
    expect(status()).toBe('16 sur 16 recettes');
  });

  it('une recette incomplète dit ce qui manque : « source manquante » ou « incomplète »', async () => {
    serve([recipe('s', { complete: false, missing: ['source'] }), recipe('m', { complete: false, missing: ['makes'] })]);
    await show();
    const [s, m] = cards();
    expect(within(s!).getByText('source manquante').getAttribute('title')).toBe('Champs requis absents : source');
    expect(within(m!).getByText('incomplète').getAttribute('title')).toBe('Champs requis absents : makes');
  });

  it('toute la carte ouvre la recette : le titre est du texte, pas un lien', async () => {
    open.mockClear();
    serve([recipe('a', { title: 'Ranger des secrets' })]);
    await show();
    const card = cards()[0]!;
    expect(within(card).queryByRole('link')).toBeNull();
    expect(within(card).queryByRole('button')).toBeNull();
    expect(card.getAttribute('aria-label')).toBe('Ouvrir Ranger des secrets');
    fireEvent.click(within(card).getByText('Ranger des secrets'));
    expect(open).toHaveBeenCalledWith('a', 'Ranger des secrets');
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('« + Ajouter » n’existe que sur une recette prête, complète et pas encore ajoutée ; il montre la commande sans ouvrir la carte', async () => {
    open.mockClear();
    const fetchMock = serve([
      recipe('pret', { status: 'ready' }),
      recipe('brouillon', { status: 'draft' }),
      recipe('incomplet', { status: 'ready', complete: false, missing: ['source'] }),
      recipe('deja', { status: 'ready', ici: true }),
    ]);
    await show();
    const buttons = screen.getAllByRole('button', { name: '+ Ajouter' });
    expect(buttons).toHaveLength(1);
    expect(within(cards()[0]!).getByRole('button', { name: '+ Ajouter' })).toBe(buttons[0]);
    fireEvent.click(buttons[0]!);
    expect(within(cards()[0]!).getByRole('status').textContent).toContain('ezk recipes add pret');
    expect(open).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('un filtre sans carte le dit ; un catalogue vide le dit aussi', async () => {
    serve([recipe('a')]);
    await show();
    fireEvent.click(tile('0 prêtes'));
    expect(screen.getByText('aucune recette ne correspond')).toBeTruthy();
    expect(status()).toBe('0 sur 1 recettes');
    cleanup();
    serve([]);
    render(<CatalogueView project={project} onOpenRecipe={open} />);
    expect(await screen.findByText('aucune recette publiée')).toBeTruthy();
  });

  it('sans réponse du serveur, la page dit pourquoi au lieu d’afficher des zéros', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ state: 'unavailable', reason: 'ezk absent' }) })));
    render(<CatalogueView project={project} onOpenRecipe={open} />);
    expect(await screen.findByText('recettes indisponibles : ezk absent')).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Cartes des recettes' })).toBeNull();
  });
});

describe('CatalogueView — « Proposer une recette » (fiche 20261130184138720)', () => {
  it('montre la commande suggest du skill, avec ses deux chemins à fournir, sans rien lancer', async () => {
    const fetchMock = serve(SIXTEEN);
    await show();
    const calls = fetchMock.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Proposer une recette' }));
    const hint = screen.getByRole('button', { name: 'Proposer une recette' }).closest('.cmdhint') as HTMLElement;
    expect(within(hint).getByRole('status').textContent).toBe('à lancer : /ezk-chef suggest <rapport.json> <récit.md>');
    expect(isPublished('/ezk-chef suggest <rapport.json> <récit.md>')).toBe(true);
    expect(fetchMock.mock.calls.length).toBe(calls);
  });
});
