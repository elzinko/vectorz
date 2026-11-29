/**
 * retro-demandes-load — le bord qui lit les rétros demandées d'un projet (fiche 20261114131617010).
 *
 * Les demandes vivent dans le carnet de rétro, hors de git : `<git-common-dir>/ezk/retro-notes/`, le
 * dossier que tous les worktrees du dépôt partagent (`skills/ezk-retro/scripts/note.sh`). Lecture seule.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { type RetroDemande, demandesEnAttente, parseDemande } from '../core/retro-demandes.js';
import { citationsOf } from '../core/retro-sprints.js';
import { validCaptures } from './retro-sprints-load.js';

/** Le dossier git commun du projet (partagé par ses worktrees), ou `null` hors dépôt. */
function commonDir(root: string): string | null {
  try {
    return execFileSync('git', ['-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

/** Les rétros demandées dont il reste un sprint à relire, la plus ancienne d'abord. */
export function pendingDemandes(root: string): RetroDemande[] {
  const common = commonDir(root);
  if (common === null) return [];
  const dir = join(common, 'ezk', 'retro-notes');
  if (!existsSync(dir)) return [];
  const demandes = readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .flatMap((name) => parseDemande(name, readFileSync(join(dir, name), 'utf8')) ?? []);
  return demandesEnAttente(demandes, citationsOf(validCaptures(root)));
}
