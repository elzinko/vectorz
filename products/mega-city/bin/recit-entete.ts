#!/usr/bin/env node
/**
 * recit:entete — l'EXTRACTEUR du trio « récit de session » (fiche 20261114131614243) : sort sur la
 * sortie standard le front-matter à poser en tête d'un nouveau récit, depuis le journal de branche
 * (branche, début, fin) et les comptes rendus de `docs/sprints/` (numéros continus, chemins).
 * Lecture seule : il extrait, il ne juge pas ; `ezk-archive` colle le bloc dans le récit.
 *
 *   pnpm --dir products/mega-city recit:entete --journal <fichier> [--fiches <id,id>] [--root <projet>]
 *
 * Code 0 : l'en-tête est sur la sortie. Code 1 : journal illisible. Code 2 : mauvais usage.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enteteFacts, renderEntete } from '../src/core/recit-entete.js';
import { allSprints } from '../src/core/sprint-report-summary.js';
import { projectRootOrExit } from '../src/io/project-root.js';
import { SPRINTS_DIR, sprintReports } from '../src/io/sprint-reports.js';

const methodRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function usage(): never {
  console.error(`usage: recit:entete --journal <fichier> [--fiches <id,id>] [--root <projet>]

  --journal <fichier>  le journal de sprint de la branche (<git-common-dir>/ezk/sprints/<branche>.md)
  --fiches <id,id>     les fiches travaillées par la session (ids de --worked) ; absent : aucune
  --root <projet>      le projet dont on lit les comptes rendus (aussi EZK_ROOT)`);
  process.exit(2);
}

/** La valeur qui suit `flag` dans `args`, ou `undefined`. */
const valueOf = (args: readonly string[], flag: string): string | undefined => {
  const at = args.indexOf(flag);
  return at === -1 ? undefined : args[at + 1];
};

function main(): void {
  const target = projectRootOrExit(methodRoot);
  const args = target.rest;
  const journal = valueOf(args, '--journal');
  if (journal === undefined || args.includes('--help') || args.includes('-h')) usage();
  if (!existsSync(journal)) {
    console.error(`journal introuvable : ${journal}`);
    process.exit(1);
  }
  const fiches = (valueOf(args, '--fiches') ?? '').split(',').map((id) => id.trim()).filter((id) => id !== '' && id !== 'none');
  const facts = enteteFacts(readFileSync(journal, 'utf8'), allSprints(SPRINTS_DIR, sprintReports(target.root)));
  process.stdout.write(renderEntete(fiches, facts));
}

main();
