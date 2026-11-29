#!/usr/bin/env node
/**
 * retro:reports — dit quels comptes rendus de sprint (`docs/sprints/`) une rétro doit relire. Lecture seule.
 * Fiches 20261008072306360 (ADR-0068) puis 20261114131614801 (sprints nommés).
 *
 *   ezk retro reports [--root <projet>]
 *       les comptes rendus qu'aucune capture VALIDE ne cite (`sprints:` de son en-tête)
 *   ezk retro reports --sprints <slug>[,<slug>…] [--relire | --demande] [--root <projet>]
 *       exactement ces sprints, qu'ils se suivent ou non ; un sprint déjà relu est refusé avec le nom
 *       de la capture, sauf `--relire` (relecture volontaire, à noter dans `relectures:` de la capture) ;
 *       `--demande` (le contrôle d'une demande de rétro) refuse aussi un sprint qui a déjà une demande en attente
 *
 * La rétro (`ezk-retro`) l'appelle au temps 1 (« rassembler les signaux ») : une rétro jouée dans une
 * autre session voit ainsi les sprints qu'elle n'a pas vécus, car tous les comptes rendus atterrissent
 * dans le même `docs/sprints/` committé. Chaque ligne : le chemin, relatif au projet.
 *
 * Code 0 : le périmètre est prêt. Code 1 : un sprint nommé est inconnu ou déjà relu. Code 2 : mauvais usage.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportsToReread, resolveScope } from '../src/core/retro-sprints.js';
import { pendingDemandes } from '../src/io/retro-demandes-load.js';
import { sprintReportNames, validCaptures } from '../src/io/retro-sprints-load.js';
import { projectRootOrExit } from '../src/io/project-root.js';

const here = dirname(fileURLToPath(import.meta.url));
const methodRoot = resolve(here, '..', '..', '..');

const USAGE = 'usage: retro:reports [--sprints <slug>[,<slug>…] [--relire | --demande]] [--root <projet>]';

function usage(): never {
  console.error(USAGE);
  process.exit(2);
}

/** Les slugs de `--sprints a,b`, ou `undefined` sans l'option. Une valeur absente ou vide est un mauvais usage. */
function sprintsOption(args: readonly string[]): string[] | undefined {
  const at = args.indexOf('--sprints');
  if (at === -1) return undefined;
  const slugs = (args[at + 1] ?? '').split(',').map((s) => s.trim()).filter((s) => s !== '');
  if (slugs.length === 0 || (args[at + 1] ?? '').startsWith('--')) usage();
  return slugs;
}

function main(): void {
  // --help AVANT la résolution de racine : l'aide doit sortir même hors d'un projet résolvable.
  if (process.argv.slice(2).some((a) => a === '--help' || a === '-h')) {
    console.log(USAGE);
    console.log('');
    console.log('Liste les comptes rendus de sprint qu\'aucune capture valide ne cite, ou ceux des sprints nommés.');
    process.exit(0);
  }
  const target = projectRootOrExit(methodRoot);
  const args = target.rest;
  const slugs = sprintsOption(args);
  const relire = args.includes('--relire');
  const demande = args.includes('--demande');
  const known = new Set(['--sprints', '--relire', '--demande']);
  const stray = args.filter((a, i) => a.startsWith('--') && !known.has(a) && args[i - 1] !== '--sprints');
  if (stray.length > 0 || ((relire || demande) && slugs === undefined) || (relire && demande)) usage();

  const captures = validCaptures(target.root);
  const reports = sprintReportNames(target.root);

  if (slugs === undefined) {
    const pending = reportsToReread(captures, reports);
    if (pending.length === 0) console.log('Aucun compte rendu de sprint à relire : toutes les captures valides les citent (docs/sprints/).');
    for (const name of pending) console.log(`docs/sprints/${name}`);
    return;
  }

  const scope = resolveScope(captures, reports, slugs, relire);
  for (const slug of scope.unknown) console.error(`sprint inconnu : « ${slug} » n'a pas de compte rendu dans docs/sprints/`);
  for (const r of scope.refused) {
    console.error(`sprint déjà relu : « ${r.slug} » est cité par ${r.capture} (relecture volontaire : --relire)`);
  }
  // Une demande de rétro ne double pas une demande en attente : celle qui existe est nommée.
  const dejaDemandes = demande ? pendingDemandes(target.root).flatMap((d) => d.slugs.filter((s) => slugs.includes(s)).map((slug) => ({ slug, id: d.id }))) : [];
  for (const d of dejaDemandes) console.error(`sprint déjà demandé : « ${d.slug} » a une demande en attente (${d.id})`);
  if (scope.unknown.length > 0 || scope.refused.length > 0 || dejaDemandes.length > 0) {
    process.exitCode = 1; // pas process.exit : il coupe la sortie à 64 Ko quand elle est lue par un tuyau
    return;
  }
  for (const name of scope.reports) console.log(`docs/sprints/${name}`);
  if (scope.relectures.length > 0) {
    console.log(`relectures volontaires : ${scope.relectures.join(', ')} — à noter dans l'en-tête de la capture (relectures:)`);
  }
}

main();
