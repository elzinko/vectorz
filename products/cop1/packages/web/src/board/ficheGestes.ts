/**
 * Les gestes d'une fiche, en mots (fiche 20261128094956152). Mission control n'exécute rien : chaque geste
 * porte la commande que la méthode publie, que l'écran MONTRE avec `CommandHint`. Un geste dont la méthode n'a
 * pas de commande n'existe pas ici : « Lever le blocage » reste absent tant qu'aucune commande ne le fait.
 * Un geste que la méthode REFUSERAIT n'existe pas non plus : `ezk backlog park` refuse une idée jamais groomée
 * et une fiche prête (règle « tenter avant de parker »), il n'est donc offert qu'à une fiche bloquée.
 */
import { isKnownBlocked } from './Blocked.js';
import type { FicheDetail } from './types.js';

export interface Geste {
  key: 'groom' | 'ready' | 'park';
  label: string;
  command: string;
}

/** La raison posée quand le blocage publié sort des raisons typées : la plus neutre de la liste fermée. */
const PARK_FALLBACK = 'deferred';

/** La raison typée d'un blocage : son premier segment avant « — », comme la méthode le lit. */
function parkReason(blocked: string): string {
  const type = (blocked.split(' — ')[0] ?? '').trim();
  return isKnownBlocked(type) ? type : PARK_FALLBACK;
}

const groom = (id: string): Geste => ({ key: 'groom', label: 'Groomer', command: `/ezk-backlog groom ${id}` });
const ready = (id: string): Geste => ({ key: 'ready', label: 'Marquer prête', command: `/ezk-backlog ready ${id}` });
const park = (id: string, reason: string): Geste => ({ key: 'park', label: 'Parker', command: `ezk backlog park ${id} --reason ${reason}` });

/**
 * Les gestes que la méthode accepte pour cette fiche : une idée libre peut être groomée ou marquée prête ;
 * une idée ou une fiche prête BLOQUÉE peut être parkée, avec sa raison. Une fiche prête libre se construit,
 * une fiche en cours, parkée ou livrée n'offre aucun geste.
 */
export function gestesOf(fiche: Pick<FicheDetail, 'id' | 'status' | 'blocked'>): Geste[] {
  if (fiche.status !== 'idea' && fiche.status !== 'ready') return [];
  if (fiche.blocked) return [park(fiche.id, parkReason(fiche.blocked))];
  return fiche.status === 'idea' ? [groom(fiche.id), ready(fiche.id)] : [];
}
