/**
 * « Qui l'a livrée » : les sprints et les sessions qui ont livré ou cité les fiches d'une version
 * (fiche 20261130184138720). Un recoupement de ce que la méthode publie déjà, rien de plus : la liste des
 * fiches de la version est `l.livrees`, la MÊME que la page affiche ; les sprints viennent de `lastSprints`,
 * les sessions de `pilotage.sessions`. Une fiche qu'aucun sprint publié ne livre est comptée à part, jamais
 * rangée dans un sprint deviné.
 */
import type { BoardProject, PilotageSession, SprintSummary, VersionLot } from './types.js';

export interface Livraison {
  /** Les sprints publiés qui ont livré au moins une fiche de la version, dans l'ordre de la méthode. */
  sprints: { sprint: SprintSummary; fiches: number }[];
  /** Les sessions closes qui citent au moins une fiche de la version, avec leur rang dans `pilotage.sessions`. */
  sessions: { index: number; session: PilotageSession; fiches: number }[];
  /** Les fiches de la version qu'au moins un sprint publié a livrées. */
  reliees: number;
  /** Les fiches livrées de la version : la même liste que la page. */
  total: number;
  /** Combien de sprints la méthode a publiés ; `null` quand elle n'en publie aucun. */
  sprintsPublies: number | null;
}

export function livraisonDeVersion(lot: VersionLot, project: BoardProject): Livraison {
  const ids = new Set(lot.livrees);
  const published = project.lastSprints ?? null;
  const sprints = (published ?? [])
    .map((sprint) => ({ sprint, fiches: sprint.livrees.filter((f) => ids.has(f.id)).length }))
    .filter((s) => s.fiches > 0);
  const reliees = new Set((published ?? []).flatMap((s) => s.livrees.map((f) => f.id).filter((id) => ids.has(id))));
  const sessions = (project.pilotage?.sessions ?? [])
    .map((session, index) => ({ index, session, fiches: new Set(session.fiches.filter((id) => ids.has(id))).size }))
    .filter((s) => s.fiches > 0);
  return { sprints, sessions, reliees: reliees.size, total: ids.size, sprintsPublies: published === null ? null : published.length };
}
