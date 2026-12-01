/**
 * Loader — lit la config projet `.vectorz/config.yml` (ou `.yaml`) — frontière entrante (ADR-0003).
 *
 * - Fichier absent → `undefined` : le résolveur applique le défaut « tout ON »
 *   (non-régression, comportement actuel du repo).
 * - YAML MALFORMÉ → erreur explicite (fail-fast, message = chemin) : une config cassée est
 *   une erreur utilisateur à SIGNALER, jamais à masquer — ni en coupant, ni en activant
 *   GitHub par accident. Le cœur `resolveGithub` ne « tolère » que les formes déjà parsées.
 *
 * YAML via `yaml`, comme le catalogue (`src/loaders/catalog.ts`, qui accepte aussi `.ya?ml`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, isMap, parseDocument, parse as parseYaml } from 'yaml';
import { type GroomingTechniques, resolveGroomingTechniques } from '../core/grooming-config.js';
import {
  type AdverseReview,
  type GithubCapabilities,
  type IntegrationStrategy,
  type ScrumPaths,
  resolveAdverseReview,
  resolveGithub,
  resolveIntegration,
  resolveScrumPaths,
} from '../core/project-config.js';

/** Dossier conventionnel de la config projet (ADR-0050 : `.vectorz/` = le contrat). */
export const PROJECT_CONFIG_DIR = '.vectorz';
/** Noms acceptés (deux extensions YAML) ; `.yml` prioritaire s'il coexiste avec `.yaml`. */
export const PROJECT_CONFIG_NAMES = ['config.yml', 'config.yaml'] as const;

/**
 * Lit et parse la config projet sous `projectRoot`. Renvoie l'objet parsé, ou `undefined`
 * si aucun fichier n'existe. Lève une erreur claire (avec le chemin) si le YAML est
 * présent mais malformé.
 */
export function loadProjectConfig(projectRoot: string): unknown {
  const file = findProjectConfigFile(projectRoot);
  if (file === undefined) return undefined;
  try {
    return parseYaml(readFileSync(file, 'utf8'));
  } catch (cause) {
    throw new Error(`Config projet illisible (YAML malformé) : ${file}`, { cause });
  }
}

/** Le fichier de config projet présent sous `projectRoot` (`.yml` prioritaire), ou `undefined`. */
export function findProjectConfigFile(projectRoot: string): string | undefined {
  return PROJECT_CONFIG_NAMES.map((name) => join(projectRoot, PROJECT_CONFIG_DIR, name)).find((file) =>
    existsSync(file),
  );
}

/**
 * Capacités github effectives pour le projet à `projectRoot`.
 * Compose le loader (I/O) et le cœur pur (résolution).
 */
export function githubCapabilities(projectRoot: string): GithubCapabilities {
  const config = loadProjectConfig(projectRoot);
  const github = (config as { github?: unknown } | undefined)?.github;
  return resolveGithub(github);
}

/**
 * Chemins des artefacts de process effectifs pour le projet à `projectRoot`
 * (fiche 20261001192624192). Compose le loader (I/O) et le cœur pur `resolveScrumPaths`.
 * Un YAML malformé lève l'erreur claire de `loadProjectConfig` (jamais de coupure silencieuse).
 */
export function scrumPaths(projectRoot: string): ScrumPaths {
  const config = loadProjectConfig(projectRoot);
  const scrum = (config as { scrum?: unknown } | undefined)?.scrum;
  return resolveScrumPaths(scrum);
}

/**
 * Stratégie d'intégration sans PR effective pour le projet à `projectRoot` (ADR-0061 D3,
 * fiche 20261004083838687). Compose le loader (I/O) et le cœur pur `resolveIntegration`.
 */
export function integrationStrategy(projectRoot: string): IntegrationStrategy {
  const config = loadProjectConfig(projectRoot);
  const integration = (config as { integration?: unknown } | undefined)?.integration;
  return resolveIntegration(integration);
}

/**
 * La revue adverse effective du projet à `projectRoot` : `run` par défaut, `skip` seulement si la
 * config pose `review: { adverse: skip }` (mode POC, fiche 20260830110131158).
 */
export function adverseReview(projectRoot: string): AdverseReview {
  const config = loadProjectConfig(projectRoot);
  return resolveAdverseReview((config as { review?: unknown } | undefined)?.review);
}

