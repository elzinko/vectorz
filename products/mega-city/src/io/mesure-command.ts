/**
 * `ezk mesure run` — la commande, sans le processus (fiche 20261212140709101, ADR-091).
 *
 *   ezk mesure run <metrique> [--depuis AAAA-MM-JJ] [--jusqu-a AAAA-MM-JJ] [--json] [--root <projet>]
 *   ezk mesure check [--write] [--contexte <mot>] [--out <dossier>] [--compte-rendu <fichier.json>] [--root <projet>]
 *                                                                     (fiches 20261212140709207, 20261212140709314)
 *   ezk mesure show [--json] [--root <projet>]
 *
 * `check` calcule le verdict de chaque promesse de rétro ; avec `--write`, il range un relevé
 * `docs/mesures/<date>-<heure>-<contexte>.json`, jamais réécrit. `show` relit le dernier relevé.
 * La clôture de sprint passe `--out` (le relevé part dans un dossier temporaire, puis dans le commit du
 * compte rendu) et `--compte-rendu` (le compte rendu JSON pas encore rangé compte comme la dernière clôture).
 *
 * `run` : avant de mesurer, la commande joue les deux cas de la métrique : une sonde qui ne voit pas son cas
 * rouge, ou qui voit quelque chose dans son cas vert, est refusée. Puis elle lit la source du projet
 * visé et rend la valeur et ses preuves, ou « sans donnée » avec sa raison.
 *
 * Codes : 0 quand la commande répond (« sans donnée » compris, et quels que soient les verdicts) ; 1 pour une
 * métrique inconnue ou refusée, un calcul ou une écriture impossible ; 2 pour une erreur d'usage. Jamais de `process.exit`, jamais de `console` directe.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { type Fenetre, JOUR, jourLocal, mesurer, prouverMetrique } from '../core/mesure.js';
import { ReleveSchema } from '../core/mesure-contract.js';
import { construireReleve, releveVide } from '../core/mesure-releve.js';
import { rendreReleve } from '../core/mesure-rendu.js';
import { CATALOGUE_METHODE, chargerMetrique, idsDuCatalogue } from './mesure-catalogue.js';
import { cloturesDuProjet, livraisonsDuProjet, sondeDuProjet } from './mesure-entrees.js';
import { type Lecture, lireSource } from './mesure-git.js';
import { MESURES_DIR, dernierReleve, ecrireReleve, nomDeReleve, normaliserContexte, texteDeReleve } from './mesure-releves.js';
import { readCaptures } from './retro-sprints-load.js';

export interface MesureRun {
  verb: string;
  args: string[];
  /** Le projet visé, absolu. */
  root: string;
  out(text: string): void;
  err(text: string): void;
  /** Le catalogue des métriques ; défaut : celui de la méthode. */
  catalogue?: string;
  /** Aujourd'hui, à l'heure locale : la fin de fenêtre par défaut de `run`. */
  aujourdhui?: string;
  /** L'instant du relevé de `check` ; défaut : maintenant. */
  maintenant?: Date;
  /** L'adaptateur de source ; défaut : git. */
  lire?: typeof lireSource;
}

const USAGE_RUN = 'usage : ezk mesure run <metrique> [--depuis AAAA-MM-JJ] [--jusqu-a AAAA-MM-JJ] [--json] [--root <projet>]';
const USAGE_CHECK = 'usage : ezk mesure check [--write] [--contexte <mot>] [--out <dossier>] [--compte-rendu <fichier.json>] [--root <projet>]';
const USAGE_SHOW = 'usage : ezk mesure show [--json] [--root <projet>]';
const USAGE = `${USAGE_RUN}\n       ${USAGE_CHECK.slice('usage : '.length)}\n       ${USAGE_SHOW.slice('usage : '.length)}`;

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

function runRun(run: MesureRun): number {
  const options = lireOptions(run.args);
  if ('erreur' in options) {
    run.err(`${options.erreur}\n${USAGE_RUN}\n`);
    return 2;
  }
  const fenetre: Fenetre = { depuis: options.depuis, jusqu_a: options.jusquA ?? run.aujourdhui ?? jourLocal() };
  // La fin par défaut (aujourd'hui) peut, elle aussi, précéder --depuis : une fenêtre vide rendrait un zéro muet.
  if (fenetre.depuis !== null && fenetre.jusqu_a !== null && fenetre.depuis > fenetre.jusqu_a) {
    run.err(`--depuis ${fenetre.depuis} vient après la fin de la fenêtre (${fenetre.jusqu_a})\n${USAGE_RUN}\n`);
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

type OptionsCheck = { write: boolean; contexte: string; out: string | null; compteRendu: string | null };

function lireOptionsCheck(args: string[]): OptionsCheck | { erreur: string } {
  let write = false;
  let contexte = 'manuel';
  let out: string | null = null;
  let compteRendu: string | null = null;
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i] as string;
    if (a === '--write') {
      write = true;
    } else if (a === '--out' || a === '--compte-rendu') {
      const valeur = args[i + 1];
      i += 1;
      if (valeur === undefined || valeur === '' || valeur.startsWith('-')) return { erreur: `${a} attend un chemin, reçu : ${valeur === undefined ? 'rien' : `« ${valeur} »`}` };
      if (a === '--out') out = resolve(valeur);
      else compteRendu = resolve(valeur);
    } else if (a === '--contexte') {
      const brut = args[i + 1];
      i += 1;
      const mot = brut === undefined || brut.startsWith('-') ? null : normaliserContexte(brut);
      if (mot === null) return { erreur: `--contexte attend un mot (lettres, chiffres, tirets), reçu : ${brut === undefined ? 'rien' : `« ${brut} »`}` };
      contexte = mot;
    } else {
      return { erreur: a.startsWith('-') ? `option inconnue : ${a}` : `argument inattendu : ${a}` };
    }
  }
  if (out !== null && !write) return { erreur: '--out ne sert qu’avec --write' };
  return { write, contexte, out, compteRendu };
}

