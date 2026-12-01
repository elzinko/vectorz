/**
 * ezkRevue — la revue adverse d'une fiche, telle que la méthode la publie dans `ezk backlog show --json`
 * (champ `revue`, fiche 20261114131615719). Lue sans confiance aveugle : un champ absent, nul ou mal formé
 * donne `undefined`, et l'écran dit « non publié ». Le lecteur ne déduit rien : le verdict d'un ancien pack
 * est déduit par la méthode, qui le dit dans `verdictSource` (fiche 20261130184138720). Le verdict du relecteur n'est pas le pouce du PO (`verdict` de la fiche).
 */
import type { RevueData } from './planTypes.js';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const textOrNull = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

export function readRevue(value: unknown): RevueData | undefined {
  if (!isRecord(value)) return undefined;
  const fichier = textOrNull(value.fichier);
  if (fichier === null) return undefined;
  const verdict = value.verdict === 'GO' || value.verdict === 'NO-GO' ? value.verdict : null;
  return {
    verdict,
    verdictSource:
      verdict !== null && (value.verdictSource === 'verdict' || value.verdictSource === 'status')
        ? value.verdictSource
        : null,
    status: textOrNull(value.status),
    date: textOrNull(value.date),
    relecteur: textOrNull(value.relecteur),
    fichier,
  };
}
