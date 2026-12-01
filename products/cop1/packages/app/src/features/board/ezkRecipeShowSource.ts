/**
 * ezkRecipeShowSource — UNE recette (fiche 20261114131616451, ADR-086) : `ezk recipes show <id> --json`,
 * vérifié pour la page Recette. La méthode publie le corps, section par section ; la page ne lit jamais
 * `recipes/*.md`. Une recette est relue au plus toutes les cinq minutes, comme la liste.
 *
 * L'identifiant vient de l'adresse demandée au serveur : il n'atteint la commande qu'après la liste
 * blanche `isRecipeId`, et la commande part sans shell (`execFile`).
 */
import { EzkContractError } from './ezkPlanTranslator.js';
import { EzkSource, type EzkSourceOptions, type SourceReading } from './ezkSource.js';

const SUPPORTED_SCHEMA_VERSION = 1;
const COMMANDE = 'ezk recipes show --json';
const RECIPE_TTL_MS = 5 * 60_000;
/** Lettres, chiffres, « - » et « _ » : jamais un « - » en tête (une option), jamais un chemin. */
const RECIPE_ID = /^[A-Za-z0-9_][A-Za-z0-9_-]{0,79}$/;

/** Une section du corps d'une recette, dans l'ordre du gabarit. */
export interface RecipeSection {
  titre: string;
  texte: string;
}

/** Une recette telle que `ezk recipes show --json` la publie. */
export interface RecipeShow {
  id: string;
  title: string;
  makes: string;
  status: string;
  source: string;
  /** Le chemin absolu de l'implémentation de référence, `~` développé ; `null` si la méthode n'a pas pu le dire. */
  source_resolue: string | null;
  dir: string;
  complete: boolean;
  missing: string[];
  ici: boolean;
  /** Les recettes que celle-ci compose, par identifiant (ou par nom si la méthode ne la connaît pas). */
  composes: string[];
  home: string;
  created: string;
  updated: string;
  sections: RecipeSection[];
}

export type RecipeShowSnapshot = SourceReading<{ recipe: RecipeShow }>;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const isRecipeId = (id: string): boolean => RECIPE_ID.test(id);

function fail(what: string): never {
  throw new EzkContractError(`${COMMANDE} : ${what}`);
}

function strings(v: unknown, field: string): string[] {
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) fail(`champ ${field} mal formé`);
  return [...(v as string[])];
}

function readSection(v: unknown): RecipeSection {
  if (!isRecord(v) || typeof v.titre !== 'string' || typeof v.texte !== 'string')
    fail('section mal formée');
  return { titre: v.titre, texte: v.texte };
}

/** Le JSON publié, vérifié ; un format inconnu est refusé net, jamais deviné. */
export function translateRecipeShow(json: unknown): RecipeShow {
  if (!isRecord(json)) fail('réponse mal formée');
  if (json.schema_version !== SUPPORTED_SCHEMA_VERSION)
    fail(
      `schema_version ${String(json.schema_version)} inconnu (attendu ${SUPPORTED_SCHEMA_VERSION})`,
    );
  const text = (k: string): string => {
    const value = json[k];
    return typeof value === 'string' ? value : fail(`champ ${k} absent`);
  };
  const { complete, ici, source_resolue: resolved, sections } = json;
  if (typeof complete !== 'boolean') fail('champ complete absent');
  if (resolved !== null && typeof resolved !== 'string') fail('champ source_resolue mal formé');
  if (!Array.isArray(sections)) fail('champ sections absent');
  return {
    id: text('id'),
    title: text('title'),
    makes: text('makes'),
    status: text('status'),
    source: text('source'),
    source_resolue: resolved,
    dir: text('dir'),
    complete,
    missing: strings(json.missing, 'missing'),
    ici: ici === true,
    composes: strings(json.composes, 'composes'),
    home: text('home'),
    created: text('created'),
    updated: text('updated'),
    sections: sections.map(readSection),
  };
}

/** Une lecture par recette : chacune garde sa dernière réponse, relue en arrière-plan. */
export class EzkRecipeShowSource {
  private readonly byId = new Map<string, EzkSource<{ recipe: RecipeShow }>>();

  constructor(private readonly options: EzkSourceOptions) {}

  get(root: string, id: string): RecipeShowSnapshot {
    if (!isRecipeId(id))
      return {
        state: 'unavailable',
        reason: `identifiant de recette refusé : « ${id.slice(0, 40)} »`,
      };
    let source = this.byId.get(id);
    if (!source) {
      source = new EzkSource(
        { ttlMs: RECIPE_TTL_MS, ...this.options },
        async (projectRoot, run) => ({
          recipe: translateRecipeShow(
            JSON.parse(await run(['--root', projectRoot, 'recipes', 'show', id, '--json'])),
          ),
        }),
      );
      this.byId.set(id, source);
    }
    return source.get(root);
  }
}