/** Les ids du catalogue des techniques de `groom`, dans son ordre (`skills/ezk-backlog/groom-techniques.yml`). */
export function groomTechniqueIds(): string[] {
  const path = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'ezk-backlog', 'groom-techniques.yml');
  const catalog = parseYaml(readFileSync(path, 'utf8')) as { techniques?: { id?: unknown }[] } | null;
  return (catalog?.techniques ?? []).map((t) => t.id).filter((id): id is string => typeof id === 'string');
}

/**
 * Le menu de `groom` tel que la config du projet le pré-règle (fiche 20261009104401282) : `menu` par
 * défaut, `all`, `none`, une sélection, ou l'erreur qui nomme la clé fautive.
 */
export function groomingTechniques(projectRoot: string): GroomingTechniques {
  const config = loadProjectConfig(projectRoot);
  return resolveGroomingTechniques((config as { grooming?: unknown } | undefined)?.grooming, groomTechniqueIds());
}

/** Les trois capacités pilotables de la famille `github` (clés YAML canoniques, kebab). */
export type GithubCapKey = 'pr' | 'ci' | 'codex-review';
const CAP_KEYS: readonly GithubCapKey[] = ['pr', 'ci', 'codex-review'];

/**
 * Mutation de la famille `github` :
 *  - `all` : (dé)connecter GitHub d'un bloc (`github: false` / retour au défaut ON) ;
 *  - `cap` : (dé)brancher UNE capacité (`github: { pr: false }`…).
 */
export type GithubMutation =
  | { readonly kind: 'all'; readonly enabled: boolean }
  | { readonly kind: 'cap'; readonly cap: GithubCapKey; readonly enabled: boolean };

/** Fichier config cible : l'existant (`.yml` prioritaire sur `.yaml`), sinon `config.yml` par défaut. */
function targetConfigFile(projectRoot: string): string {
  for (const name of PROJECT_CONFIG_NAMES) {
    const file = join(projectRoot, PROJECT_CONFIG_DIR, name);
    if (existsSync(file)) return file;
  }
  return join(projectRoot, PROJECT_CONFIG_DIR, PROJECT_CONFIG_NAMES[0]);
}

/**
 * Applique la mutation `github` sur le DOCUMENT yaml (structure seule, aucune I/O).
 * Édite chirurgicalement la clé `github` — les autres clés et les commentaires du
 * document sont préservés par construction.
 */
function applyGithubMutation(doc: Document, mutation: GithubMutation): void {
  if (mutation.kind === 'all') {
    // `on` = retirer la coupure (défaut = tout ON) ; `off` = déconnexion franche.
    if (mutation.enabled) doc.delete('github');
    else doc.set('github', false);
    return;
  }
  const { cap, enabled } = mutation;
  const current = doc.get('github');
  if (enabled) {
    // Rallumer une capacité = retirer sa coupure là où elle est écrite. `codex-review`
    // a un alias camel toléré par resolveGithub (`codexReview`) : on doit retirer LES DEUX,
    // sinon un `on` face à une config écrite `codexReview: false` mentirait (capacité restée
    // OFF) — exactement l'erreur silencieuse que l'alias dual était censé empêcher.
    if (isMap(current)) {
      current.delete(cap);
      if (cap === 'codex-review') current.delete('codexReview');
      if (current.items.length === 0) doc.delete('github'); // map vide → défaut tout ON
    } else if (current === false) {
      // Était tout-coupé : rallumer une capacité laisse les DEUX autres coupées
      // (jamais rallumer par accident — symétrie du défaut sûr de resolveGithub).
      const others: Record<string, boolean> = {};
      for (const k of CAP_KEYS) if (k !== cap) others[k] = false;
      doc.set('github', others);
    }
    // sinon (github absent / true / map sans la clé) : déjà ON → rien à faire.
    return;
  }
  // Couper une capacité (granulaire).
  if (current === false) return; // déjà tout coupé → cette capacité l'est → no-op sûr.
  if (isMap(current)) {
    if (cap === 'codex-review') current.delete('codexReview'); // pas de clé alias redondante
    current.set(cap, false); // map existante : préserve les autres clés.
  } else {
    doc.set('github', { [cap]: false }); // github absent / true → map à une clé.
  }
}

