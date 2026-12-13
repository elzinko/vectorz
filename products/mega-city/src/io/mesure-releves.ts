/**
 * mesure-releves — le bord qui lit et écrit les relevés du mesureur, `docs/mesures/` (fiche
 * 20261212140709207, ADR-091).
 *
 * Un relevé est un fichier JSON daté qu'on n'écrase jamais : un verdict ne se réécrit pas après coup.
 * Le dossier est fixe, comme `docs/sprints/` : il ne bouge pas avec la config `scrum:`.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { type Releve, ReleveSchema } from '../core/mesure-contract.js';
import { releveVide } from '../core/mesure-releve.js';

/** Le dossier des relevés, relatif à la racine du projet. */
export const MESURES_DIR = 'docs/mesures';

const NOM_RELEVE = /^\d{4}-\d{2}-\d{2}-\d{6}-[a-z0-9][a-z0-9-]*\.json$/;

/** Un contexte en minuscules et tirets (`Après clôture` → `apres-cloture`) ; `null` s'il n'en reste rien. */
export function normaliserContexte(brut: string): string | null {
  const mot = brut
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return mot === '' ? null : mot;
}

/** `AAAA-MM-JJ-HHMMSS-<contexte>.json`, à l'heure locale. */
export function nomDeReleve(date: Date, contexte: string): string {
  const deux = (n: number): string => String(n).padStart(2, '0');
  const jour = `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
  return `${jour}-${deux(date.getHours())}${deux(date.getMinutes())}${deux(date.getSeconds())}-${contexte}.json`;
}

export type LectureReleve = { ok: true; releve: Releve; fichier: string } | { ok: true; releve: null; fichier: null } | { ok: false; fichier: string; raison: string };

/** Le dernier relevé du projet, par ordre de nom ; `releve: null` sans relevé ; illisible : le fichier est nommé. */
export function dernierReleve(root: string): LectureReleve {
  const dir = join(root, MESURES_DIR);
  const noms = existsSync(dir) ? readdirSync(dir).filter((n) => NOM_RELEVE.test(n)).sort() : [];
  const nom = noms.at(-1);
  if (nom === undefined) return { ok: true, releve: null, fichier: null };
  const fichier = `${MESURES_DIR}/${nom}`;
  let brut: unknown;
  try {
    brut = JSON.parse(readFileSync(join(dir, nom), 'utf8'));
  } catch (error) {
    return { ok: false, fichier, raison: `JSON illisible (${error instanceof Error ? error.message : String(error)})` };
  }
  const lu = ReleveSchema.safeParse(brut);
  if (!lu.success) {
    const i = lu.error.issues[0];
    return { ok: false, fichier, raison: `ne respecte pas le contrat : ${i?.path.join('.') || '(racine)'} — ${i?.message ?? 'invalide'}` };
  }
  return { ok: true, releve: lu.data, fichier };
}

/** Le texte d'un relevé, au format des exemples des contrats (`JSON.stringify(…, null, 1)`). */
export const texteDeReleve = (releve: Releve): string => `${JSON.stringify(releve, null, 1)}\n`;

/**
 * Écrit le relevé dans `dossier` sans jamais en écraser un (`wx`). `'existe'` : un relevé de ce nom est
 * déjà là, rien n'a été écrit. Le dossier vaut `<projet>/docs/mesures`, ou celui de `check --out`.
 */
export function ecrireReleve(dossier: string, nom: string, releve: Releve): 'ecrit' | 'existe' {
  const fichier = join(dossier, nom);
  mkdirSync(dirname(fichier), { recursive: true });
  try {
    writeFileSync(fichier, texteDeReleve(releve), { flag: 'wx' });
    return 'ecrit';
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return 'existe';
    throw error;
  }
}

/**
 * Le contrat de `ezk mesure show --json` : le dernier relevé tel quel, ou le relevé vide. Un relevé
 * illisible lève : l'appelant (la commande) le dit en code 1.
 */
export function mesureShowData(root: string): Releve {
  const lu = dernierReleve(root);
  if (!lu.ok) throw new Error(`${lu.fichier} : ${lu.raison}`);
  return lu.releve ?? releveVide();
}
