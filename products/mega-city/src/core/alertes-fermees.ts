/**
 * alertes-fermees — le format du fichier des alertes fermées de la cloche. PUR (ADR-0003).
 *
 * En clair : fermer une alerte, c'est la ranger dans `fermees[]` ; `ezk now --json` ne la republie plus.
 * Une alerte fermée le reste tant que son identifiant existe (fiche 20261126170000113). Le fichier est
 * local au projet, jamais committé (voir `io/alertes-fermees.ts` pour l'emplacement).
 */
import { z } from 'zod';
import { ALERT_TYPES } from './now-contract.js';

export const FERMEES_SCHEMA_VERSION = 1;

const FermeeSchema = z.strictObject({
  type: z.enum(ALERT_TYPES),
  id: z.string().min(1),
  fermee: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const FermeesFileSchema = z.strictObject({
  schema_version: z.literal(FERMEES_SCHEMA_VERSION),
  fermees: z.array(FermeeSchema),
});

export type Fermee = z.infer<typeof FermeeSchema>;
export type FermeesFile = z.infer<typeof FermeesFileSchema>;

export const EMPTY_FERMEES: FermeesFile = { schema_version: FERMEES_SCHEMA_VERSION, fermees: [] };

export type ParsedFermees = { ok: true; file: FermeesFile } | { ok: false; reason: string };

/** Lit le fichier ; un JSON cassé ou d'une autre forme est dit, jamais pris pour « rien de fermé ». */
export function parseFermees(text: string): ParsedFermees {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { ok: false, reason: `JSON illisible : ${(error as Error).message}` };
  }
  const parsed = FermeesFileSchema.safeParse(json);
  return parsed.success ? { ok: true, file: parsed.data } : { ok: false, reason: 'format inconnu (schema_version 1 attendu)' };
}

export const serializeFermees = (file: FermeesFile): string => `${JSON.stringify(file, null, 1)}\n`;

export const isClosed = (file: FermeesFile, type: string, id: string): boolean =>
  file.fermees.some((f) => f.type === type && f.id === id);

/** Ajoute la fermeture ; déjà fermée = le fichier ne change pas. */
export function withClosed(file: FermeesFile, entry: Fermee): FermeesFile {
  return isClosed(file, entry.type, entry.id) ? file : { ...file, fermees: [...file.fermees, entry] };
}

/** Retire la fermeture ; jamais fermée = le fichier ne change pas. */
export function withoutClosed(file: FermeesFile, type: string, id: string): FermeesFile {
  return { ...file, fermees: file.fermees.filter((f) => !(f.type === type && f.id === id)) };
}
