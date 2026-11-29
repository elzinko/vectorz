/**
 * recit-entete — l'en-tête structuré d'un récit de session (fiche 20261114131614243). PUR (ADR-0003).
 *
 * En clair : un récit de session (`docs/sessions/`) ouvre par un bloc YAML entre deux `---` : sa
 * branche, sa période, les numéros des sprints joués et leurs comptes rendus. Ce module le LIT
 * (le chargeur `loaders/runs.ts`, pour `ezk board show --json`), l'ÉCRIT (`renderEntete`) et en
 * EXTRAIT les faits (`enteteFacts`) du journal de branche et des comptes rendus de sprint.
 *
 * Règle de fond : une donnée absente vaut `null` ou `[]`, jamais 0 ni une valeur devinée. Un ancien
 * récit, sans en-tête, passe donc en mode dégradé, sans erreur.
 */
import { parse } from 'yaml';
import type { SprintListed } from './sprint-report-summary.js';

/** Ce que le récit dit de lui-même, tel que l'écran le lit. */
export interface RecitEntete {
  branche: string | null;
  /** Début de la session, `AAAA-MM-JJ` (le jour d'ouverture du journal) ou ISO 8601. */
  debut: string | null;
  /** Fin de la session, même format. */
  fin: string | null;
  /** Durée entre `debut` et `fin` ; `null` si elle n'est pas mesurable (jamais 0). */
  dureeMs: number | null;
  /** Numéros continus des sprints joués, tels que `board show` les publie. */
  sprints: number[];
  /** Chemins `docs/sprints/…` des comptes rendus de ces sprints. */
  comptesRendus: string[];
}

/** Les faits qu'un script sort du journal de branche : l'en-tête, sans la durée (qui se calcule). */
export type EnteteFacts = Omit<RecitEntete, 'dureeMs'>;

const FRONT_MATTER = /^---[ \t]*\r?\n([\s\S]*?)\r?\n?---[ \t]*(?:\r?\n|$)/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/;

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
const date = (v: unknown): string | null => {
  const s = text(v);
  return s !== null && ISO_DATE.test(s) && !Number.isNaN(Date.parse(s)) ? s : null;
};
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.flatMap((x) => text(x) ?? []) : []);
const numbers = (v: unknown): number[] =>
  Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x) && (x as number) > 0) : [];

/** La durée entre deux dates ; `null` sans l'une des deux, si l'une est illisible, ou si elle n'est pas positive. */
export function dureeMs(debut: string | null, fin: string | null): number | null {
  if (debut === null || fin === null) return null;
  const ms = Date.parse(fin) - Date.parse(debut);
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/** Lit l'en-tête d'un récit. Sans en-tête, ou illisible : tout vaut `null` ou `[]`. */
export function parseEntete(recit: string): RecitEntete {
  const block = FRONT_MATTER.exec(recit)?.[1];
  let data: Record<string, unknown> = {};
  if (block !== undefined) {
    try {
      const parsed: unknown = parse(block);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) data = parsed as Record<string, unknown>;
    } catch {
      // Un en-tête illisible ne fait pas tomber le récit : il est publié sans ses champs.
    }
  }
  const debut = date(data.debut);
  const fin = date(data.fin);
  return {
    branche: text(data.branche),
    debut,
    fin,
    dureeMs: dureeMs(debut, fin),
    sprints: numbers(data.sprints),
    comptesRendus: strings(data.comptesRendus),
  };
}

const lineValue = (journal: string, pattern: RegExp): string | null => pattern.exec(journal)?.[1]?.trim() || null;

/**
 * Les faits de l'en-tête, tirés du journal de branche (`Branche:`, `Ouvert:`, `Clos:`) et des comptes
 * rendus de sprint. Les sprints retenus : ceux clos sur cette branche, entre l'ouverture et la clôture
 * du journal. Sans branche ou sans ouverture, aucun sprint n'est deviné.
 */
export function enteteFacts(
  journal: string,
  sprints: readonly Pick<SprintListed, 'numero' | 'branche' | 'jour' | 'fichier'>[],
): EnteteFacts {
  const branche = lineValue(journal, /^Branche:[ \t]*(.+)$/m);
  const debut = date(lineValue(journal, /\bOuvert:[ \t]*(\S+)/));
  const fin = date(lineValue(journal, /\bClos:[ \t]*(\S+)/));
  const joues =
    branche === null || debut === null
      ? []
      : sprints
          .filter((s) => s.branche === branche && s.jour >= debut && (fin === null || s.jour <= fin))
          .sort((a, b) => a.numero - b.numero);
  return { branche, debut, fin, sprints: joues.map((s) => s.numero), comptesRendus: joues.map((s) => s.fichier) };
}

/** Une valeur simple ; guillemets seulement si le YAML la lirait autrement (`:`, `#`, crochets…). */
const scalar = (v: string | null): string =>
  v === null ? '' : /[:#[\]{},&*!|>'"%@`]|^\s|\s$/.test(v) ? ` ${JSON.stringify(v)}` : ` ${v}`;
const list = (items: readonly (string | number)[]): string => ` [${items.join(', ')}]`;

/** Le front-matter à écrire en tête d'un nouveau récit. Une donnée absente reste une clé vide. */
export function renderEntete(fiches: readonly string[], facts: EnteteFacts): string {
  return [
    '---',
    `fiches:${fiches.length === 0 ? '' : ` ${fiches.join(', ')}`}`,
    `branche:${scalar(facts.branche)}`,
    `debut:${scalar(facts.debut)}`,
    `fin:${scalar(facts.fin)}`,
    `sprints:${list(facts.sprints)}`,
    `comptesRendus:${list(facts.comptesRendus)}`,
    '---',
    '',
  ].join('\n');
}
