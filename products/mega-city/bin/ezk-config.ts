/**
 * CLI — LIT et PILOTE les capacités du plugin `github` depuis `.vectorz/config.yml`.
 *
 * Lecture (cran mince, fiche 20260916225506856) : résout et affiche `pr`/`ci`/`codex-review`.
 * Écriture (fiche 20260920111652514) : un interrupteur de terminal pour (dé)brancher GitHub
 * sur un projet, sans éditer le YAML à la main.
 *
 * Usage (le projet : `ezk --root <projet> config …`, sinon le dossier courant) :
 *   ezk config [show]                    # statut
 *   ezk config [show] --json             # la config résolue en JSON (contrat ADR-086, mission control)
 *   ezk config <projectRoot>             # statut d'un autre dossier (ancienne forme, gardée)
 *   ezk config github [status]           # statut
 *   ezk config github on|off             # (dé)connecte GitHub
 *   ezk config github <cap> on|off       # granulaire (pr|ci|codex-review)
 *   ezk config integration local-squash|push-ff   # sans PR : comment une story arrive sur main
 *   ezk config review adverse run|skip   # la revue adverse avant fusion (skip = mode POC, AFFAIBLIT un contrôle)
 *   ezk config release gate on|off       # la gate de release avant l'étiquette (off AFFAIBLIT un contrôle)
 *   ezk config grooming all|none         # le menu de groom : toutes les techniques du catalogue, ou aucune
 *
 * `review adverse skip` et `release gate off` sont des réglages du PO : aucun agent d'un run autonome
 * ne les lance (ils retirent un contrôle).
 *
 * `install` / `uninstall` sont HORS PÉRIMÈTRE (axe 1 de la fiche 20260916225506858 —
 * rendre le plugin disponible par projet, non couvert ici).
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  type GithubCapKey,
  type GithubMutation,
  adverseReview,
  githubCapabilities,
  groomingTechniques,
  integrationStrategy,
  writeAdverseReviewConfig,
  writeGithubConfig,
  writeGroomingConfig,
  writeIntegrationConfig,
  writeReleaseGateConfig,
} from '../src/loaders/project-config.js';
import { modelsText, releaseGateText } from '../src/core/config-text.js';
import { groomingStatusText } from '../src/core/grooming-config.js';
import { type AdverseReview, INTEGRATION_STRATEGIES, type IntegrationStrategy } from '../src/core/project-config.js';
import { githubStatusText } from '../src/core/project-config.js';
import { configShowData } from '../src/io/config-show.js';
import { EFFORTS, ROLES, TIERS } from '../src/core/model-config.js';
import { type ModelMutation, writeModelConfig } from '../src/loaders/model-config.js';
import { projectRootOrExit } from '../src/io/project-root.js';

// `pnpm --dir products/mega-city …` change le cwd vers products/mega-city ; `INIT_CWD`
// conserve le répertoire d'invocation (la racine du projet). Un chemin relatif comme `.`
// vise donc la racine, pas le cwd de pnpm (revue Codex, PR #250).
const base = process.env.INIT_CWD ?? process.cwd();
// Le projet désigné (`ezk --root <projet> config …`) prime sur le dossier courant.
const target = projectRootOrExit(base);
const CAP_KEYS: readonly GithubCapKey[] = ['pr', 'ci', 'codex-review'];
// Les valeurs que les réglages du process acceptent (l'écran les montre : un test les relit ici).
const ADVERSE_VALUES: readonly AdverseReview[] = ['run', 'skip'];
const ON_OFF = ['on', 'off'] as const;
const GROOMING_VALUES = ['all', 'none'] as const;

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

/** L'aide (`--help` / `-h`) : le même usage que le JSDoc en tête, sur stdout, code 0. */
function usage(): void {
  console.log(
    [
      'usage : ezk [--root <projet>] config <sous-commande>',
      '  ezk config [show]                  statut GitHub + modèles du projet',
      '  ezk config [show] --json           la même config en JSON (contrat lu par mission control)',
      '  ezk config <dossier>               statut d’un autre dossier (ancienne forme)',
      '  ezk config github [status]         statut GitHub',
      '  ezk config github on|off           (dé)connecte GitHub',
      '  ezk config github <cap> on|off     granulaire (pr|ci|codex-review)',
      '  ezk config integration local-squash|push-ff   sans PR : comment une story arrive sur main',
      '  ezk config review adverse run|skip   la revue adverse avant fusion (skip = mode POC)',
      '  ezk config release gate on|off       la gate de release avant l’étiquette d’une version',
      '  ezk config grooming all|none         le menu de groom : toutes les techniques, ou aucune',
      '  ⚠ « review adverse skip » et « release gate off » AFFAIBLISSENT un contrôle : ce sont des réglages du PO,',
      '    aucun agent d’un run autonome ne les lance.',
      '  ezk config roles|modeles|agents …  règle les modèles par agent',
      '  ezk config --help | -h             cette aide',
    ].join('\n'),
  );
}

