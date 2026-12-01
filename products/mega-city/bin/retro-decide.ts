#!/usr/bin/env node
/**
 * retro:decide — écrit la décision du PO sur une proposition d'une capture de rétro (fiche 20261130184137614).
 *
 *   ezk [--root <projet>] retro decide <capture> <rang> accept|reject --decision "<phrase>" [--force]
 *
 * SEUL LE PO tranche : aucun agent ne lance cette commande de lui-même. Elle écrit la décision que le PO
 * a prise ; elle ne décide pas à sa place, et n'applique rien (ni fiche, ni règle, ni commit).
 *
 * Code 0 : décision écrite. Code 1 : refus, rien n'est écrit (capture introuvable ou illisible, rang hors
 * liste, proposition déjà tranchée). Code 2 : mauvais usage (verbe, rang, --decision).
 */
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { isRetroCaptureName } from '../src/core/retro-capture.js';
import { type Verdict, VERDICT_STATUS, decideProposal } from '../src/core/retro-decide.js';
import { projectRootOrExit } from '../src/io/project-root.js';
import { scrumPaths } from '../src/loaders/project-config.js';

const USAGE = `usage : ezk [--root <projet>] retro decide <capture> <rang> accept|reject --decision "<phrase>" [--force]

  Écrit la décision du PO sur la proposition <rang> d'une capture de rétro (docs/captures/…).
  SEUL LE PO TRANCHE : aucun agent ne lance cette commande de lui-même.

  <capture>        le chemin de la capture, ou son nom dans le dossier des captures
  <rang>           la proposition, à partir de 1, dans l'ordre de l'en-tête de la capture
  accept | reject  retenue (✅) ou écartée (❌)
  --decision       la décision en une phrase, dite par le PO (obligatoire) ; une phrase qui commence
                   par « -- » s'écrit --decision=<phrase>
  --force          réécrit une proposition déjà tranchée (refusé sans cette option)

  Change l'état, la décision et la date de CETTE proposition, rien d'autre. N'applique rien :
  ni fiche, ni règle, ni commit. Le rangement reste le travail de la rétro.`;

function fail(message: string, code: 1 | 2): never {
  console.error(message);
  process.exit(code);
}

function usage(message: string): never {
  return fail(`${message}\n\n${USAGE}`, 2);
}

const isVerdict = (word: string | undefined): word is Verdict => word === 'accept' || word === 'reject';

/**
 * La capture visée : le chemin donné depuis le projet, ou son nom dans le dossier des captures. Elle doit
 * vivre DANS ce dossier (celui de `ezk paths retroCaptures`), liens symboliques résolus, et porter un nom de
 * capture de rétro : sinon la commande refuse, rien n'est écrit.
 */
function locateCapture(root: string, name: string): { file: string } | { error: string } {
  const dir = join(root, scrumPaths(root).retroCaptures);
  const candidates = isAbsolute(name) ? [name] : [resolve(root, name), join(dir, name)];
  const found = candidates.find((path) => existsSync(path));
  if (!found || !existsSync(dir)) return { error: `capture introuvable : ${name}` };
  const file = realpathSync(found);
  if (dirname(file) !== realpathSync(dir)) return { error: `refusé : ${name} n'est pas dans le dossier des captures (${relative(root, dir)})` };
  if (!isRetroCaptureName(basename(file))) return { error: `refusé : ${basename(file)} n'est pas une capture de rétro (AAAA-MM-JJ-retro-<slug>.md attendu)` };
  return { file };
}

function main(): void {
  const target = projectRootOrExit(process.env.INIT_CWD ?? process.cwd());
  const args = target.rest;
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE);
    return;
  }

  const force = args.includes('--force');
  const joined = args.find((a) => a.startsWith('--decision='));
  const at = args.indexOf('--decision');
  const phrase = joined !== undefined ? joined.slice('--decision='.length) : at === -1 ? undefined : args[at + 1];
  const positional = args.filter((a, i) => a !== '--force' && a !== '--decision' && a !== joined && (at === -1 || i !== at + 1));
  const stray = positional.find((a) => a.startsWith('--'));
  if (stray) usage(`option inconnue : ${stray}`);
  const [name, rankText, verb, ...extra] = positional;
  if (name === undefined || rankText === undefined || verb === undefined || extra.length > 0) {
    usage('une capture, un rang et un verbe sont attendus');
  }
  if (!isVerdict(verb)) usage(`verbe inconnu « ${verb} » : accept ou reject attendu`);
  if (!/^\d+$/.test(rankText)) usage(`rang « ${rankText} » : un entier à partir de 1 est attendu`);
  if (phrase === undefined || (joined === undefined && phrase.startsWith('--'))) usage('--decision attend la phrase du PO : « --decision "<phrase>" »');

  const located = locateCapture(target.root, name);
  if ('error' in located) fail(located.error, 1);
  const { file } = located;

  const today = new Date();
  const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const result = decideProposal({
    markdown: readFileSync(file, 'utf8'),
    rank: Number(rankText),
    verdict: verb,
    decision: phrase,
    today: day,
    force,
  });
  if (!result.ok) fail(`refusé : ${result.message}`, result.code);

  writeFileSync(file, result.markdown);
  console.log(`Proposition ${rankText} ${VERDICT_STATUS[verb]} le ${day} : « ${result.proposition} »`);
  console.log('Seule la décision est écrite dans la capture. Rien n’est appliqué : ni fiche, ni règle, ni commit.');
}

main();
