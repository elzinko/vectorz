/**
 * review-packs — lire la revue adverse de chaque fiche (fiche 20261114131615719). Le bord disque :
 * `features/reviews/<id>-<slug>/REVIEW.md` ; le découpage de l'en-tête vit dans `core/revue.ts`.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ficheIdOfReviewDir, REVIEWS_DIR, type Revue, revueOf } from '../core/revue.js';

/** Cherche la revue d'une fiche ; `null` si elle n'en a pas. */
export type RevueLookup = (ficheId: string) => Revue | null;

/**
 * Les dossiers de packs d'un projet, rangés par id de fiche (un readdir, aucun fichier lu). Si deux
 * dossiers portent le même id, le dernier dans l'ordre alphabétique gagne : le choix est stable.
 */
export function reviewPackLookup(root: string): RevueLookup {
  const dir = join(root, REVIEWS_DIR);
  const dirsById = new Map<string, string>();
  if (existsSync(dir)) {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const id = entry.isDirectory() ? ficheIdOfReviewDir(entry.name) : null;
      if (id !== null && existsSync(join(dir, entry.name, 'REVIEW.md'))) dirsById.set(id, entry.name);
    }
  }
  return (ficheId) => {
    const name = dirsById.get(ficheId);
    if (name === undefined) return null;
    const fichier = `${REVIEWS_DIR}/${name}/REVIEW.md`;
    return revueOf(readFileSync(join(root, fichier), 'utf8'), fichier);
  };
}
