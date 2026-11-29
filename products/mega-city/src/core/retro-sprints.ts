/**
 * retro-sprints — quels sprints une rétro a relus, et lesquels il reste à relire (fiche 20261114131614801).
 *
 * La clé d'un sprint est le slug de son compte rendu (`docs/sprints/AAAA-MM-JJ-sprint-<slug>.md`). Une
 * capture valide nomme les sprints qu'elle a relus (`sprints:`). Une capture sans ce champ est « non
 * tracée » : on ne sait pas ce qu'elle a relu, on suppose seulement qu'elle a relu ce qui la précède.
 *
 * PUR : aucune I/O. Les bords (`bin/retro-reports.ts`, `bin/retro-captures.ts`, `io/board-show.ts`)
 * lisent les dossiers, passent les captures valides et les NOMS des comptes rendus, et impriment.
 */
import { REPORT_NAME } from './sprint-reports-since.js';

/** Ce que ce module lit d'une capture valide : son nom, sa date, les sprints qu'elle relit. */
export interface CaptureSprints {
  file: string;
  date: string;
  sprints: readonly string[];
  relectures: readonly string[];
}

/** Le slug d'un compte rendu de sprint, ou `undefined` si le nom n'en est pas un. */
export const slugOf = (reportName: string): string | undefined => REPORT_NAME.exec(reportName)?.[2];

const isReport = (name: string): boolean => REPORT_NAME.test(name);

/** Les slugs qu'aucun compte rendu de `docs/sprints/` ne porte. */
export function unknownSprints(slugs: readonly string[], reportNames: readonly string[]): string[] {
  const known = new Set(reportNames.map(slugOf));
  return slugs.filter((slug) => !known.has(slug));
}

/** Pour chaque sprint cité, la capture valide la plus ancienne qui le relit (à date égale, par nom). */
export function citationsOf(captures: readonly CaptureSprints[]): Map<string, string> {
  const out = new Map<string, string>();
  const oldestFirst = [...captures].sort((a, b) => a.date.localeCompare(b.date) || a.file.localeCompare(b.file));
  for (const capture of oldestFirst) {
    for (const slug of capture.sprints) if (!out.has(slug)) out.set(slug, capture.file);
  }
  return out;
}

/**
 * Les comptes rendus qu'aucune capture valide ne cite, triés par nom (donc par date). Une capture
 * « non tracée » borne : un compte rendu daté avant elle est supposé relu par elle. Un compte rendu du
 * jour de cette capture reste listé tant qu'une capture ne le cite pas : sans le champ, on ne peut pas
 * savoir. Une capture tracée ne borne rien : elle dit elle-même ce qu'elle a relu.
 */
export function reportsToReread(captures: readonly CaptureSprints[], reportNames: readonly string[]): string[] {
  const cited = citationsOf(captures);
  const untraced = captures.filter((c) => c.sprints.length === 0).map((c) => c.date);
  const floor = untraced.length === 0 ? undefined : untraced.reduce((a, b) => (a > b ? a : b));
  return reportNames
    .filter((name) => {
      const m = REPORT_NAME.exec(name);
      if (m === null || cited.has(m[2])) return false;
      return floor === undefined || m[1] >= floor;
    })
    .sort();
}

/** Un sprint nommé que la méthode refuse de relire : la capture qui l'a déjà relu. */
export interface RefusedSprint {
  slug: string;
  capture: string;
}

export interface Scope {
  /** Les comptes rendus à relire, triés, ceux des sprints nommés qui existent et sont admis. */
  reports: string[];
  /** Les slugs nommés sans compte rendu. */
  unknown: string[];
  /** Les sprints déjà relus, refusés faute de relecture volontaire. */
  refused: RefusedSprint[];
  /** Les sprints relus exprès (`--relire`) : la trace à noter dans la nouvelle capture. */
  relectures: string[];
}

/**
 * Le périmètre d'une rétro qui nomme ses sprints. Un seul slug inconnu ou refusé vide la liste : la
 * cérémonie ne relit pas une moitié de ce qu'on lui a demandé sans le dire.
 */
export function resolveScope(
  captures: readonly CaptureSprints[],
  reportNames: readonly string[],
  slugs: readonly string[],
  relire: boolean,
): Scope {
  const unknown = unknownSprints(slugs, reportNames);
  const cited = citationsOf(captures);
  const already = slugs.filter((slug) => cited.has(slug));
  const refused = relire ? [] : already.map((slug) => ({ slug, capture: cited.get(slug) as string }));
  const relectures = relire ? already : [];
  if (unknown.length > 0 || refused.length > 0) return { reports: [], unknown, refused, relectures };
  const wanted = new Set(slugs);
  const reports = reportNames.filter((name) => isReport(name) && wanted.has(slugOf(name) as string)).sort();
  return { reports, unknown, refused, relectures };
}
