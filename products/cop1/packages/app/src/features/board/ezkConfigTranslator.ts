/**
 * ezkConfigTranslator — CŒUR PUR (aucune I/O). Traduit la config publiée par la méthode
 * (`ezk config show --json`, ADR-086) vers la forme que l'onglet « Configuration » du board attend.
 * Il TRADUIT, il ne recalcule rien : les défauts et les modèles viennent tels quels du contrat.
 */
import { EzkContractError } from './ezkPlanTranslator.js';

const SUPPORTED_SCHEMA_VERSION = 2;
const COMMANDE = 'ezk config show --json';

/** La config d'un projet telle que la page l'affiche (sous-ensemble structurel du board web). */
export interface ProjectConfigData {
  /** Le fichier lu, relatif à la racine du projet ; `null` = pas de config, défauts de la méthode. */
  file: string | null;
  /** Les trois capacités GitHub, telles que la méthode les publie. */
  github: GithubData;
  /** Sans PR : comment une story arrive sur main (`local-squash`, `push-ff`). */
  integration: string;
  /** La gate de release bloque-t-elle l'étiquette d'une version ? (`releaseGate.active`.) */
  releaseGate: boolean;
  /** Ce que la gate joue : ses passes avec leur origine, et la commande de tests (`null` = aucune). */
  release: ReleaseData;
  /** La racine du projet, telle que le registre la donne. */
  root: string;
  /** Le menu de `groom` pré-réglé par la config. */
  groomingTechniques: GroomingTechniquesData;
  /** La revue adverse d'un sprint : `run` (le plancher) ou `skip` (mode POC). */
  adverseReview: 'run' | 'skip';
  /** Les trois niveaux, avec leurs libellés français : la méthode les écrit, l'écran les lit. */
  niveaux: LevelData[];
  /** Chaque agent tel que la méthode le résout : le modèle qu'elle lance, ou la raison d'une erreur. */
  agents: AgentModelData[];
}

/** Les capacités du plugin GitHub (`github` du contrat). */
export interface GithubData {
  pr: boolean;
  ci: boolean;
  codexReview: boolean;
}

/** Une passe de la gate : son id, son titre, et d'où elle vient (socle de la méthode ou fichier projet). */
export interface ReleasePassData {
  id: string;
  title: string;
  source: 'defaut' | 'projet';
}

/** Ce que la gate de release joue. */
export interface ReleaseData {
  passes: ReleasePassData[];
  tests: string | null;
}

/** Un niveau (performant, standard, économe) avec ce qu'il vaut ici, ou la raison de son erreur. */
export type LevelData =
  | {
      id: LevelId;
      libelle: string;
      model: string;
      effort: string;
      effortLibelle: string;
      source: 'defaut' | 'projet';
    }
  | { id: LevelId; libelle: string; error: string };

/** Les trois identifiants de niveau que la méthode publie. */
export type LevelId = 'high' | 'middle' | 'low';

/** Le grooming tel que la méthode le publie : rien de posé, tout, rien, une sélection, ou l'erreur. */
export type GroomingTechniquesData =
  | { mode: 'menu' }
  | { mode: 'all' | 'none' | 'selection'; ids: string[] }
  | { mode: 'error'; error: string };

