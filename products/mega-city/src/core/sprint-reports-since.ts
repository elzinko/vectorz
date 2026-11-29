/**
 * Les noms de la méthode : un compte rendu de sprint et une capture de rétro. Les comptes rendus de
 * toutes les sessions atterrissent dans le même `docs/sprints/` committé : les lister par nom est donc
 * session-agnostique. Ce qu'une rétro doit relire se calcule dans `retro-sprints.ts` (fiche 20261114131614801).
 *
 * PUR : aucune I/O. Les bords (`bin/retro-reports.ts`, `io/board-show.ts`) lisent les dossiers et passent
 * les NOMS de fichiers ici.
 */

/** `AAAA-MM-JJ-retro-<slug>.md` — une capture de rétro. */
const CAPTURE_NAME = /^(\d{4}-\d{2}-\d{2})-retro-.+\.md$/;
/** `AAAA-MM-JJ-sprint-<slug>.md` — un compte rendu de sprint (écrit par `ezk-sprint close`). */
export const REPORT_NAME = /^(\d{4}-\d{2}-\d{2})-sprint-(.+)\.md$/;

/**
 * Ce que la méthode a mené dans un projet (fiche 20261102104443762) : le nombre de comptes rendus de
 * sprint et le nombre de captures de rétro, aux formats ci-dessus. Les noms hors format ne comptent pas.
 * Mission control les affiche par `ezk board show --json` (bloc `historique`, ADR-086).
 */
export function countHistory(
  captureNames: readonly string[],
  reportNames: readonly string[],
): { sprints: number; retros: number } {
  return {
    sprints: reportNames.filter((n) => REPORT_NAME.test(n)).length,
    retros: captureNames.filter((n) => CAPTURE_NAME.test(n)).length,
  };
}
