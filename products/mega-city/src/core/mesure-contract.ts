/**
 * mesure-contract — le CONTRAT JSON de `ezk mesure show --json`, qui est aussi la forme d'un relevé
 * rangé dans `docs/mesures/` (fiche 20261212140709207, ADR-091). PUR.
 *
 * En clair : un relevé dit, à un instant, où en est chaque promesse de rétro. La méthode le publie ;
 * mission control l'affiche sans rien calculer (ADR-086).
 *
 * Le format est décrit UNE fois, ici, en zod ; le schéma JSON rangé dans `contracts/mesure-show/`
 * en est tiré (`pnpm board:contract --write`). Même règle de version que les autres contrats :
 * `schema_version` monte quand un champ disparaît ou change de sens, jamais pour un champ ajouté.
 */
import { z } from 'zod';
import { HORLOGES, JUGES } from './promesse.js';
import { VERDICTS } from './verdict.js';

export const MESURE_SHOW_SCHEMA_VERSION = 1;

const Nombre = z.number().int().min(0);

const PromesseReleveSchema = z.strictObject({
  /** `<chemin de la capture>#<rang>`, comme l'id des alertes `proposition-retro`. */
  id: z.string(),
  capture: z.string(),
  rang: z.number().int().min(1),
  proposition: z.string(),
  mesure: z.string(),
  metrique: z.string().nullable(),
  seuil: z.union([z.strictObject({ max: Nombre }), z.strictObject({ min: Nombre })]).nullable(),
  fenetre: z.strictObject({ n: z.number().int().min(1), horloge: z.enum(HORLOGES), ecoule: Nombre.nullable() }),
  depart: z.union([z.literal('decision'), z.strictObject({ livraison: z.string() })]),
  depart_date: z.string().nullable(),
  juge: z.enum(JUGES),
  raison_juge: z.string().nullable(),
  verdict: z.enum(VERDICTS),
  valeur: z.number().nullable(),
  preuves: z.array(z.string()),
  sans_donnee: z.string().nullable(),
  /** Le jour où un verdict définitif est tombé (`tenue`, `ratee`, `a-juger`) ; `null` sinon. */
  tombe_le: z.string().nullable(),
});

const MetriqueReleveSchema = z.strictObject({
  id: z.string(),
  en_clair: z.string(),
  sonde: z.string(),
  couche: z.literal('methode'),
  /** Relatif à la racine du dépôt de la méthode, comme `regles[].fichier` de `ezk law show --json`. */
  fichier: z.string(),
  /** Les ids des promesses qui s'appuient sur cette métrique. */
  promesses: z.array(z.string()),
  /** Ce que la métrique a vu depuis le relevé précédent ; `depuis` vaut `null` sans relevé précédent. */
  fenetre: z.strictObject({ depuis: z.string().nullable(), jusqu_a: z.string() }),
  valeur: z.number().nullable(),
  preuves: z.array(z.string()),
  sans_donnee: z.string().nullable(),
});

const AOutillerSchema = z.strictObject({
  id: z.string(),
  capture: z.string(),
  rang: z.number().int().min(1),
  proposition: z.string(),
  mesure: z.string(),
});

const CaptureIllisibleSchema = z.strictObject({ capture: z.string(), raison: z.string() });

export const ReleveSchema = z.strictObject({
  schema_version: z.literal(MESURE_SHOW_SCHEMA_VERSION),
  /** `null` : aucun relevé encore écrit. `date` est l'instant local, `AAAA-MM-JJTHH:MM:SS±HH:MM`. */
  releve: z.strictObject({ date: z.string(), contexte: z.string() }).nullable(),
  promesses: z.array(PromesseReleveSchema),
  metriques: z.array(MetriqueReleveSchema),
  a_outiller: z.array(AOutillerSchema),
  captures_illisibles: z.array(CaptureIllisibleSchema),
});

export type Releve = z.infer<typeof ReleveSchema>;
export type PromesseReleve = Releve['promesses'][number];
export type MetriqueReleve = Releve['metriques'][number];
export type AOutiller = Releve['a_outiller'][number];

/** Le contrat de `ezk mesure show --json`. */
export const MesureShowSchema = ReleveSchema;
export type MesureShow = Releve;
