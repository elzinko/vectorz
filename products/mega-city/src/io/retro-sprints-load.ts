/**
 * retro-sprints-load — le bord qui lit, dans un projet, ce que `core/retro-sprints.ts` calcule :
 * les captures VALIDES (nom et en-tête conformes) avec les sprints qu'elles relisent, et les noms des
 * comptes rendus de `docs/sprints/` (fiche 20261114131614801).
 *
 * `ezk retro reports` et `ezk board show --json` passent tous deux par ici : le sprint que l'un
 * déclare relu est celui que l'autre publie comme relu.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { type RetroCapture, isRetroCaptureName, parseRetroCapture } from '../core/retro-capture.js';
import type { CaptureSprints } from '../core/retro-sprints.js';
import { scrumPaths } from '../loaders/project-config.js';
import { SPRINTS_DIR } from './sprint-reports.js';

function namesIn(root: string, sub: string): string[] {
  const dir = join(root, sub);
  return existsSync(dir) ? readdirSync(dir) : [];
}

/** Les noms des comptes rendus de sprint du projet (`docs/sprints/`). */
export const sprintReportNames = (root: string): string[] => namesIn(root, SPRINTS_DIR).filter((n) => n.endsWith('.md'));

/** Toutes les captures du projet : les lisibles en entier, les illisibles par leur fichier (relatif au projet). */
export function readCaptures(root: string): { captures: RetroCapture[]; illisibles: string[] } {
  const rel = scrumPaths(root).retroCaptures;
  const captures: RetroCapture[] = [];
  const illisibles: string[] = [];
  for (const name of namesIn(root, rel).filter(isRetroCaptureName).sort()) {
    const file = `${rel}/${name}`;
    const { capture } = parseRetroCapture(file, readFileSync(join(root, rel, name), 'utf8'));
    if (capture) captures.push(capture);
    else illisibles.push(file);
  }
  return { captures, illisibles };
}

/**
 * Les captures valides du projet, dossier `scrum:` du projet (défaut `docs/captures`). Une capture
 * illisible ou au mauvais nom (le filtre `isRetroCaptureName`) n'en est pas une : elle ne cite aucun sprint. `file` est relatif au projet.
 */
export const validCaptures = (root: string): CaptureSprints[] =>
  readCaptures(root).captures.map((c) => ({ file: c.file, date: c.date, sprints: c.sprints, relectures: c.relectures }));
