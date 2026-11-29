/**
 * Ce que le serveur local relaie à la demande, côté écran (fiches 20261129134050107 et 20261129134050138) :
 * le texte d'une règle, le contenu d'un profil, le corps d'une fiche. Les gardes refusent une réponse
 * mal formée : la carte dit alors « non publié », elle ne devine rien (ADR-086).
 */
import type { FicheDetail, RevueData } from './types.js';

export interface RegleObjet {
  texte: string;
}

export interface ProfilObjet {
  bundles: string[];
  agents: string[];
  skills: string[];
}

export interface FicheCorps {
  file: string;
  enClair: string;
  contexte: string;
  criteres: { texte: string; coche: boolean }[];
  commentVerifier: string;
  /** La revue adverse de la fiche, quand la méthode en publie une (fiche 20261114131615719). */
  revue?: RevueData;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string');

export const isRegleObjet = (v: unknown): v is RegleObjet => isRecord(v) && typeof v.texte === 'string';

export const isProfilObjet = (v: unknown): v is ProfilObjet =>
  isRecord(v) && isStrings(v.bundles) && isStrings(v.agents) && isStrings(v.skills);

const isNullableText = (v: unknown): boolean => v === null || typeof v === 'string';

export const isRevueData = (v: unknown): v is RevueData =>
  isRecord(v) &&
  (v.verdict === null || v.verdict === 'GO' || v.verdict === 'NO-GO') &&
  isNullableText(v.status) &&
  isNullableText(v.date) &&
  isNullableText(v.relecteur) &&
  typeof v.fichier === 'string' &&
  v.fichier !== '';

export const isFicheCorps = (v: unknown): v is FicheCorps =>
  isRecord(v) &&
  typeof v.file === 'string' &&
  typeof v.enClair === 'string' &&
  typeof v.contexte === 'string' &&
  typeof v.commentVerifier === 'string' &&
  (v.revue === undefined || isRevueData(v.revue)) &&
  Array.isArray(v.criteres) &&
  v.criteres.every((c) => isRecord(c) && typeof c.texte === 'string' && typeof c.coche === 'boolean');

/**
 * La liste que la méthode publie ne porte que l'en-tête d'une fiche livrée : son corps se demande alors à
 * la page. Une fiche en cours, ou une livrée dont la liste porte déjà le corps, ne demande rien de plus.
 */
export const corpsAChercher = (fiche: FicheDetail): boolean =>
  fiche.status === 'done' && fiche.enclair.trim() === '' && fiche.ctx.trim() === '' && fiche.crit.length === 0 && fiche.verif.trim() === '';

/** La fiche de la liste, complétée du corps que la méthode rend pour elle (les champs vides de la liste cèdent). */
export function avecCorps(fiche: FicheDetail, corps: FicheCorps): FicheDetail {
  return {
    ...fiche,
    enclair: corps.enClair,
    ctx: corps.contexte,
    crit: corps.criteres.map((c) => c.texte),
    cochees: corps.criteres.map((c) => c.coche),
    verif: corps.commentVerifier,
    ...(corps.file ? { file: corps.file } : {}),
    ...(corps.revue ? { revue: corps.revue } : {}),
  };
}
