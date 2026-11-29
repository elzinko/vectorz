/**
 * Ce que le serveur local relaie à la demande, côté écran (fiche 20261129134050107) :
 * le texte d'une règle, le contenu d'un profil. Les gardes refusent une réponse
 * mal formée : la carte dit alors « non publié », elle ne devine rien (ADR-086).
 */
export interface RegleObjet {
  texte: string;
}

export interface ProfilObjet {
  bundles: string[];
  agents: string[];
  skills: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string');

export const isRegleObjet = (v: unknown): v is RegleObjet => isRecord(v) && typeof v.texte === 'string';

export const isProfilObjet = (v: unknown): v is ProfilObjet =>
  isRecord(v) && isStrings(v.bundles) && isStrings(v.agents) && isStrings(v.skills);
