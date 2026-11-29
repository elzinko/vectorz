/**
 * ezkIdentifier — l'unique validation d'identifiant avant qu'il parte dans une commande de la méthode
 * (fiches 20261129134050107 et 20261129134050138). Liste blanche de caractères, longueur bornée : un
 * identifiant refusé ne lance aucune commande. Le genre d'un objet de la loi est une liste fermée.
 */

export const LAW_GENRES = ['regle', 'bundle', 'profile'] as const;
export type LawGenre = (typeof LAW_GENRES)[number];

const MAX_ID_LENGTH = 120;
/** Des segments alphanumériques (avec `.`, `_`, `-` ensuite) séparés par une barre : ni `..`, ni option, ni chemin absolu. */
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*(\/[A-Za-z0-9][A-Za-z0-9._-]*)*$/;

export const isLawGenre = (value: unknown): value is LawGenre =>
  typeof value === 'string' && (LAW_GENRES as readonly string[]).includes(value);

export type IdentifierCheck = { ok: true; id: string } | { ok: false; message: string };

export function validateIdentifier(value: string | null): IdentifierCheck {
  if (value === null || value === '' || value.length > MAX_ID_LENGTH || !ID_PATTERN.test(value)) {
    return {
      ok: false,
      message: `Identifiant refusé : lettres, chiffres, « . _ - » et « / » seulement, ${MAX_ID_LENGTH} caractères au plus.`,
    };
  }
  return { ok: true, id: value };
}
