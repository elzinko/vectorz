/**
 * Un moment du journal de supervision dit en phrase claire, sans identifiant technique. Ce petit module
 * est partagé par la page d'une session et la page d'un sprint (« Dans le journal »), pour qu'aucune des
 * deux ne dépende de l'autre.
 */
import type { TimelineEvent } from './types.js';

/** Les mots d'un point d'arrêt de la méthode, sans son identifiant brut. */
const GATE_WORDS: Record<string, string> = {
  'inter-sprint': 'point entre deux sprints',
  'retro-iteration': 'rétro d’itération',
  blocage: 'blocage remonté au PO',
  ideation: 'cadrage d’une idée',
  'aucune-fiche-ready': 'aucune fiche prête',
  'derive-tokens': 'dérive des jetons',
};

export function momentPhrase(e: TimelineEvent): string {
  if (e.kind === 'lancement') return 'Lancement';
  if (e.title === 'Reprise après le jalon') return 'Reprise';
  const m = /^Jalon (.+)$/.exec(e.title);
  if (!m) return 'Point d’arrêt';
  const id = m[1] ?? '';
  const sprint = /^sprint-(.+)-checkpoint$/.exec(id);
  if (sprint) return `Fin de sprint : ${(sprint[1] ?? '').replace(/-/g, ' ')}`;
  const words = GATE_WORDS[id];
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Point d’arrêt de la méthode';
}
