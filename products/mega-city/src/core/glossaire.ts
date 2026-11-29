/**
 * glossaire — le glossaire de la méthode, vérifié puis publié (fiche 20261114131616634).
 * DÉTERMINISTE et PUR (ADR-0003) — la lecture du YAML vit dans src/loaders/method.ts.
 *
 * En clair : `method/glossaire.yml` est la source unique des définitions que mission control affiche
 * derrière ses boutons « i » et dans l'Annuaire. Ce module refuse une déclaration qui mentirait : un
 * terme en double, sans définition, sans lieu, au verdict inconnu, ou un renvoi vers un terme absent.
 * Il en tire le contrat de `ezk glossaire show --json` (ADR-086).
 *
 * Le format est décrit UNE fois, ici, en zod ; `contracts/glossaire/v1/` en est tiré
 * (`pnpm board:contract --write`). `schema_version` monte quand un champ disparaît ou change de sens ;
 * un champ ajouté le laisse tel quel.
 */
import { z } from 'zod';

export const GLOSSAIRE_SCHEMA_VERSION = 1;

export const VERDICTS = ['garder', 'traduire', 'supprimer'] as const;

const TermeSchema = z.strictObject({
  terme: z.string().describe('Le mot, tel qu’il s’écrit à l’écran.'),
  en_clair: z.string().describe('Sa définition en français clair.'),
  ou_il_joue: z.string().describe('Où il joue : un écran, une commande, un dossier ou un chapitre du vocabulaire.'),
  verdict: z.enum(VERDICTS).describe('garder : mot utile · traduire : garder l’idée, dire autrement · supprimer : à éviter.'),
  scrum: z.string().describe("Le mot Scrum équivalent ; '' s'il n'y en a pas."),
  conseil: z.string().describe("Ce qu'il faut dire à la place, ou la nuance du verdict ; '' s'il n'y en a pas."),
  renvois: z.array(z.string()).describe('Les termes voisins, écrits comme dans `terme`.'),
});

export const GlossaireShowSchema = z.strictObject({
  schema_version: z.literal(GLOSSAIRE_SCHEMA_VERSION),
  termes: z.array(TermeSchema),
});

export type GlossaireShow = z.infer<typeof GlossaireShowSchema>;
export type Terme = z.infer<typeof TermeSchema>;

const key = (name: string): string => name.trim().toLowerCase();

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Un terme tel que le YAML le déclare, complété de ses champs facultatifs, ou les erreurs qui le refusent. */
function readTerme(raw: unknown, index: number): { terme?: Terme; errors: string[] } {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const name = text(r.terme);
  const label = name || `terme n°${index + 1}`;
  const errors: string[] = [];
  if (!name) errors.push(`${label} : le mot (terme) manque.`);
  if (!text(r.en_clair)) errors.push(`${label} : la définition (en_clair) manque.`);
  if (!text(r.ou_il_joue)) errors.push(`${label} : le lieu (ou_il_joue) manque.`);
  if (!(VERDICTS as readonly unknown[]).includes(r.verdict)) {
    errors.push(`${label} : verdict « ${String(r.verdict)} » inconnu (${VERDICTS.join(', ')}).`);
  }
  if (errors.length > 0) return { errors };
  return {
    errors,
    terme: {
      terme: name,
      en_clair: text(r.en_clair),
      ou_il_joue: text(r.ou_il_joue),
      verdict: r.verdict as Terme['verdict'],
      scrum: text(r.scrum),
      conseil: text(r.conseil),
      renvois: Array.isArray(r.renvois) ? r.renvois.map(text) : [],
    },
  };
}

/**
 * Les termes du glossaire, validés. Jette UNE erreur qui nomme toutes les fautes : un glossaire
 * faux ne se publie jamais en silence.
 */
export function validateGlossaire(doc: unknown): Terme[] {
  const termes = (doc as { termes?: unknown } | null)?.termes;
  if (!Array.isArray(termes)) throw new Error('glossaire : la liste `termes` manque dans method/glossaire.yml.');

  const reads = termes.map(readTerme);
  const errors = reads.flatMap((r) => r.errors);
  const valid = reads.flatMap((r) => (r.terme ? [r.terme] : []));

  const seen = new Set<string>();
  for (const t of valid) {
    if (seen.has(key(t.terme))) errors.push(`terme en double dans le glossaire : ${t.terme}.`);
    seen.add(key(t.terme));
  }
  for (const t of valid) {
    for (const renvoi of t.renvois.filter((n) => !seen.has(key(n)))) {
      errors.push(`${t.terme} : le renvoi « ${renvoi} » ne désigne aucun terme.`);
    }
  }
  if (errors.length > 0) throw new Error(`glossaire refusé (${errors.length}) :\n- ${errors.join('\n- ')}`);
  return valid;
}

export function buildGlossaireShow(termes: Terme[]): GlossaireShow {
  return { schema_version: GLOSSAIRE_SCHEMA_VERSION, termes };
}

/** La même liste, en texte lisible : une ligne de tête par terme, sa définition dessous. */
export function glossaireInClear(show: GlossaireShow): string {
  const lines = [`En clair : le glossaire compte ${show.termes.length} termes, chacun avec sa définition et son verdict.`];
  for (const t of show.termes) {
    const scrum = t.scrum ? ` (Scrum : ${t.scrum})` : '';
    lines.push('', `${t.terme}${scrum} — ${t.verdict}`, `  ${t.en_clair}`, `  Où : ${t.ou_il_joue}`);
    if (t.conseil) lines.push(`  À retenir : ${t.conseil}`);
  }
  return lines.join('\n');
}
