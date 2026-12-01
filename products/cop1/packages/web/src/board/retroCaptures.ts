/**
 * Ce que la méthode publie des rétros capturées (`ezk retro captures --json`, relayé par le daemon).
 * Aucun contrat versionné n'existe encore : les types suivent la sortie actuelle. Les comptes de la page
 * sortent d'ici, jamais d'un zéro inventé : un compte absent s'écrit « non publié ».
 */
import { shellQuote } from './AddProjectModal.js';

export type RetroStatus ='✅' | '❌' | '⏳';

export interface RetroAction {
  proposition: string;
  kind: string;
  target?: string;
  by: string[];
  status: RetroStatus;
  decision: string;
  date?: string;
  /** La mesure publiée par la méthode ; `''` ou absente : l'écran la cherche dans le texte de la capture. */
  mesure?: string;
}

export interface RetroCapture {
  file: string;
  date: string;
  theme: string;
  scope: string;
  participants: string[];
  /** Les sprints relus, par le slug de leur compte rendu ; absent ou vide = « non tracés » (fiche 20261114131614801). */
  sprints?: string[];
  actions: RetroAction[];
}

export interface RetroProblem {
  file: string;
  where: string;
  message: string;
}

export interface RetroCaptures {
  captures: RetroCapture[];
  problems: RetroProblem[];
}

/** La plus récente d'abord ; à date égale, le nom de fichier départage. */
export const newestFirst = (captures: RetroCapture[]): RetroCapture[] =>
  [...captures].sort((a, b) => b.date.localeCompare(a.date) || b.file.localeCompare(a.file));

const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

/** Les décisions que le PO doit ENCORE prendre : les propositions en attente (⏳). La méthode ne publie que ✅, ❌ et ⏳. */
export const pendingDecisions = (actions: RetroAction[]): number => actions.filter((a) => a.status === '⏳').length;

/**
 * Les deux commandes qui écrivent la décision du PO sur une proposition (`ezk retro decide`, fiche 20261130184137614).
 * `rank` est celui que la commande attend : le rang dans `actions` de la capture, à partir de 1, dans l'ordre
 * publié. La phrase reste à compléter : la décision est celle du PO, pas la nôtre.
 */
export function decideCommands(file: string, rank: number): { accept: string; reject: string } {
  const command = (verb: 'accept' | 'reject'): string => `ezk retro decide ${shellQuote(file)} ${rank} ${verb} --decision "<ta décision>"`;
  return { accept: command('accept'), reject: command('reject') };
}

/** L'info-bulle de la pastille : la règle, dite une fois, la même partout. */
const DECISIONS_HINT = 'Propositions de cette rétro que le PO doit encore trancher. Sans pastille : tout est tranché.';

/** La pastille « N décisions PO » : un seul calcul pour la liste Rétros, la page d'une rétro et la carte « Dernière rétro ». */
export function decisionsChip(actions: RetroAction[]): { text: string; title: string } | undefined {
  const n = pendingDecisions(actions);
  return n > 0 ? { text: plural(n, 'décision PO', 'décisions PO'), title: DECISIONS_HINT } : undefined;
}

/** « 3 propositions · 1 écartée par le PO · 2 en attente » : seuls les états présents sont dits. */
export function proposalsPhrase(actions: RetroAction[]): string {
  if (actions.length === 0) return 'propositions non publiées';
  const count = (s: RetroStatus): number => actions.filter((a) => a.status === s).length;
  const parts = [plural(actions.length, 'proposition', 'propositions')];
  if (count('✅') > 0) parts.push(plural(count('✅'), 'adoptée', 'adoptées'));
  if (count('❌') > 0) parts.push(`${plural(count('❌'), 'écartée', 'écartées')} par le PO`);
  if (pendingDecisions(actions) > 0) parts.push(`${pendingDecisions(actions)} en attente`);
  return parts.join(' · ');
}

const isRetroCaptures = (value: unknown): boolean => Array.isArray((value as Partial<RetroCaptures> | null | undefined)?.captures);

/** Comment lire les captures auprès du daemon : partagé par la page Rétros et la tuile « Dernière rétro ». */
export const RETROS_READING = {
  path: 'retros',
  field: 'retros',
  isUsable: isRetroCaptures,
  incompleteReason: 'contrat des rétros incomplet (captures absentes)',
};