/** L'instant d'un compte rendu JSON pas encore rangé : son champ `generatedAt`. Illisible : la raison, en mots. */
function instantDuCompteRendu(fichier: string): Date | { erreur: string } {
  let genere: unknown;
  try {
    genere = (JSON.parse(readFileSync(fichier, 'utf8')) as { generatedAt?: unknown }).generatedAt;
  } catch (error) {
    return { erreur: `${fichier} : compte rendu illisible (${error instanceof Error ? error.message : String(error)})` };
  }
  const instant = typeof genere === 'string' ? new Date(genere) : null;
  return instant === null || Number.isNaN(instant.getTime()) ? { erreur: `${fichier} : le compte rendu n’a pas de champ generatedAt valide` } : instant;
}

function runCheck(run: MesureRun): number {
  const options = lireOptionsCheck(run.args);
  if ('erreur' in options) {
    run.err(`${options.erreur}\n${USAGE_CHECK}\n`);
    return 2;
  }
  const enCours = options.compteRendu === null ? null : instantDuCompteRendu(options.compteRendu);
  if (enCours !== null && !(enCours instanceof Date)) {
    run.err(`Calcul impossible : ${enCours.erreur}\n`);
    return 1;
  }
  const precedent = dernierReleve(run.root);
  if (!precedent.ok) {
    run.err(`${precedent.fichier} : le relevé précédent est illisible — ${precedent.raison}\n`);
    return 1;
  }
  const maintenant = run.maintenant ?? new Date();
  let releve;
  try {
    const { captures, illisibles } = readCaptures(run.root);
    const rangees = cloturesDuProjet(run.root, (fichier) =>
      run.err(`Clôture ignorée : docs/sprints/${fichier} est illisible (JSON invalide) ; les fenêtres en clôtures la comptent comme absente.\n`),
    );
    // La clôture en cours n'est pas encore rangée dans docs/sprints/ : sans elle, le relevé ne verrait pas la clôture qui le produit.
    const clotures = enCours === null || rangees.some((d) => d.getTime() === enCours.getTime()) ? rangees : [...rangees, enCours].sort((a, b) => a.getTime() - b.getTime());
    const sonde = sondeDuProjet(run.root, { ...(run.catalogue !== undefined ? { catalogue: run.catalogue } : {}), ...(run.lire !== undefined ? { lire: run.lire } : {}) });
    releve = construireReleve({
      maintenant,
      contexte: options.contexte,
      captures,
      illisibles,
      catalogue: sonde.catalogue,
      ctx: { clotures, livraison: livraisonsDuProjet(run.root), mesurer: sonde.mesurer },
      precedent: precedent.releve,
    });
  } catch (error) {
    run.err(`Calcul impossible : ${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
  const conforme = ReleveSchema.safeParse(releve);
  if (!conforme.success) {
    run.err(`Calcul impossible : le relevé ne respecte pas son contrat (${conforme.error.issues[0]?.message ?? 'invalide'})\n`);
    return 1;
  }
  run.out(rendreReleve(releve));
  if (!options.write) return 0;
  const nom = nomDeReleve(maintenant, options.contexte);
  let ecriture: ReturnType<typeof ecrireReleve>;
  try {
    ecriture = ecrireReleve(options.out ?? join(run.root, MESURES_DIR), nom, releve);
  } catch (error) {
    run.err(`écriture impossible : ${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
  const ecrit = options.out === null ? `${MESURES_DIR}/${nom}` : join(options.out, nom);
  if (ecriture === 'existe') {
    run.err(`Rien n'est écrit : ${ecrit} existe déjà, et un relevé ne se réécrit jamais.\n`);
    return 1;
  }
  run.out(`\nRelevé écrit : ${ecrit}\n`);
  return 0;
}

function runShow(run: MesureRun): number {
  const inconnue = run.args.find((a) => a !== '--json');
  if (inconnue !== undefined) {
    run.err(`${inconnue.startsWith('-') ? 'option inconnue' : 'argument inattendu'} : ${inconnue}\n${USAGE_SHOW}\n`);
    return 2;
  }
  const lu = dernierReleve(run.root);
  if (!lu.ok) {
    run.err(`${lu.fichier} : relevé illisible — ${lu.raison}\n`);
    return 1;
  }
  const releve = lu.releve ?? releveVide();
  run.out(run.args.includes('--json') ? texteDeReleve(releve) : rendreReleve(releve));
  return 0;
}

export function runMesure(run: MesureRun): number {
  switch (run.verb) {
    case 'run':
      return runRun(run);
    case 'check':
      return runCheck(run);
    case 'show':
      return runShow(run);
    default:
      run.err(`verbe inconnu « ${run.verb || ''} » — ${USAGE}\n`);
      return 2;
  }
}