/** Un agent résolu (tier, modèle, effort, d'où vient la valeur) ou mal configuré (la raison). */
export type AgentModelData =
  | { agent: string; tier: string; model: string; effort: string; source: string }
  | { agent: string; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(what: string): never {
  throw new EzkContractError(`${COMMANDE} : ${what}`);
}

function github(g: unknown): GithubData {
  if (
    !isRecord(g) ||
    typeof g.pr !== 'boolean' ||
    typeof g.ci !== 'boolean' ||
    typeof g.codexReview !== 'boolean'
  ) {
    fail('champ github illisible');
  }
  return { pr: g.pr, ci: g.ci, codexReview: g.codexReview };
}

function source(value: unknown, where: string): 'defaut' | 'projet' {
  if (value !== 'defaut' && value !== 'projet') fail(`${where} : origine illisible`);
  return value;
}

/** La gate : refuse la v1 (un booléen) ; une passe mal formée est refusée en nommant le champ. */
function release(gate: unknown): { active: boolean; data: ReleaseData } {
  if (!isRecord(gate) || typeof gate.active !== 'boolean' || !Array.isArray(gate.passes))
    fail('champ releaseGate illisible');
  if (gate.tests !== null && typeof gate.tests !== 'string')
    fail('champ releaseGate.tests illisible');
  const passes = gate.passes.map((p: unknown): ReleasePassData => {
    if (!isRecord(p) || typeof p.id !== 'string' || typeof p.title !== 'string')
      fail('champ releaseGate.passes illisible');
    return { id: p.id, title: p.title, source: source(p.source, 'champ releaseGate.passes') };
  });
  return { active: gate.active, data: { passes, tests: gate.tests } };
}

function level(n: unknown): LevelData {
  if (!isRecord(n) || typeof n.libelle !== 'string') fail('champ niveaux illisible');
  if (n.id !== 'high' && n.id !== 'middle' && n.id !== 'low')
    fail(`champ niveaux illisible : niveau ${String(n.id)} inconnu`);
  if (typeof n.error === 'string') return { id: n.id, libelle: n.libelle, error: n.error };
  if (
    typeof n.model !== 'string' ||
    typeof n.effort !== 'string' ||
    typeof n.effortLibelle !== 'string'
  ) {
    fail(
      `champ niveaux illisible : le niveau ${n.id} n'a ni modèle, ni effort, ni libellé d'effort`,
    );
  }
  return {
    id: n.id,
    libelle: n.libelle,
    model: n.model,
    effort: n.effort,
    effortLibelle: n.effortLibelle,
    source: source(n.source, 'champ niveaux'),
  };
}

/** Pourquoi une `schema_version` est refusée : la méthode est en retard, ou mission control l'est. */
function versionAdvice(version: unknown): string {
  if (typeof version === 'number' && version < SUPPORTED_SCHEMA_VERSION) {
    return 'la méthode installée publie un contrat périmé : mets à jour la méthode (ezk)';
  }
  return 'la méthode publie un contrat plus récent : mets à jour mission control';
}

/** Traduit la réponse d'`ezk config show --json` pour le projet `root`. Une forme inconnue lève `EzkContractError`. */
export function translateConfig(raw: unknown, root: string): ProjectConfigData {
  if (!isRecord(raw)) fail('réponse sans objet JSON');
  if (raw.schema_version !== SUPPORTED_SCHEMA_VERSION) {
    fail(
      `schema_version ${String(raw.schema_version)} inconnu (attendu ${SUPPORTED_SCHEMA_VERSION}) : ${versionAdvice(raw.schema_version)}`,
    );
  }
  const { file, integration, agents, niveaux, groomingTechniques, adverseReview } = raw;
  if (file !== null && typeof file !== 'string') fail('champ file illisible');
  if (typeof integration !== 'string') fail('champ integration illisible');
  if (!Array.isArray(agents)) fail('champ agents illisible');
  if (!Array.isArray(niveaux)) fail('champ niveaux illisible');
  const gate = release(raw.releaseGate);
  if (adverseReview !== 'run' && adverseReview !== 'skip') fail('champ adverseReview illisible');

  return {
    file,
    github: github(raw.github),
    integration,
    releaseGate: gate.active,
    release: gate.data,
    root,
    niveaux: niveaux.map(level),
    groomingTechniques: grooming(groomingTechniques),
    adverseReview,
    agents: agents.map(agentModel),
  };
}

function grooming(g: unknown): GroomingTechniquesData {
  if (!isRecord(g)) fail('champ groomingTechniques illisible');
  if (g.mode === 'menu') return { mode: 'menu' };
  if (g.mode === 'error' && typeof g.error === 'string') return { mode: 'error', error: g.error };
  const isIds = Array.isArray(g.ids) && g.ids.every((id) => typeof id === 'string');
  if ((g.mode === 'all' || g.mode === 'none' || g.mode === 'selection') && isIds) {
    return { mode: g.mode, ids: g.ids as string[] };
  }
  return fail('champ groomingTechniques illisible');
}

function agentModel(a: unknown): AgentModelData {
  if (!isRecord(a) || typeof a.agent !== 'string') fail('un agent sans nom');
  if (typeof a.error === 'string') return { agent: a.agent, error: a.error };
  const { tier, model, effort, source } = a;
  if (
    typeof tier !== 'string' ||
    typeof model !== 'string' ||
    typeof effort !== 'string' ||
    typeof source !== 'string'
  ) {
    fail(`agent ${a.agent} sans tier, modèle, effort et source`);
  }
  return { agent: a.agent, tier, model, effort, source };
}
