/**
 * recipeImplementations — où une recette est implémentée (fiche 20261114131616451, ADR-086). La méthode
 * publie la source résolue ; elle ne connaît pas les projets de cop1. Le croisement se fait ici, avec la
 * racine de chaque projet inscrit : un projet l'implémente si sa racine contient la source.
 */

import { type RecipeShowSnapshot, isRecipeId } from './ezkRecipeShowSource.js';

export interface ProjectRoot {
  name: string;
  root: string;
}

const withoutTrailingSlash = (path: string): string => path.replace(/\/+$/, '');

/** Les projets dont la racine contient `source` (la racine elle-même comprise), dans l'ordre reçu. */
export function projectsImplementing(
  source: string | null,
  projects: readonly ProjectRoot[],
): string[] {
  if (!source) return [];
  return projects
    .filter(({ root }) => {
      const base = withoutTrailingSlash(root);
      return source === base || source.startsWith(`${base}/`);
    })
    .map(({ name }) => name);
}

/** La réponse du daemon pour une recette : l'identifiant refusé est une erreur claire, le reste suit la lecture. */
export function recipeShowReply(
  id: string,
  snapshot: () => RecipeShowSnapshot,
  projects: readonly ProjectRoot[],
): { status: number; body: unknown } {
  if (!isRecipeId(id))
    return {
      status: 400,
      body: {
        error: 'identifiant de recette refusé : lettres, chiffres, « - » et « _ » seulement',
      },
    };
  const snap = snapshot();
  if (snap.state === 'ok')
    return {
      status: 200,
      body: {
        state: 'ok',
        recipe: snap.recipe,
        implementedIn: projectsImplementing(snap.recipe.source_resolue, projects),
      },
    };
  if (snap.state === 'unavailable')
    return { status: 200, body: { state: 'unavailable', reason: snap.reason } };
  return { status: 200, body: { state: 'loading' } };
}
