import type { ReviewMode, TokensSummary } from './types.js';

export interface UsageEvent {
  ts: string;
  sessionId: string;
  inputTokens: number;
  outputTokens: number;
  /** Jetons de cache lus / créés — à part de l'entrée neuve. Optionnels : un relevé sans cache vaut 0. */
  cacheRead?: number;
  cacheCreation?: number;
}

/**
 * Mode de revue du run DÉDUIT de la config (fiche 20261017110956989, ADR-0059/0060). PUR. `pr` coupé =
 * tout-local (revue `ezk-reviewer` + squash local) ; `pr` actif = PR ouverte, Codex en filet. Le mode
 * ne distingue que l'ouverture d'une PR : Codex est un bot externe à zéro jeton côté vectorz.
 */
export function reviewMode(caps: { pr: boolean }): ReviewMode {
  return caps.pr ? 'pr-codex' : 'local';
}

function sumTokens(events: readonly UsageEvent[]): {
  inputTokens: number;
  outputTokens: number;
  cacheRead: number;
  cacheCreation: number;
  totalTokens: number;
} {
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheRead = 0;
  let cacheCreation = 0;
  for (const e of events) {
    inputTokens += e.inputTokens;
    outputTokens += e.outputTokens;
    cacheRead += e.cacheRead ?? 0;
    cacheCreation += e.cacheCreation ?? 0;
  }
  // Total brut = les quatre, sans pondération : conserve le total d'avant (où le cache était fondu dans l'entrée).
  return { inputTokens, outputTokens, cacheRead, cacheCreation, totalTokens: inputTokens + outputTokens + cacheRead + cacheCreation };
}

/**
 * Tokens au grain sprint, best-effort : fenêtrage des `message.usage` entre les
 * frontières du sprint. Intervalle **semi-ouvert** `(startTs, endTs]` : le point de
 * frontière (un checkpoint) appartient au sprint qui se TERMINE là, jamais aux deux —
 * sans quoi un événement pile sur un checkpoint partagé fuirait dans deux sprints.
 * Si la fenêtre est VIDE (décalage
 * d'horloge, session à cheval sur deux sprints, etc.), repli HONNÊTE au grain
 * session : somme de TOUS les événements fournis (le run entier), étiqueté
 * `grain: 'session'` avec une note expliquant le repli — jamais un total sprint
 * silencieusement faux.
 */
/** Où la source a cherché les transcripts, et si cet endroit existe. */
export interface TranscriptSourceStatus {
  location: string;
  found: boolean;
}

/**
 * Sans aucun relevé, la note dit où la mesure a cherché : un dossier absent n'est pas un sprint
 * sans consommation (fiche 20261008182705779 — des semaines de « 0 » muets).
 */
function noUsageNote(source: TranscriptSourceStatus): string {
  return source.found
    ? `aucun message.usage dans les transcripts de ${source.location} — jetons non mesurés.`
    : `aucun transcript dans ${source.location} — jetons non mesurés.`;
}

export function attributeTokens(
  events: readonly UsageEvent[],
  window: { startTs: string; endTs: string },
  source?: TranscriptSourceStatus,
): TokensSummary {
  if (events.length === 0 && source) {
    return { grain: 'session', ...sumTokens(events), note: noUsageNote(source) };
  }
  const inWindow = events.filter((e) => e.ts > window.startTs && e.ts <= window.endTs);
  if (inWindow.length > 0) {
    return { grain: 'sprint', ...sumTokens(inWindow) };
  }
  return {
    grain: 'session',
    ...sumTokens(events),
    note: 'fenêtrage sprint vide (aucun message.usage dans la fenêtre) — repli au grain session (total du run).',
  };
}
