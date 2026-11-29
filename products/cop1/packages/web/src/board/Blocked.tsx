/**
 * Les blocages en français (fiche 20261128124923433). La méthode publie la raison d'un blocage en mot brut
 * (`deferred`, `panel`…) ; mission control la traduit par UNE table fermée, et n'invente rien : une raison
 * absente de la table s'affiche telle quelle, en pastille neutre. La table couvre les huit raisons typées de la
 * méthode ; les quatre premières reprennent les mots de la maquette.
 */

/** Les raisons de blocage que l'écran sait dire en français. */
export const BLOCKED_LABEL: Readonly<Record<string, string>> = {
  deferred: 'différée',
  panel: 'attend un panel',
  design: 'attend un design',
  review: 'attend une revue',
  github: 'attend GitHub',
  dependency: 'attend une dépendance',
  oversized: 'trop grosse',
  risky: 'risquée',
};

/** La raison fait-elle partie des huit raisons typées de la méthode ? */
export const isKnownBlocked = (reason: string): boolean => Object.prototype.hasOwnProperty.call(BLOCKED_LABEL, reason);

/** Le mot français d'une raison connue ; sinon la raison telle que publiée. */
export function blockedLabel(reason: string): string {
  return isKnownBlocked(reason) ? (BLOCKED_LABEL[reason] as string) : reason;
}

/** La pastille d'un blocage : rouge quand l'écran le connaît, neutre (et brute) sinon. */
export function BlockedChip({ reason }: { reason: string }): JSX.Element {
  return <span className={isKnownBlocked(reason) ? 'chip crit' : 'chip nt wrap'}>{blockedLabel(reason)}</span>;
}
