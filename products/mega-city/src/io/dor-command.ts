/**
 * `ezk dor check|show|health` — la commande, sans le processus (fiche 20260815080414006, ADR-0016 amendé).
 *
 * `bin/ezk-dor.ts` ne fait que résoudre le projet visé et passer la main ici ; la logique vit dans ce
 * module pour être éprouvée en mémoire. Il rend un code de sortie et écrit par les deux fonctions qu'on
 * lui donne : jamais de `process.exit`, jamais de `console` directe.
 *
 * Frontière (ADR-0001) : la commande range le MÉCANIQUE (section présente, non vide, items mentionnés ;
 * fiches comptées). Elle ne juge jamais le fond d'une réponse : c'est le travail de `groom` et `ready`.
 */
import { readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import {
  type DorManifest,
  MAX_ACCEPTANCE_CRITERIA,
  acceptanceCriteriaCount,
  checkFiche,
  computeHealth,
  parseDorManifest,
  reservationInProse,
} from '../core/dor-manifest.js';
import { DOR_BASE, type DorShow, buildDorShow } from '../core/dor-show.js';
import { DOR_FILE_NAMES, loadDor, writeDorThreshold } from '../loaders/dor.js';
import { PROJECT_CONFIG_DIR } from '../loaders/project-config.js';
import { loadFiches } from '../loaders/fiches.js';
import { collectInProgressIds } from './sessions-collect.js';

export interface DorRun {
  verb: 'check' | 'show' | 'health' | 'threshold';
  /** Les arguments du verbe (`check` : l'id de la fiche). */
  args: string[];
  /** Le projet visé, absolu. */
  root: string;
  out(text: string): void;
  err(text: string): void;
}

const NO_MANIFEST = 'Aucun manifeste DoR (.vectorz/dor.yml absent) : le socle 3+1 seul.';

/**
 * Le rappel de la liste de contrôle (fiche 20261010114133469, règle `development/acceptance-criteria-before-merge`) :
 * un comportement greffé en cours de sprint (ex. des filtres sur une vue) n'est pas « gratuit » — il est
 * une story, ou il reçoit au moins un critère vérifiable, sinon rien ne le teste et un bug file jusqu'à la
 * revue adverse. Pas un moteur : une ligne que le gate répète à chaque `check`.
 */
const BEHAVIOR_REMINDER =
  'Rappel DoR (acceptance-criteria-before-merge) : tout ajout de comportement est une story, ou reçoit au moins un critère d\'acceptation vérifiable avant le ship.';

/** Le manifeste du projet, ou la raison pour laquelle il est inutilisable (déjà formulée). */
function manifestOf(root: string): { manifest: DorManifest; file?: string } | { problem: string } {
  let loaded: ReturnType<typeof loadDor>;
  try {
    loaded = loadDor(root);
  } catch (error) {
    return { problem: error instanceof Error ? error.message : String(error) };
  }
  const parsed = parseDorManifest(loaded?.raw);
  if (!parsed.ok) {
    const where = loaded ? ` (${loaded.file})` : '';
    return { problem: `Manifeste DoR invalide${where} :\n${parsed.errors.map((e) => `  - ${e}`).join('\n')}` };
  }
  return loaded ? { manifest: parsed.manifest, file: loaded.file } : { manifest: parsed.manifest };
}

/** Le manifeste, relatif à la racine du projet ; `null` quand le projet n'en a pas. */
const relativeFile = (root: string, file?: string): string | null => (file ? relative(root, file).split(sep).join('/') : null);

/** Où un projet déclare ses ajouts : le premier nom accepté, dans le dossier de config du projet. */
const DOR_FILE = `${PROJECT_CONFIG_DIR}/${DOR_FILE_NAMES[0]}`;

/** Le socle de la méthode, en une ligne par critère : la même liste que le contrat JSON. */
function printBase(run: DorRun): void {
  run.out(`Socle de la méthode : ${DOR_BASE.length} critères\n`);
  for (const c of DOR_BASE) {
    run.out(`  - ${c.critere} : ${c.doit_contenir}${c.condition ? ` (${c.condition})` : ''}\n`);
  }
}

function show(run: DorRun, manifest: DorManifest, file?: string): number {
  const options = run.args.filter((a) => a !== '--json');
  if (options.length > 0) {
    run.err(`option inconnue : ${options[0]} — usage : ezk dor show [--json] [--root <projet>]\n`);
    return 2;
  }
  if (run.args.includes('--json')) {
    run.out(`${JSON.stringify(buildDorShow(manifest, relativeFile(run.root, file), DOR_FILE), null, 1)}\n`);
    return 0;
  }
  printBase(run);
  if (!file) {
    run.out(`${NO_MANIFEST}\n`);
    return 0;
  }
  run.out(`Manifeste DoR : ${file}\n`);
  run.out(`Slots déclarés : ${manifest.slots.length}\n`);
  for (const slot of manifest.slots) {
    run.out(`  - ${slot.id} : section « ${slot.heading} »\n`);
    run.out(`      question  : ${slot.ask}\n`);
    if (slot.items.length > 0) run.out(`      à balayer : ${slot.items.join(', ')}\n`);
  }
  run.out(`Seuil de lot (health.min-ready) : ${manifest.minReady ?? 'non déclaré'}\n`);
  return 0;
}

function check(run: DorRun, manifest: DorManifest): number {
  const id = run.args[0];
  if (!id) {
    run.err('Usage : ezk dor check <id-de-fiche> [--root <projet>]\n');
    return 2;
  }
  const fiche = loadFiches(run.root).find((f) => f.id === id);
  if (!fiche) {
    run.err(`Fiche « ${id} » introuvable dans features/ de ${run.root}.\n`);
    return 2;
  }
  // Le rappel de comportement ouvre la liste de contrôle d'une fiche : il vaut même sans manifeste
  // de projet (le socle, lui, exige toujours un critère).
  run.out(`${BEHAVIOR_REMINDER}\n`);
  const body = readFileSync(join(run.root, fiche.file), 'utf8');
  // Règle de taille (fiche 20261013013553179) : avertir fort, sans bloquer (soupape PO au groomeur).
  const criteria = acceptanceCriteriaCount(body);
  if (criteria > MAX_ACCEPTANCE_CRITERIA) {
    run.out(
      `  ⚠ taille : ${criteria} critères d'acceptation (seuil ${MAX_ACCEPTANCE_CRITERIA}) — règle « token-economy/fiche-tient-dans-un-sprint ». ` +
        `Envisage un découpage avant ready (soupape PO : groome quand même si ça tient dans un sprint).\n`,
    );
  }
  // Réservation laissée en prose sans `blocked:` typé (fiche 20261015213921103) : un signal, pas un
  // blocage (une fiche qui PARLE de réservations peut déclencher à tort — le groomeur juge, ADR-0001).
  const reservation = reservationInProse(body, fiche.blocked);
  if (reservation.reserved) {
    run.out(
      `  ⚠ réservation en prose : « ${reservation.marker} » dans le corps, mais aucun blocked: typé ne la porte. ` +
        `Si c'est une vraie réservation, pose un blocked: typé (p.ex. panel, design) pour que l'intake l'écarte avant le build ; sinon ignore.\n`,
    );
  }
  if (manifest.slots.length === 0) {
    run.out(`${NO_MANIFEST}\n`);
    return 0;
  }
  const reports = checkFiche(manifest, body);
  run.out(`DoR du projet, fiche ${id} (${fiche.file})\n`);
  let refused = 0;
  for (const r of reports) {
    if (r.state === 'ok') {
      run.out(`  ${r.slot.id} : OK\n`);
      continue;
    }
    refused += 1;
    if (r.state === 'vide') {
      const why = r.reason === 'absente' ? 'la section est absente' : 'la section est vide';
      run.out(`  ${r.slot.id} : VIDE, ${why} (« ${r.slot.heading} »)\n`);
    } else {
      run.out(`  ${r.slot.id} : INCOMPLET, « ${r.slot.heading} » ne mentionne pas : ${r.missing.join(', ')}\n`);
    }
    run.out(`      à trancher : ${r.slot.ask}\n`);
  }
  if (refused > 0) {
    run.out(`Prête refusée : ${refused} slot(s) à groomer (/ezk-backlog groom ${id}).\n`);
    return 1;
  }
  run.out(`DoR du projet tenue (${reports.length} slot(s)).\n`);
  return 0;
}

function health(run: DorRun, manifest: DorManifest): number {
  // « En cours » déduit des branches ouvertes du projet visé (ADR-0077) : sans ce signal, le compte
  // affichait toujours 0 (le statut `in-progress` n'est plus écrit). git/hors-dépôt dégrade en « 0 » (SÛR).
  const h = computeHealth(loadFiches(run.root), manifest.minReady, collectInProgressIds(run.root));
  run.out('Santé du backlog (stock actif, hors épics)\n');
  run.out(`  tirables (ready)  : ${h.ready}\n`);
  run.out(`  pas prêtes (idea) : ${h.notReady}\n`);
  run.out(`  en cours          : ${h.inProgress}\n`);
  if (h.blockedReady > 0) run.out(`  ready bloquées    : ${h.blockedReady} (non tirables, non comptées)\n`);
  if (h.minReady === undefined) {
    run.out('Seuil de lot : non déclaré (informatif).\n');
    return 0;
  }
  if (h.enough) {
    run.out(`Seuil de lot : ${h.ready} tirable(s) pour un minimum de ${h.minReady} : suffisant.\n`);
    return 0;
  }
  run.out(
    `Seuil de lot : ${h.ready} tirable(s) pour un minimum de ${h.minReady} : INSUFFISANT. ` +
      'Groomez d\'abord (/ezk-backlog groom <id>) avant d\'ouvrir un sprint.\n',
  );
  return 1;
}

/** Le seuil demandé : un entier ≥ 1 en chiffres, ou `none` (null). `undefined` quand le mot n'est ni l'un ni l'autre. */
function parseThreshold(word: string): number | null | undefined {
  if (word === 'none') return null;
  const n = /^[0-9]+$/.test(word) ? Number(word) : 0;
  return Number.isSafeInteger(n) && n >= 1 ? n : undefined;
}

/**
 * `ezk dor threshold <n>|none` : écrit `health.min-ready` dans `.vectorz/dor.yml` (fiche 20261130184136504).
 * La valeur est validée AVANT d'écrire (code 2) ; un fichier malformé n'est jamais écrasé (code 1). Il ne
 * lit pas le manifeste : un fichier dont les critères sont à corriger se règle quand même.
 */
function threshold(run: DorRun): number {
  const word = run.args[0];
  const value = word === undefined || run.args.length > 1 ? undefined : parseThreshold(word);
  if (value === undefined) {
    const got = run.args.length === 0 ? '(rien)' : run.args.map((a) => `« ${a} »`).join(' ');
    run.err(`Usage : ezk dor threshold <n>|none [--root <projet>] — un entier ≥ 1 ou « none » (reçu ${got}).\n`);
    return 2;
  }
  let file: string | undefined;
  try {
    file = writeDorThreshold(run.root, value);
  } catch (error) {
    run.err(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
  if (file === undefined) {
    run.out("Rien à retirer : aucun seuil de lot n'est déclaré.\n");
    return 0;
  }
  run.out(`Écrit : ${file}\n`);
  run.out(value === null ? 'Seuil de lot : retiré (informatif).\n' : `Seuil de lot (health.min-ready) : ${value}\n`);
  return 0;
}

export function runDor(run: DorRun): number {
  if (run.verb === 'threshold') return threshold(run);
  const loaded = manifestOf(run.root);
  if ('problem' in loaded) {
    run.err(`${loaded.problem}\n`);
    return 1;
  }
  if (run.verb === 'show') return show(run, loaded.manifest, loaded.file);
  if (run.verb === 'check') return check(run, loaded.manifest);
  return health(run, loaded.manifest);
}

/** Le contrat de `ezk dor show --json` d'un projet ; un manifeste inutilisable lève l'erreur qui le situe. */
export function dorShowData(root: string): DorShow {
  const loaded = manifestOf(root);
  if ('problem' in loaded) throw new Error(loaded.problem);
  return buildDorShow(loaded.manifest, relativeFile(root, loaded.file), DOR_FILE);
}
