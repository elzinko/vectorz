/**
 * ezkRevue — la revue adverse d'une fiche, telle que la méthode la publie dans `ezk backlog show --json`
 * (champ `revue`, fiche 20261114131615719). Lue sans confiance aveugle : un champ absent, nul ou mal formé
 * donne `undefined`, et l'écran dit « non publié ». Rien n'est déduit : un pack sans verdict garde son
 * `status`, jamais un GO deviné. Le verdict du relecteur n'est pas le pouce du PO (`verdict` de la fiche).
 */
import type { RevueData } from './planTypes.js';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const textOrNull = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

export function readRevue(value: unknown): RevueData | undefined {
  if (!isRecord(value)) return undefined;
  const fichier = textOrNull(value.fichier);
  if (fichier === null) return undefined;
  return {
    verdict: value.verdict === 'GO' || value.verdict === 'NO-GO' ? value.verdict : null,
    status: textOrNull(value.status),
    date: textOrNull(value.date),
    relecteur: textOrNull(value.relecteur),
    fichier,
  };
}
