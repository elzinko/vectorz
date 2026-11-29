/**
 * review-emit — wrapper CLI source→render→markdown-file (fiche 0183, ADR-038).
 *
 *   pnpm --dir products/mega-city review:emit \
 *     --fiche 0183 --branch feat/0183-pack-review-markdown-first \
 *     --product mega-city --method-name ezk-sprint --method-version 0.1.0 \
 *     --status approved|changes-requested|ready-for-review \
 *     [--verdict GO|NO-GO --relecteur <id> [--criteres '[{"n":1,"prouve":true,"preuve":"..."}]']] \
 *     --resume "..." --matrice "..." --a-tester "..." --provisioning "..." \
 *     [--qualite "..."] [--pr <url>] [--run-id <id>] [--date AAAA-MM-JJ] \
 *     [--reviews-root features/reviews] [--github]
 *
 * Un verdict (`method-review@0.2`) écrit une entrée `REVIEW-<relecteur>-<AAAAMMJJ-HHMMSS>.md` qui
 * n'écrase aucune autre, et `REVIEW.md` reprend la dernière. `approved` va avec GO, `changes-requested`
 * avec NO-GO : l'incohérence sort en 1 et n'écrit rien.
 *
 * Construit un `ReviewPack` (couture `ReviewSource`, une seule implémentation
 * en MVP — YAGNI, ADR-038 §5) depuis les arguments CLI, l'écrit toujours via
 * `markdown-file` (SoT), et projette en plus un corps de commentaire GitHub
 * sur stdout si `--github` est passé. L'acte `gh pr comment` reste à la
 * frontière CLI — ce script ne l'exécute jamais lui-même.
 */
import { join, resolve } from 'node:path';
import { buildPackFromArgs, UsageError } from '../src/review/pack-from-args.js';
import { createMarkdownFileEmitter } from '../src/review/emitters/markdown-file.js';
import { createGithubCommentEmitter } from '../src/review/emitters/github-comment.js';
import { projectRootOrExit } from '../src/io/project-root.js';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(2);
}

interface ParsedArgs {
  values: Record<string, string>;
  github: boolean;
}

/** Un usage faux sort en 2 ; un pack incohérent (`approved` avec NO-GO…) sort en 1, sans rien écrire. */
function buildPack(values: Record<string, string>) {
  try {
    return buildPackFromArgs(values);
  } catch (err) {
    if (err instanceof UsageError) fail(err.message);
    console.error(`✗ ${(err as Error).message}`);
    process.exit(1);
  }
}

function parseArgs(argv: readonly string[]): ParsedArgs {
  const values: Record<string, string> = {};
  let github = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === '--github') {
      github = true;
      continue;
    }
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      fail(`option --${key} attend une valeur`);
    }
    values[key] = value;
    i++;
  }
  return { values, github };
}

// `pnpm --dir products/mega-city …` place le cwd dans products/mega-city ; `INIT_CWD`
// conserve le répertoire d'invocation. Le dossier des reviews vit dans le PROJET : celui que désigne
// `ezk` (`--root`, ou le dépôt du dossier courant — fiche 20261003200945204), sinon `INIT_CWD`.
// Jamais `products/mega-city/features/reviews/` du monorepo (trou vu au dogfooding `github: false`).
// Un `--reviews-root` se lit depuis la racine du projet, comme les fiches de `ezk backlog ship` ;
// absolu, il est pris tel quel.
const project = projectRootOrExit(process.env.INIT_CWD ?? process.cwd());
const { values, github } = parseArgs(project.rest);
const pack = buildPack(values);
const reviewsRoot = resolve(project.root, values['reviews-root'] ?? join('features', 'reviews'));
const markdownEmitter = createMarkdownFileEmitter({ reviewsRoot });
// Un chemin de fiche qui sortirait du dossier des reviews est refusé par l'émetteur : on le dit en une
// ligne, comme les autres refus, au lieu de laisser monter une trace d'exécution.
let writtenPath: ReturnType<typeof markdownEmitter.emit>;
try {
  writtenPath = markdownEmitter.emit(pack);
} catch (err) {
  console.error(`✗ ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
console.log(`✓ review écrite : ${writtenPath}`);
if (pack.frontMatter.relecteur !== undefined) {
  console.log(`  (REVIEW.md, dans le même dossier, reprend cette dernière revue)`);
}

if (github) {
  const body = createGithubCommentEmitter().emit(pack);
  console.log('\n--- corps de commentaire GitHub (projection, pas SoT) ---\n');
  console.log(body);
}
