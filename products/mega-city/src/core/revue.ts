/**
 * revue — ce que la méthode publie de la revue adverse d'une fiche. PUR (ADR-0003).
 *
 * En clair : le relecteur laisse un pack `features/reviews/<id>-<slug>/REVIEW.md`. Son en-tête dit GO ou
 * NO-GO (contrat `method-review@0.2`). Ici on lit cet en-tête et on le range dans le champ `revue` de
 * `ezk backlog show --json`. Un pack au contrat `method-review@0.1` n'a pas de verdict : il sort avec
 * `verdict: null` et son `status`. Rien n'est déduit du statut ni du corps (fiche 20261114131615719).
 *
 * Distinct du POUCE du PO (`verdicts`, `core/verdicts.ts`) : deux champs, deux noms, deux sources.
 */
import { parse } from 'yaml';
import { z } from 'zod';

const RELECTEUR_VERDICTS = ['GO', 'NO-GO'] as const;
const PACK_STATUSES = ['ready-for-review', 'changes-requested', 'approved'] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Le dossier des packs, relatif à la racine du projet. */
export const REVIEWS_DIR = 'features/reviews';

export const RevueSchema = z.strictObject({
  verdict: z
    .enum(RELECTEUR_VERDICTS)
    .nullable()
    .describe("Le verdict du RELECTEUR (`method-review@0.2`) ; null pour un pack au contrat 0.1 ou pas encore jugé. Ce n'est pas le pouce du PO."),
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
 * La revue d'une fiche, depuis le texte de son `REVIEW.md` et son chemin. Le verdict, le relecteur et la
 * date ne se lisent que dans un pack `method-review@0.2` : un 0.1 n'en porte pas, on n'en invente pas.
 */
export function revueOf(text: string, fichier: string): Revue {
  const header = headerOf(text);
  const verdict = header.schema === 'method-review@0.2' ? oneOf(RELECTEUR_VERDICTS, header.verdict) : null;
  const judged = verdict !== null;
  const relecteur = typeof header.relecteur === 'string' && header.relecteur !== '' ? header.relecteur : null;
  const date = typeof header.date === 'string' && DAY.test(header.date) ? header.date : null;
  return {
    verdict,
    status: oneOf(PACK_STATUSES, header.status),
    date: judged ? date : null,
    relecteur: judged ? relecteur : null,
    fichier,
  };
}

/** Le dossier d'un pack porte l'id de la fiche, puis un slug : `<id>-<slug>` ou `<id>`. */
export function ficheIdOfReviewDir(name: string): string | null {
  return /^(\d{4,20})(?:-|$)/.exec(name)?.[1] ?? null;
}
