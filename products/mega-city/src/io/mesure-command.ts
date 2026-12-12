/**
 * `ezk mesure run` — la commande, sans le processus (fiche 20261212140709101, ADR-091).
 *
 *   ezk mesure run <metrique> [--depuis AAAA-MM-JJ] [--jusqu-a AAAA-MM-JJ] [--json] [--root <projet>]
 *
 * Avant de mesurer, la commande joue les deux cas de la métrique : une sonde qui ne voit pas son cas
 * rouge, ou qui voit quelque chose dans son cas vert, est refusée. Puis elle lit la source du projet
 * visé et rend la valeur et ses preuves, ou « sans donnée » avec sa raison.
 *
 * Codes : 0 quand la commande répond (« sans donnée » compris) ; 1 pour une métrique inconnue ou
 * refusée ; 2 pour une erreur d'usage. Jamais de `process.exit`, jamais de `console` directe.
 */
import { type Fenetre, JOUR, mesurer, prouverMetrique } from '../core/mesure.js';
import { CATALOGUE_METHODE, chargerMetrique, idsDuCatalogue } from './mesure-catalogue.js';
import { type Lecture, lireSource } from './mesure-git.js';

export interface MesureRun {
  verb: string;
  args: string[];
  /** Le projet visé, absolu. */
  root: string;
  out(text: string): void;
  err(text: string): void;
  /** Le catalogue des métriques ; défaut : celui de la méthode. */
  catalogue?: string;
  /** Aujourd'hui, à l'heure locale : la fin de fenêtre par défaut. */
  aujourdhui?: string;
  /** L'adaptateur de source ; défaut : git. */
  lire?: typeof lireSource;
}

const USAGE = 'usage : ezk mesure run <metrique> [--depuis AAAA-MM-JJ] [--jusqu-a AAAA-MM-JJ] [--json] [--root <projet>]';

/** Le jour local, `AAAA-MM-JJ`. */
export function jourLocal(date: Date = new Date()): string {
  const deux = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

/** Un jour du calendrier, et pas seulement sa forme : `2026-02-30` est refusé. */
function jourValide(jour: string): boolean {
  if (!JOUR.test(jour)) return false;
  const [a, m, j] = jour.split('-').map(Number) as [number, number, number];
  const d = new Date(Date.UTC(a, m - 1, j));
  return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j;
}

type Options = { id: string; depuis: string | null; jusquA: string | null; json: boolean };

function lireOptions(args: string[]): Options | { erreur: string } {
  let id: string | null = null;
  let depuis: string | null = null;
  let jusquA: string | null = null;
  let json = false;
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i] as string;
    if (a === '--json') {
      json = true;
      continue;
    }
    if (a === '--depuis' || a === '--jusqu-a') {
      const valeur = args[i + 1];
      i += 1;
      if (valeur === undefined || !jourValide(valeur)) return { erreur: `${a} attend un jour AAAA-MM-JJ, reçu : ${valeur ?? 'rien'}` };
      if (a === '--depuis') depuis = valeur;
      else jusquA = valeur;
      continue;
    }
    if (a.startsWith('-')) return { erreur: `option inconnue : ${a}` };
    if (id !== null) return { erreur: `une seule métrique à la fois, reçu aussi : ${a}` };
    id = a;
  }
  if (id === null) return { erreur: 'il manque la métrique à mesurer' };
  return { id, depuis, jusquA, json };
}

export function runMesure(run: MesureRun): number {
  if (run.verb !== 'run') {
    run.err(`verbe inconnu « ${run.verb || ''} » — ${USAGE}\n`);
    return 2;
  }
  const options = lireOptions(run.args);
  if ('erreur' in options) {
    run.err(`${options.erreur}\n${USAGE}\n`);
    return 2;
  }
  const fenetre: Fenetre = { depuis: options.depuis, jusqu_a: options.jusquA ?? run.aujourdhui ?? jourLocal() };
  // La fin par défaut (aujourd'hui) peut, elle aussi, précéder --depuis : une fenêtre vide rendrait un zéro muet.
  if (fenetre.depuis !== null && fenetre.jusqu_a !== null && fenetre.depuis > fenetre.jusqu_a) {
    run.err(`--depuis ${fenetre.depuis} vient après la fin de la fenêtre (${fenetre.jusqu_a})\n${USAGE}\n`);
    return 2;
  }
  const catalogue = run.catalogue ?? CATALOGUE_METHODE;
  const chargement = chargerMetrique(options.id, catalogue);
  if (chargement === null) {
    const connues = idsDuCatalogue(catalogue);
    run.err(`Métrique inconnue : « ${options.id} ». Au catalogue : ${connues.length > 0 ? connues.join(', ') : 'aucune'}.\n`);
    return 1;
  }
  if (!chargement.ok) {
    run.err(`Métrique refusée : « ${options.id} » est mal déclarée.\n${chargement.erreurs.map((e) => `  - ${e}`).join('\n')}\n`);
    return 1;
  }
  const { metrique, cas } = chargement.chargee;
  const rates = prouverMetrique(metrique, cas);
  if (rates.length > 0) {
    run.err(`Métrique refusée : la sonde de « ${metrique.id} » rate ses cas.\n${rates.map((r) => `  - ${r}`).join('\n')}\n`);
    return 1;
  }

  const lecture: Lecture = (run.lire ?? lireSource)(metrique.sonde.source, run.root, fenetre);
  const mesure = 'sans_donnee' in lecture ? lecture : mesurer(metrique, lecture.instantane, fenetre);
  const tete = { metrique: metrique.id, en_clair: metrique.en_clair, sonde: metrique.sonde.nom, fenetre };

  if (options.json) {
    run.out(`${JSON.stringify({ ...tete, ...mesure }, null, 2)}\n`);
    return 0;
  }
  run.out(`${metrique.id} — ${metrique.en_clair}\n`);
  run.out(`Fenêtre : ${fenetre.depuis === null ? "du début de l'historique" : `du ${fenetre.depuis}`} au ${fenetre.jusqu_a} (bornes comprises)\n`);
  if ('sans_donnee' in mesure) {
    run.out(`Sans donnée : ${mesure.sans_donnee}\n`);
    return 0;
  }
  run.out(`Valeur : ${mesure.valeur}\n`);
  if (mesure.preuves.length > 0) run.out(`Preuves :\n${mesure.preuves.map((p) => `  - ${p}`).join('\n')}\n`);
  return 0;
}
