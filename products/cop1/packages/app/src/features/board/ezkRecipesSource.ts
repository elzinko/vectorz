/**
 * ezkRecipesSource — les recettes d'un projet (fiche 20261104090518109, ADR-086) : `ezk recipes --json`,
 * vérifié pour la vue « Recettes ». La méthode publie le catalogue et ce que le projet déclare ; la page
 * ne devine rien. Les recettes bougent rarement : relues au plus toutes les cinq minutes, et servies tout
 * de suite depuis la dernière réponse.
 */
import { EzkContractError } from './ezkPlanTranslator.js';
import { EzkSource, type EzkSourceOptions, type SourceReading } from './ezkSource.js';

const SUPPORTED_SCHEMA_VERSION = 1;
const COMMANDE = 'ezk recipes --json';
const RECIPES_TTL_MS = 5 * 60_000;

/** Une recette telle que la méthode la publie. */
export interface RecipeView {
  id: string;
  title: string;
  makes: string;
  status: string;
  /** Où vit l'implémentation de référence. */
  source: string;
  /** Où la recette est rangée : `recipes/<fichier>.md`, ou le dossier du projet qui l'implémente. */
  dir: string;
  complete: boolean;
  missing: string[];
  /** Implémentée dans le projet affiché (fiche 20261104103403956) ; `false` pour une méthode plus ancienne. */
  ici: boolean;
}

/** Les comptes d'une liste, calculés par la méthode : la page les affiche sans les recompter. */
export interface RecipeCounts {
  total: number;
  par_statut: Record<string, number>;
  completes: number;
  incompletes: number;
}

export interface RecipesViewData {
  catalogue: RecipeView[];
  projet: RecipeView[];
  /** `null` quand la méthode ne les publie pas (version plus ancienne) : la page dit « non publié ». */
  comptes: { catalogue: RecipeCounts; projet: RecipeCounts } | null;
}

export type RecipesSnapshot = SourceReading<{ recipes: RecipesViewData }>;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function fail(what: string): never {
  throw new EzkContractError(`${COMMANDE} : ${what}`);
}

function readRecipe(v: unknown): RecipeView {
  if (!isRecord(v)) fail('recette mal formée');
  const text = (k: string): string => {
    const value = v[k];
    return typeof value === 'string' ? value : fail(`champ ${k} absent`);
  };
  const { complete, missing } = v;
  if (typeof complete !== 'boolean') fail('champ complete absent');
  if (!Array.isArray(missing) || !missing.every((m) => typeof m === 'string'))
    fail('champ missing mal formé');
  return {
    id: text('id'),
    title: text('title'),
    makes: text('makes'),
    status: text('status'),
    source: text('source'),
    dir: text('dir'),
    complete,
    missing: [...missing],
    ici: v.ici === true,
  };
}

function readCounts(v: unknown): RecipeCounts {
  if (!isRecord(v) || !isRecord(v.par_statut)) fail('champ comptes mal formé');
  const { total, completes, incompletes, par_statut: parStatut } = v;
  const byStatus = Object.entries(parStatut);
  if (typeof total !== 'number' || typeof completes !== 'number' || typeof incompletes !== 'number')
    fail('champ comptes mal formé');
  if (!byStatus.every(([, n]) => typeof n === 'number')) fail('champ comptes mal formé');
  return {
    total,
    par_statut: Object.fromEntries(byStatus) as Record<string, number>,
    completes,
    incompletes,
  };
}

/** Le JSON publié, vérifié ; un format inconnu est refusé net, jamais deviné. */
export function translateRecipes(json: unknown): RecipesViewData {
  if (!isRecord(json)) fail('réponse mal formée');
  if (json.schema_version !== SUPPORTED_SCHEMA_VERSION)
    fail(
      `schema_version ${String(json.schema_version)} inconnu (attendu ${SUPPORTED_SCHEMA_VERSION})`,
    );
  if (!Array.isArray(json.catalogue) || !Array.isArray(json.projet))
    fail('catalogue ou projet absent');
  const comptes = isRecord(json.comptes)
    ? { catalogue: readCounts(json.comptes.catalogue), projet: readCounts(json.comptes.projet) }
    : null;
  return {
    catalogue: json.catalogue.map(readRecipe),
    projet: json.projet.map(readRecipe),
    comptes,
  };
}

export class EzkRecipesSource extends EzkSource<{ recipes: RecipesViewData }> {
  constructor(options: EzkSourceOptions) {
    super({ ttlMs: RECIPES_TTL_MS, ...options }, async (root, run) => ({
      recipes: translateRecipes(JSON.parse(await run(['--root', root, 'recipes', '--json']))),
    }));
  }
}
