/**
 * « Implémentée dans » (fiche 20261114131616451) : la source résolue que la méthode publie, croisée avec
 * la racine de chaque projet inscrit. Le croisement est ici, côté cop1 : la méthode ne connaît pas ses projets.
 */
import { describe, expect, it, vi } from 'vitest';
import type { RecipeShow } from './ezkRecipeShowSource.js';
import { projectsImplementing, recipeShowReply } from './recipeImplementations.js';

const projects = [
  { name: 'vectorz', root: '/home/moi/vectorz' },
  { name: 'muti', root: '/home/moi/muti' },
  { name: 'muti-bis', root: '/home/moi/muti-bis' },
];

describe('projectsImplementing', () => {
  it('nomme chaque projet dont la racine contient la source, projet affiché compris', () => {
    expect(projectsImplementing('/home/moi/muti/recipes/x', projects)).toEqual(['muti']);
    expect(projectsImplementing('/home/moi/vectorz/recipes/x', projects)).toEqual(['vectorz']);
  });

  it('accepte la racine elle-même, jamais un dossier voisin au nom qui commence pareil', () => {
    expect(projectsImplementing('/home/moi/muti', projects)).toEqual(['muti']);
    expect(projectsImplementing('/home/moi/muti-ter/recipes', projects)).toEqual([]);
  });

  it('nomme tous les projets imbriqués qui contiennent la source', () => {
    const nested = [...projects, { name: 'recettes', root: '/home/moi/vectorz/recipes' }];
    expect(projectsImplementing('/home/moi/vectorz/recipes/x', nested)).toEqual([
      'vectorz',
      'recettes',
    ]);
  });

  it('ne dit rien quand la méthode n’a pas résolu la source', () => {
    expect(projectsImplementing(null, projects)).toEqual([]);
    expect(projectsImplementing('', projects)).toEqual([]);
  });

  it('tolère une racine écrite avec une barre finale', () => {
    expect(
      projectsImplementing('/home/moi/muti/x', [{ name: 'muti', root: '/home/moi/muti/' }]),
    ).toEqual(['muti']);
  });
});

describe('recipeShowReply', () => {
  const recipe = { id: 'abc', source_resolue: '/home/moi/muti/recipes/x' } as RecipeShow;

  it('rend la recette avec les projets qui l’implémentent', () => {
    expect(recipeShowReply('abc', () => ({ state: 'ok', at: 0, recipe }), projects)).toEqual({
      status: 200,
      body: { state: 'ok', recipe, implementedIn: ['muti'] },
    });
  });

  it('refuse un identifiant hors liste blanche (400) sans même lire la méthode', () => {
    const read = vi.fn();
    const reply = recipeShowReply('--root', read, projects);
    expect(reply.status).toBe(400);
    expect(read).not.toHaveBeenCalled();
  });

  it('dit « en chargement » ou la raison de l’échec', () => {
    expect(recipeShowReply('abc', () => ({ state: 'loading' }), projects).body).toEqual({
      state: 'loading',
    });
    expect(
      recipeShowReply('abc', () => ({ state: 'unavailable', reason: 'pas de réponse' }), projects)
        .body,
    ).toEqual({
      state: 'unavailable',
      reason: 'pas de réponse',
    });
  });
});