/**
 * Ouvre un document YAML du projet (le crée vide s'il manque) ; un YAML malformé lève, avec le mot
 * `unreadable` et le chemin, sans rien écraser.
 */
export function openYamlDocument(file: string, unreadable = 'Config projet illisible'): Document {
  if (!existsSync(file)) return new Document();
  const doc = parseDocument(readFileSync(file, 'utf8'));
  if (doc.errors.length > 0) {
    throw new Error(`${unreadable} (YAML malformé) : ${file}`);
  }
  return doc;
}

/** Réécrit le document en style bloc (un fichier que l'humain lit et édite), `.vectorz/` créé au besoin. */
export function saveYamlDocument(file: string, doc: Document): void {
  // On ne touche que le style de la racine ; les clés voisines gardent le leur.
  if (isMap(doc.contents)) doc.contents.flow = false;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, doc.toString(), 'utf8');
}

/**
 * Écrit une mutation de la famille `github` dans `.vectorz/config.yml`, **sans rien
 * détruire d'autre** : les clés voisines et les commentaires du fichier survivent
 * (édition de document `yaml`). Crée `.vectorz/` et le fichier s'ils manquent. Un YAML
 * déjà présent mais **malformé** lève une erreur claire (chemin) **sans écraser** —
 * symétrie de `loadProjectConfig` (fail-fast, jamais de coupure silencieuse). Renvoie le
 * chemin écrit.
 */
export function writeGithubConfig(projectRoot: string, mutation: GithubMutation): string {
  return editConfig(projectRoot, (doc) => applyGithubMutation(doc, mutation));
}

/** Édite `.vectorz/config.yml` (créé s'il manque) par `edit` ; un YAML malformé lève sans rien écraser. */
function editConfig(projectRoot: string, edit: (doc: Document) => void): string {
  const file = targetConfigFile(projectRoot);
  const doc = openYamlDocument(file);
  edit(doc);
  saveYamlDocument(file, doc);
  return file;
}

/**
 * Pose `table.key = value` dans le document, ou retire la clé quand `value` est `undefined` (et la table
 * avec, si elle devient vide : retour au défaut). Les clés voisines et les commentaires survivent.
 */
export function setNestedKey(doc: Document, table: string, key: string, value: string | number | undefined): void {
  const current = doc.get(table);
  if (value === undefined) {
    if (!isMap(current)) return;
    current.delete(key);
    if (current.items.length === 0) doc.delete(table);
    return;
  }
  if (isMap(current)) current.set(key, value);
  else doc.set(table, { [key]: value });
}

/**
 * Écrit la revue adverse : `skip` pose `review.adverse: skip` (mode POC, affaiblit le plancher de
 * toute fusion) ; `run` retire la clé, donc le plancher par défaut (ADR-0059).
 */
export function writeAdverseReviewConfig(projectRoot: string, review: AdverseReview): string {
  return editConfig(projectRoot, (doc) => setNestedKey(doc, 'review', 'adverse', review === 'skip' ? 'skip' : undefined));
}

/** Écrit la gate de release : `off` pose `release.gate: off` (affaiblit un contrôle) ; `on` retire la clé (défaut : active). */
export function writeReleaseGateConfig(projectRoot: string, gate: 'on' | 'off'): string {
  return editConfig(projectRoot, (doc) => setNestedKey(doc, 'release', 'gate', gate === 'off' ? 'off' : undefined));
}

/** Écrit le menu de groom : `grooming.techniques: all` (toutes les techniques du catalogue) ou `none` (aucune). */
export function writeGroomingConfig(projectRoot: string, techniques: 'all' | 'none'): string {
  return editConfig(projectRoot, (doc) => setNestedKey(doc, 'grooming', 'techniques', techniques));
}

/**
 * Écrit la clé `integration` (sans PR : `local-squash` ou `push-ff`) dans `.vectorz/config.yml`, sans
 * toucher aux clés voisines ni aux commentaires. Même contrat que `writeGithubConfig` : fichier créé
 * s'il manque, YAML malformé refusé sans écraser. La stratégie est validée par l'appelant, qui la type.
 */
export function writeIntegrationConfig(projectRoot: string, strategy: IntegrationStrategy): string {
  return editConfig(projectRoot, (doc) => doc.set('integration', strategy));
}
