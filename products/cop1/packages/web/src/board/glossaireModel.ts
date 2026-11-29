/**
 * glossaireModel — le glossaire de la méthode (fiche 20261129144920465) : ce que publie
 * `ezk glossaire show --json`, lu à travers le serveur local. CŒUR PUR : aucune définition n'est écrite
 * ici, la liste vient tout entière de la méthode.
 */

export type GlossaireVerdict = 'garder' | 'traduire' | 'supprimer';

export interface GlossaireTerm {
  terme: string;
  enClair: string;
  ouIlJoue: string;
  verdict: GlossaireVerdict;
  /** Le mot Scrum équivalent ; chaîne vide s'il n'y en a pas. */
  scrum: string;
  /** Ce qu'il faut dire à la place, ou la nuance du verdict ; chaîne vide s'il n'y en a pas. */
  conseil: string;
  renvois: string[];
}

export interface GlossaireData {
  termes: GlossaireTerm[];
}

/**
 * Le mot de la pastille de chaque verdict que le contrat publie (`glossaire/v1`) : « garder » n'en a pas,
 * c'est le cas normal. Le test compare ces clés au schéma de la méthode.
 */
export const VERDICT_WORD: Record<GlossaireVerdict, string | null> = {
  garder: null,
  traduire: 'à dire autrement',
  supprimer: 'à éviter',
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isText = (v: unknown): v is string => typeof v === 'string';
const isTerm = (v: unknown): boolean =>
  isRecord(v) &&
  isText(v.terme) &&
  isText(v.enClair) &&
  isText(v.ouIlJoue) &&
  isText(v.verdict) &&
  Object.prototype.hasOwnProperty.call(VERDICT_WORD, v.verdict) &&
  isText(v.scrum) &&
  isText(v.conseil) &&
  Array.isArray(v.renvois) &&
  v.renvois.every(isText);
/** Une liste vide n'est pas un glossaire publié : l'écran dit « non publié », pas un tableau sans ligne. */
const isGlossaire = (v: unknown): boolean => isRecord(v) && Array.isArray(v.termes) && v.termes.length > 0 && v.termes.every(isTerm);

/** Comment lire le contrat que relaie le serveur local : le glossaire de la méthode. */
export const GLOSSAIRE_READING = { path: 'glossaire', field: 'glossaire', isUsable: isGlossaire, incompleteReason: 'glossaire vide ou incomplet' };

/** Minuscules et sans accents : « contrôle » se trouve en tapant « controle ». */
const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Les termes dont le mot ou la définition contient la recherche, dans l'ordre où la méthode les publie. */
export function filterTermes(termes: GlossaireTerm[], query: string): GlossaireTerm[] {
  const q = fold(query.trim());
  if (q === '') return termes;
  return termes.filter((t) => fold(t.terme).includes(q) || fold(t.enClair).includes(q));
}

/** L'adresse d'un terme dans la page : sert à « Renvois » pour faire défiler jusqu'à lui. */
export const termAnchor = (terme: string): string => `gl-${encodeURIComponent(terme)}`;
