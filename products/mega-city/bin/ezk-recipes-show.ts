#!/usr/bin/env tsx
/**
 * `ezk recipes show <id> --json [--root <projet>]` — publie UNE recette entière en données : son
 * front-matter, la source résolue, ses sections en Markdown brut (fiche 20261114131616266, ADR-086).
 *
 * LECTURE SEULE. Codes : 0 publiée · 1 id inconnu (un message, rien sur la sortie standard) · 2 usage.
 * Bord I/O mince : le cœur est dans `src/core/recipe-show.ts` (pur).
 */
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recipeShow } from '../src/core/recipe-show.js';
import { projectRootOrExit } from '../src/io/project-root.js';
import { methodRecipeEntries, projectRecipeEntries } from '../src/io/recipe-entries.js';

const USAGE = 'usage : ezk recipes show <id> --json [--root <projet>]';

const { root: projectRoot, rest } = projectRootOrExit(process.env.INIT_CWD ?? process.cwd());
const words = rest.filter((arg) => arg !== '--json');
const [id, ...extra] = words;
if (id === undefined || id.startsWith('-') || extra.length > 0) {
  console.error(`${USAGE}\nIl faut l'id d'UNE recette (la liste : « ezk recipes »).`);
  process.exit(2);
}
if (!rest.includes('--json')) {
  console.error(`${USAGE}\n« recipes show » ne publie qu'en données : ajoute --json.`);
  process.exit(2);
}

const methodRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const show = recipeShow(
  id,
  { methodEntries: methodRecipeEntries(methodRoot), projectEntries: projectRecipeEntries(projectRoot) },
  { projectRoot, methodRoot, home: homedir() },
);
if (show === null) {
  console.error(`Recette inconnue : « ${id} ». La liste des recettes : « ezk recipes ».`);
  process.exit(1);
}
console.log(JSON.stringify(show, null, 1));