function printStatus(root: string): void {
  console.log(githubStatusText(`${root}/.vectorz/config.yml`, githubCapabilities(root)));
  // La stratégie d'intégration sans PR (ADR-0061 D3, fiche 20261004083838687).
  console.log(`integration          ${integrationStrategy(root)}   (sans PR : comment une story arrive sur main)`);
  // La revue adverse locale : `run` (plancher, ADR-0059) ou `skip` (mode POC, fiche 20260830110131158).
  const review = adverseReview(root);
  console.log(
    review === 'skip'
      ? 'review.adverse       skip  (mode POC : ezk-reviewer est sauté, la gate locale reste)'
      : 'review.adverse       run   (revue adverse ezk-reviewer, plancher de toute fusion)',
  );
  // Le menu de groom pré-réglé par la config (fiche 20261009104401282).
  console.log(groomingStatusText(groomingTechniques(root)));
  // La gate de release : ses passes avec leur origine et la commande de tests (même source que le JSON).
  console.log(releaseGateText(configShowData(root).releaseGate));
}

/**
 * Le contrat JSON (`--json`, ADR-086) : la config que la méthode résout, pour mission control.
 * Un YAML malformé sort en erreur nommant le fichier, jamais les défauts en silence.
 */
function printJson(root: string): void {
  try {
    console.log(JSON.stringify(configShowData(root), null, 1));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

/** Affiche les niveaux puis, pour chaque agent : niveau, modèle, effort et SOURCE — en français, comme le JSON. */
function printModels(root: string): void {
  console.log(modelsText(configShowData(root)));
}

function failUnknownTier(ctx: string, value: string): never {
  fail(`ezk:config ${ctx} : tier inconnu « ${value} » (attendus : ${TIERS.join(', ')}).`);
}

/**
 * Règle la config des modèles. Trois portées :
 *  - `roles set <agent> <tier>`   : le tier d'un rôle (portée projet) ;
 *  - `modeles set <tier> <modèle> [effort]` : la soupape projet tier→modèle ;
 *  - `agents set <agent> <modèle> [effort]` : le repli direct par agent ;
 *  - `<portée> unset <clé>`        : revenir au défaut.
 */
function handleModels(root: string, argv: readonly string[]): void {
  const scope = argv[0] as 'roles' | 'modeles' | 'agents';
  const verb = argv[1];
  if (verb !== 'set' && verb !== 'unset') {
    fail(`ezk:config ${scope} : attendu 'set' ou 'unset', reçu '${verb ?? '(rien)'}'.`);
  }
  const key = argv[2];
  const what = scope === 'modeles' ? 'un tier' : 'un agent';
  if (!key) fail(`ezk:config ${scope} ${verb} : il faut nommer ${what}.`);
  // Refus d'une clé inconnue AVANT d'écrire (pas de remplacement silencieux).
  if (scope === 'modeles') {
    if (!(TIERS as readonly string[]).includes(key)) failUnknownTier('modeles', key);
  } else if (!(ROLES as readonly string[]).includes(key)) {
    fail(`ezk:config ${scope} : agent inconnu « ${key} » (connus : ${ROLES.join(', ')}).`);
  }

  let mutation: ModelMutation;
  if (verb === 'unset') {
    if (scope === 'modeles') mutation = { scope: 'modeles', tier: key, unset: true };
    else if (scope === 'roles') mutation = { scope: 'roles', role: key, unset: true };
    else mutation = { scope: 'agents', role: key, unset: true };
  } else if (scope === 'roles') {
    const tier = argv[3];
    if (!tier) fail('ezk:config roles set <agent> <tier> : tier manquant.');
    if (!(TIERS as readonly string[]).includes(tier)) failUnknownTier('roles set', tier);
    mutation = { scope: 'roles', role: key, tier };
  } else {
    const model = argv[3];
    const effort = argv[4];
    if (effort !== undefined && !(EFFORTS as readonly string[]).includes(effort)) {
      fail(`ezk:config ${scope} set : effort inconnu « ${effort} » (attendus : ${EFFORTS.join(', ')}).`);
    }
    if (scope === 'modeles') {
      if (!model) fail('ezk:config modeles set <tier> <modèle> [effort] : modèle manquant.');
      mutation = effort !== undefined ? { scope, tier: key, model, effort } : { scope, tier: key, model };
    } else {
      if (!model && effort === undefined) fail('ezk:config agents set <agent> <modèle> [effort] : rien à régler.');
      mutation = {
        scope,
        role: key,
        ...(model ? { model } : {}),
        ...(effort !== undefined ? { effort } : {}),
      };
    }
  }

  const file = writeModelConfig(root, mutation);
  console.log(`Écrit : ${file}`);
  printModels(root);
}

function parseOnOff(word: string | undefined, ctx: string): boolean {
  if (word === 'on') return true;
  if (word === 'off') return false;
  fail(`ezk:config ${ctx} : attendu 'on' ou 'off', reçu '${word ?? '(rien)'}'.`);
}

/** Une valeur de la liste, et une seule : un mot inconnu, manquant ou en trop sort en 2 AVANT d'écrire. */
function oneOf<T extends string>(ctx: string, words: readonly string[], allowed: readonly T[]): T {
  const word = words[0];
  if (word === undefined || words.length > 1) fail(`ezk:config ${ctx} <${allowed.join('|')}> : une valeur, et une seule.`);
  if (!(allowed as readonly string[]).includes(word)) {
    fail(`ezk:config ${ctx} : valeur inconnue « ${word} » (attendues : ${allowed.join(', ')}).`);
  }
  return word as T;
}

/** Écrit par `write`, dit le fichier (et l'avertissement s'il y en a un), puis le statut relu. Un YAML malformé sort en 1. */
function writeSetting(write: () => string, warning?: string): never {
  let file: string;
  try {
    file = write();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
  console.log(`Écrit : ${file}`);
  if (warning) console.log(`⚠ ${warning}`);
  printStatus(target.root);
  process.exit(0);
}

const argv = target.rest;

// `--help` / `-h` : l'usage, code 0 — AVANT la rétro-compat « un mot = une racine » (sinon `--help`
// serait pris pour un dossier et afficherait un faux statut « tout ON »). Fiche 20261004083838781.
if (argv[0] === '--help' || argv[0] === '-h') {
  usage();
  process.exit(0);
}
// `--json` (seul ou après `show`) : le contrat lu par mission control.
if ((argv[0] === '--json' && argv.length === 1) || (argv[0] === 'show' && argv[1] === '--json' && argv.length === 2)) {
  printJson(target.root);
  process.exit(0);
}
// `--json` et `show` n'acceptent rien d'autre : un mot en trop est refusé, jamais ignoré en silence.
if (argv[0] === '--json' && argv.length > 1) {
  fail(`ezk:config --json : argument inconnu « ${argv[1]} » (voir « ezk config --help »).`);
}
if (argv[0] === 'show' && argv.length > 1) {
  fail(`ezk:config show : argument inconnu « ${argv[1]} » (voir « ezk config --help »).`);
}
// Toute AUTRE option inconnue (commence par « - ») : refus net, code 2, en la nommant.
if (argv[0]?.startsWith('-')) {
  fail(`ezk:config : option inconnue « ${argv[0]} » (voir « ezk config --help »).`);
}

// `integration <stratégie>` : la stratégie sans PR, validée AVANT d'écrire (fiche 20261114131613503).
if (argv[0] === 'integration') {
  const strategy = argv[1];
  if (strategy === undefined || argv.length > 2) {
    fail(`ezk:config integration <${INTEGRATION_STRATEGIES.join('|')}> : une stratégie, et une seule.`);
  }
  if (!(INTEGRATION_STRATEGIES as readonly string[]).includes(strategy)) {
    fail(`ezk:config integration : stratégie inconnue « ${strategy} » (attendues : ${INTEGRATION_STRATEGIES.join(', ')}).`);
  }
  const file = writeIntegrationConfig(target.root, strategy as IntegrationStrategy);
  console.log(`Écrit : ${file}`);
  printStatus(target.root);
  process.exit(0);
}

// `review adverse run|skip` : la revue adverse (fiche 20261130184136504). `skip` retire le plancher de toute fusion.
if (argv[0] === 'review') {
  if (argv[1] !== 'adverse') fail('ezk:config review : seul « adverse » se règle (ezk config review adverse run|skip).');
  const review = oneOf('review adverse', argv.slice(2), ADVERSE_VALUES);
  writeSetting(
    () => writeAdverseReviewConfig(target.root, review),
    review === 'skip' ? 'review.adverse skip affaiblit un contrôle : plus de revue adverse avant fusion (réglage du PO).' : undefined,
  );
}

// `release gate on|off` : la gate de release. `off` laisse poser l'étiquette sans contrôle.
if (argv[0] === 'release') {
  if (argv[1] !== 'gate') fail('ezk:config release : seule « gate » se règle (ezk config release gate on|off).');
  const gate = oneOf('release gate', argv.slice(2), ON_OFF);
  writeSetting(
    () => writeReleaseGateConfig(target.root, gate),
    gate === 'off' ? 'release.gate off affaiblit un contrôle : l’étiquette d’une version n’est plus bloquée par la gate (réglage du PO).' : undefined,
  );
}

// `grooming all|none` : le menu de groom, toutes les techniques du catalogue ou aucune.
if (argv[0] === 'grooming') {
  const techniques = oneOf('grooming', argv.slice(1), GROOMING_VALUES);
  // Un YAML malformé n'est pas lu ici : c'est l'écrivain qui le refuse, avec son message.
  const replaced = ((): boolean => {
    try {
      return groomingTechniques(target.root).mode === 'selection';
    } catch {
      return false;
    }
  })();
  writeSetting(
    () => writeGroomingConfig(target.root, techniques),
    replaced ? `La sélection par technique du fichier est remplacée par « ${techniques} ».` : undefined,
  );
}

// `roles` / `modeles` / `agents` : régler la config des modèles (projet visé).
if (argv[0] === 'roles' || argv[0] === 'modeles' || argv[0] === 'agents') {
  handleModels(target.root, argv);
  process.exit(0);
}

// `show` (ou rien) : le statut du projet + le modèle par agent.
// Rétro-compat 856 : un autre mot est une racine de projet.
if (argv[0] !== 'github') {
  const explicit = Boolean(argv[0]) && argv[0] !== 'show';
  const root = explicit ? resolve(base, argv[0] as string) : target.root;
  // Ancienne forme `ezk config <dossier>` : un dossier absent → erreur, jamais le faux défaut
  // « tout ON » (sinon on croit GitHub allumé sur un projet qui n'existe pas). Fiche 20261004083838781.
  if (explicit && !existsSync(root)) {
    fail(`ezk:config : dossier introuvable « ${argv[0]} » (${root}).`);
  }
  printStatus(root);
  printModels(root);
  process.exit(0);
}

// À partir d'ici : `ezk config github …` — pilotage de l'activation du projet.
const root = target.root;
const sub = argv[1];

if (sub === undefined || sub === 'status') {
  printStatus(root);
  process.exit(0);
}

if (sub === 'install' || sub === 'uninstall') {
  fail(
    `ezk:config github ${sub} : hors périmètre de cette commande (activation on/off seulement).\n` +
      `Rendre le plugin disponible/indisponible par projet = axe 1 de la fiche 20260916225506858 ` +
      `(install-par-projet), non couvert ici.`,
  );
}

let mutation: GithubMutation;
if (sub === 'on' || sub === 'off') {
  mutation = { kind: 'all', enabled: sub === 'on' };
} else if ((CAP_KEYS as readonly string[]).includes(sub)) {
  mutation = { kind: 'cap', cap: sub as GithubCapKey, enabled: parseOnOff(argv[2], `github ${sub}`) };
} else {
  fail(
    `ezk:config github : sous-commande inconnue '${sub}' ` +
      `(attendu : on | off | status | pr|ci|codex-review on|off).`,
  );
}

const file = writeGithubConfig(root, mutation);
console.log(`Écrit : ${file}`);
printStatus(root);
