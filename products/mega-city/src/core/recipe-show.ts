/**
 * recipe-show — le CORPS d'une recette en données : `ezk recipes show <id> --json`
 * (fiche 20261114131616266, ADR-086). La liste (`ezk recipes --json`) ne porte que neuf champs plats ;
 * ici une seule recette, entière : son front-matter, la source résolue, ses sections en Markdown brut.
 * Le rendu reste à l'écran.
 *
 * PUR : aucune I/O. Le bord (`bin/ezk-recipes-show.ts`) lit les fichiers et passe des entrées déjà lues.
 */
import { z } from 'zod';
import { type ScanEntry, fieldValue, tolerantData } from './recipe-contract.js';
import {
  type ImplementationScope,
  RECIPES_SCHEMA_VERSION,
  RecipeJsonSchema,
  discover,
  recipesContract,
} from './recipe-discovery.js';

const SectionSchema = z.strictObject({
  titre: z.string().describe('Le titre de la section, sans les `##`.'),
  texte: z.string().describe('Le texte de la section en Markdown brut, sans le titre.'),
});

/** `ezk recipes show <id> --json` : une recette entière (contrat `recipes`, même version que la liste). */
export const RecipeShowSchema = z.strictObject({
  schema_version: z.literal(RECIPES_SCHEMA_VERSION),
  ...RecipeJsonSchema.shape,
  composes: z.array(z.string()).describe('Les recettes que celle-ci compose (leurs noms de fichier) ; vide si aucune.'),
  home: z.string().describe('Où la recette vit (`central`, `project`) ; vide si absent.'),
  created: z.string().describe('La date de création (AAAA-MM-JJ) ; vide si absente.'),
  updated: z.string().describe('La date de dernière mise à jour (AAAA-MM-JJ) ; vide si absente.'),
  sections: z
    .array(SectionSchema)
    .describe('Les sections « ## » du corps, dans l’ordre du fichier (le gabarit en fixe dix) ; vide pour une déclaration de projet.'),
});
export type RecipeShow = z.infer<typeof RecipeShowSchema>;

const FRONT_MATTER = /^﻿?\s*---\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/;
const FENCE = /^\s*(```|~~~)/;

/** Les sections « ## » d'un texte de recette, dans l'ordre. Un « ## » dans un bloc de code n'ouvre rien. */
export function recipeSections(recipeMd: string): { titre: string; texte: string }[] {
  const sections: { titre: string; lines: string[] }[] = [];
  let inFence = false;
  for (const line of recipeMd.replace(FRONT_MATTER, '').split(/\r?\n/)) {
    if (FENCE.test(line)) inFence = !inFence;
    const heading = inFence ? null : /^##\s+(.+?)\s*$/.exec(line);
    if (heading) sections.push({ titre: heading[1], lines: [] });
    else sections.at(-1)?.lines.push(line);
  }
  return sections.map(({ titre, lines }) => ({ titre, texte: lines.join('\n').trim() }));
}

/** Une liste du front-matter : `[a, b]` lu en YAML, ou en texte quand le YAML n'est pas strict. */
function listField(value: unknown): string[] {
  const items = typeof value === 'string' ? value.replace(/^\[|\]$/g, '').split(',') : Array.isArray(value) ? value : [];
  return items.map((item) => String(item).trim()).filter((item) => item !== '');
}

export interface RecipeShowInput {
  /** Les recettes de la méthode, déjà lues (`recipes/*.md`). */
  methodEntries: ScanEntry[];
  /** Les recettes déclarées dans le projet, déjà lues (dossiers à `RECIPE.md`). */
  projectEntries: ScanEntry[];
}

/**
 * La recette d'id `id`, entière : le catalogue de la méthode d'abord (c'est lui qui porte un corps),
 * puis les déclarations du projet. `null` si l'id est inconnu : jamais une recette devinée.
 */
export function recipeShow(id: string, input: RecipeShowInput, scope: ImplementationScope): RecipeShow | null {
  const contract = recipesContract(
    { methodRecipes: discover(input.methodEntries), projectRecipes: discover(input.projectEntries) },
    scope,
  );
  const fromMethod = contract.catalogue.find((r) => r.id === id);
  const recipe = fromMethod ?? contract.projet.find((r) => r.id === id);
  if (!recipe) return null;
  const entries = fromMethod ? input.methodEntries : input.projectEntries;
  const recipeMd = entries.find((e) => e.dir === recipe.dir)?.recipeMd ?? '';
  const data = tolerantData(recipeMd);
  return {
    schema_version: RECIPES_SCHEMA_VERSION,
    ...recipe,
    composes: listField(data.composes),
    home: fieldValue(data, 'home'),
    created: fieldValue(data, 'created'),
    updated: fieldValue(data, 'updated'),
    sections: recipeSections(recipeMd),
  };
}
