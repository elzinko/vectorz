/**
 * revue — ce que la méthode publie de la revue adverse d'une fiche. PUR (ADR-0003).
 *
 * En clair : le relecteur laisse un pack `features/reviews/<id>-<slug>/REVIEW.md`. Son en-tête dit GO ou
 * NO-GO (contrat `method-review@0.2`). Ici on lit cet en-tête et on le range dans le champ `revue` de
 * `ezk backlog show --json`. Un pack au contrat `method-review@0.1` n'a pas de verdict : il sort avec
 * `verdict: null`. Pour lui, la méthode déduit le verdict du `status` par la règle d'accord du contrat
 * (`approved` = GO, `changes-requested` = NO-GO) et le dit dans `verdictSource` ; rien n'est lu dans le corps
 * (fiches 20261114131615719 et 20261130184138720).
 *
 * Distinct du POUCE du PO (`verdicts`, `core/verdicts.ts`) : deux champs, deux noms, deux sources.
 */
import { parse } from 'yaml';
import { z } from 'zod';
import { VERDICT_OF_STATUS } from '../review/contract.js';

const RELECTEUR_VERDICTS = ['GO', 'NO-GO'] as const;
const PACK_STATUSES = ['ready-for-review', 'changes-requested', 'approved'] as const;
const VERDICT_SOURCES = ['verdict', 'status'] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Le dossier des packs, relatif à la racine du projet. */
export const REVIEWS_DIR = 'features/reviews';

export const RevueSchema = z.strictObject({
  verdict: z
    .enum(RELECTEUR_VERDICTS)
    .nullable()
    .describe("Le verdict du RELECTEUR (`method-review@0.2`) ; null pour un pack au contrat 0.1 ou pas encore jugé. Ce n'est pas le pouce du PO."),
  verdictSource: z
    .enum(VERDICT_SOURCES)
    .nullable()
    .describe("D'où vient le verdict : `verdict` (écrit par le relecteur, 0.2) ou `status` (déduit du statut d'un pack 0.1 par la règle d'accord du contrat) ; null sans verdict."),
  status: z
    .enum(PACK_STATUSES)
    .nullable()
    .describe("Le `status` écrit en tête du pack ; null s'il manque ou n'est pas l'un des trois."),
  date: z.string().nullable().describe('Jour du verdict (`AAAA-MM-JJ`), null sans verdict.'),
  relecteur: z.string().nullable().describe('Qui a rendu le verdict (`ezk-reviewer`, `codex`, `po`…), null sans verdict.'),
  fichier: z.string().describe('La dernière revue de la fiche (`REVIEW.md`), relatif à la racine du projet.'),
});

export type Revue = z.infer<typeof RevueSchema>;

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---/;

function headerOf(text: string): Record<string, unknown> {
  const raw = FRONT_MATTER.exec(text)?.[1];
  if (raw === undefined) return {};
  try {
    const parsed: unknown = parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const oneOf = <T extends string>(allowed: readonly T[], value: unknown): T | null =>
  allowed.find((a) => a === value) ?? null;

/**
 * La revue d'une fiche, depuis le texte de son `REVIEW.md` et son chemin. Le relecteur et la date ne se
 * lisent que dans un pack `method-review@0.2`. Un pack 0.1 n'a pas de verdict écrit : il reçoit celui que
 * son statut porte, marqué `verdictSource: 'status'` ; relecteur et date restent null.
 */
export function revueOf(text: string, fichier: string): Revue {
  const header = headerOf(text);
  const status = oneOf(PACK_STATUSES, header.status);
  const written = header.schema === 'method-review@0.2' ? oneOf(RELECTEUR_VERDICTS, header.verdict) : null;
  const deduced = header.schema === 'method-review@0.1' && status !== null ? VERDICT_OF_STATUS[status] : null;
  const verdict = written ?? deduced;
  const judged = written !== null;
  const relecteur = typeof header.relecteur === 'string' && header.relecteur !== '' ? header.relecteur : null;
  const date = typeof header.date === 'string' && DAY.test(header.date) ? header.date : null;
  return {
    verdict,
    verdictSource: written !== null ? 'verdict' : deduced !== null ? 'status' : null,
    status,
    date: judged ? date : null,
    relecteur: judged ? relecteur : null,
    fichier,
  };
}

/** Le dossier d'un pack porte l'id de la fiche, puis un slug : `<id>-<slug>` ou `<id>`. */
export function ficheIdOfReviewDir(name: string): string | null {
  return /^(\d{4,20})(?:-|$)/.exec(name)?.[1] ?? null;
}
