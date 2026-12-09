/**
 * Board unifié cop1 — vue Recettes (fiches 20261104090518109, 20261126170000111 et 20261114131616451).
 *
 * Une liste compacte : le catalogue de la méthode et les recettes du projet réunis, avec recherche, filtres
 * (toutes, prêtes, ajoutées), une ligne par recette et « Afficher plus ». Tout vient de `ezk recipes --json`,
 * servi par le daemon (`/api/recipes/<projet>`) : la vue ne devine rien, ses comptes sont ceux de la méthode.
 * Une ligne ouvre la page de la recette (`RecipePage`). « + Ajouter » (fiche 20261126170000115) montre la
 * commande `ezk recipes add <id>` sans la lancer ; il n'est offert que là où la méthode l'accepte : une
 * recette prête, complète, pas encore ajoutée.
 */
import { useEffect, useState } from 'react';
import type { BoardProject } from './types.js';
import { InfoButton, PageHead } from './Chrome.js';
import { openable } from './clickable.js';
import type { ObjetRef } from './objetModel.js';
import { CommandHint } from './PlanBits.js';
import { RecipePage, statusLabel } from './RecipePage.js';

/** Une recette telle que la méthode la publie. */
export interface Recipe {
  id: string;
  title: string;
  makes: string;
  status: string;
  source: string;
  dir: string;
  complete: boolean;
  missing: string[];
  /** Implémentée dans ce projet : déclarée par lui, ou sa source y mène (fiche 20261104103403956). */
  ici?: boolean;
}

/** Les comptes d'une liste, tels que la méthode les publie. */
interface Counts {
  total: number;
  par_statut: Record<string, number>;
  completes: number;
  incompletes: number;
}

export interface RecipesData {
  catalogue: Recipe[];
  projet: Recipe[];
  /** `null` quand la méthode ne les publie pas. */
  comptes: { catalogue: Counts; projet: Counts } | null;
}

type RecipesState = { kind: 'loading' } | { kind: 'ok'; recipes: RecipesData } | { kind: 'unavailable'; reason: string };

/** Délai avant de redemander les recettes quand le daemon les lit encore. */
const LOADING_RETRY_MS = 2000;
export const NOT_PUBLISHED = 'non publié';
/** Lignes montrées sur la page ; « Afficher plus » ouvre le catalogue entier (comme la maquette). */
const PAGE_SIZE = 7;
const INFO =
  'Le catalogue de la méthode réuni aux recettes du projet. « Ajoutée » = implémentée dans ce projet. Une recette incomplète (champ requis manquant) est signalée. Source : ezk recipes --json.';
const FILTERS = [
  { id: 'all', label: 'toutes' },
  { id: 'ready', label: 'prêtes' },
  { id: 'added', label: 'ajoutées' },
] as const;
type FilterId = (typeof FILTERS)[number]['id'];

/** Une recette de la liste, avec sa marque « ajoutée » (calculée depuis `ici` et les recettes du projet). */
export interface Row {
  recipe: Recipe;
  added: boolean;
}

/** Les recettes du catalogue de la méthode ; ajoutée = déclarée par le projet ou implémentée ici. */
export function catalogueRows({ catalogue, projet }: Pick<RecipesData, 'catalogue' | 'projet'>): Row[] {
  const declared = new Set(projet.map((r) => r.id));
  return catalogue.map((recipe) => ({ recipe, added: recipe.ici === true || declared.has(recipe.id) }));
}

/** Catalogue + recettes du projet, sans doublon. */
function mergeRecipes({ catalogue, projet }: Pick<RecipesData, 'catalogue' | 'projet'>): Row[] {
  const known = new Set(catalogue.map((r) => r.id));
  const fromCatalogue = catalogueRows({ catalogue, projet });
  const projectOnly = projet.filter((r) => !known.has(r.id)).map((recipe) => ({ recipe, added: true }));
  return [...fromCatalogue, ...projectOnly];
}

/** Le groupe d'une recette dans la liste : ajoutée ici, puis prête, puis brouillon complet, puis incomplète. */
function groupOf({ recipe: r, added }: Row): number {
  if (added) return 0;
  if (!r.complete) return 3;
  return r.status === 'ready' ? 1 : 2;
}

/** La liste rangée par groupe ; l'ordre de la méthode est gardé à l'intérieur d'un groupe (tri stable). */
export function sortRows(rows: Row[]): Row[] {
  return rows.map((row, i) => ({ row, i })).sort((a, b) => groupOf(a.row) - groupOf(b.row) || a.i - b.i).map(({ row }) => row);
}

/** Les statuts comptés, dans l'ordre de lecture, avec leur pluriel ; un statut inconnu garde son nom. */
const STATUS_COUNT_LABEL: Record<string, string> = { ready: 'prêtes', draft: 'brouillons', sans_statut: 'sans statut' };

/** « 3 prêtes · 13 brouillons », dans l'ordre des statuts connus puis des autres. */
function byStatus(parStatut: Record<string, number>): string {
  const known = Object.keys(STATUS_COUNT_LABEL).filter((k) => k in parStatut);
  const others = Object.keys(parStatut).filter((k) => !(k in STATUS_COUNT_LABEL));
  return [...known, ...others].map((k) => `${parStatut[k]} ${STATUS_COUNT_LABEL[k] ?? k}`).join(' · ');
}

/** Le détail des comptes de la méthode, en texte discret : jamais recalculé ici ; absent, la page le dit. */
function CountsLine({ comptes }: { comptes: RecipesData['comptes'] }): JSX.Element {
  const c = comptes?.catalogue;
  const detail = c ? [byStatus(c.par_statut), `${c.completes} complètes`, `${c.incompletes} incomplètes`].filter(Boolean).join(' · ') : 'comptes non publiés';
  return (
    <p className="note rcp-counts" aria-label="Comptes">
      {detail}
    </p>
  );
}

function CheckIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** `ezk recipes add` n'accepte qu'une recette prête (et donc complète) ; ailleurs il refuse avec le code 1. */
export const canAdd = (r: Recipe, added: boolean): boolean => r.status === 'ready' && r.complete && !added;

function RecipeRow({ row, onOpen }: { row: Row; onOpen: (r: Recipe) => void }): JSX.Element {
  const { recipe: r, added } = row;
  return (
    <li className="rcp" {...openable(() => onOpen(r), r.title || r.id)}>
      <div className="rcp-b">
        <b className="rcp-t">{r.title || r.id}</b>
        <span className="rcp-d">{r.makes || NOT_PUBLISHED}</span>
      </div>
      <span className="rcp-s">
        <span className={r.status === 'ready' ? 'chip ready' : 'chip idea'}>{statusLabel(r.status)}</span>
      </span>
      <span className="rcp-a">
        {added && (
          <span className="added">
            <CheckIcon /> Ajoutée
          </span>
        )}
        {canAdd(r, added) && <CommandHint label="+ Ajouter" command={`ezk recipes add ${r.id}`} />}
        {!r.complete && (
          <button
            type="button"
            className="btn off sm"
            disabled
            title={`Champs requis absents : ${r.missing.length > 0 ? r.missing.join(', ') : 'front-matter illisible'}`}
          >
            Incomplète
          </button>
        )}
      </span>
    </li>
  );
}

function RecipesList({ data, onOpen, onOpenCatalogue }: { data: RecipesData; onOpen: (r: Recipe) => void; onOpenCatalogue: () => void }): JSX.Element {
  const [filter, setFilter] = useState<FilterId>('all');
  const [query, setQuery] = useState('');
  const rows = sortRows(mergeRecipes(data));
  // Le compte du titre vient de la même liste que les lignes et le filtre « ajoutées ».
  const addedCount = rows.filter((r) => r.added).length;
  const needle = query.trim().toLowerCase();
  const filtered = rows.filter(
    ({ recipe: r, added }) =>
      (filter === 'all' || (filter === 'ready' ? r.status === 'ready' : added)) &&
      (needle === '' || `${r.title || r.id} ${r.makes}`.toLowerCase().includes(needle)),
  );
  const visible = filtered.slice(0, PAGE_SIZE);
  return (
    <>
      <PageHead title="Recettes" />
      <section className="card" aria-label="Recettes disponibles">
        <h3>
          <span>Recettes disponibles</span>
          <span className="lnk cnt">{rows.length} · {addedCount} ajoutées</span>
          <InfoButton text={INFO} />
        </h3>
        <div className="rcp-body">
          <CountsLine comptes={data.comptes} />
          <div className="rcp-filters">
            <input
              type="search"
              className="rcp-search"
              placeholder="Rechercher une recette…"
              aria-label="Rechercher une recette"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="rcp-group" role="group" aria-label="Filtre">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={filter === f.id ? 'tgl on' : 'tgl'}
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </span>
          </div>
          {filtered.length === 0 ? (
            <p className="mnote">{rows.length === 0 ? 'aucune recette publiée' : 'aucune recette ne correspond'}</p>
          ) : (
            <ul className="rcp-list" aria-label="Recettes">
              {visible.map((row) => (
                <RecipeRow key={`${row.recipe.dir}:${row.recipe.id}`} row={row} onOpen={onOpen} />
              ))}
            </ul>
          )}
          <div className="rcp-foot">
            <span />
            {visible.length < filtered.length ? (
              <button type="button" className="btn ghost sm more-btn" onClick={onOpenCatalogue}>
                Afficher plus
              </button>
            ) : (
              <span />
            )}
            <span className="meta" role="status">
              {visible.length} sur {filtered.length} recettes
            </span>
          </div>
        </div>
      </section>
    </>
  );
}

interface ViewProps {
  project: BoardProject;
  /** La recette à ouvrir d'emblée (retour de navigation) ; `null` = la liste. */
  initialOpen: string | null;
  onFocusChange: (focus: { id: string; title: string } | null) => void;
  /** Ouvre la page du catalogue entier de la méthode. */
  onOpenCatalogue: () => void;
  /** Ouvre la page d'un objet de la loi (l'agent gardien d'une recette). */
  onOpenObjet: (ref: ObjetRef) => void;
  /** Ouvre la page Règles sur le catalogue, filtré sur cette catégorie. */
  onOpenRules: (categorie: string) => void;
}

/** Les recettes du projet, lues auprès du serveur local ; il redemande tant que le serveur lit encore. */
export function useRecipes(projectName: string): RecipesState {
  const [state, setState] = useState<RecipesState>({ kind: 'loading' });
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = (): void => {
      fetch(`/api/recipes/${encodeURIComponent(projectName)}`)
        .then(async (res) => {
          const body = (await res.json()) as { state?: string; recipes?: RecipesData; reason?: string; error?: string };
          if (!alive) return;
          if (body.state === 'ok' && body.recipes) setState({ kind: 'ok', recipes: body.recipes });
          else if (body.state === 'loading') {
            setState({ kind: 'loading' });
            timer = setTimeout(load, LOADING_RETRY_MS);
          } else setState({ kind: 'unavailable', reason: body.reason ?? body.error ?? `réponse ${res.status}` });
        })
        .catch(() => {
          if (alive) setState({ kind: 'unavailable', reason: 'serveur de mission control injoignable' });
        });
    };
    setState({ kind: 'loading' });
    load();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [projectName]);
  return state;
}

export function RecipesView({ project, initialOpen, onFocusChange, onOpenCatalogue, onOpenObjet, onOpenRules }: ViewProps): JSX.Element {
  const state = useRecipes(project.name);
  const [openId, setOpenId] = useState<string | null>(initialOpen);
  const openRecipe = (id: string, title: string): void => {
    setOpenId(id);
    onFocusChange({ id, title });
  };

  if (state.kind === 'ok' && openId !== null) {
    const all = [...state.recipes.catalogue, ...state.recipes.projet];
    return (
      <RecipePage
        project={project}
        id={openId}
        fallbackTitle={all.find((r) => r.id === openId)?.title || openId}
        known={state.recipes}
        onOpenRecipe={openRecipe}
        onOpenObjet={onOpenObjet}
        onOpenRules={onOpenRules}
      />
    );
  }
  if (state.kind === 'ok') return <RecipesList data={state.recipes} onOpen={(r) => openRecipe(r.id, r.title || r.id)} onOpenCatalogue={onOpenCatalogue} />;
  return (
    <>
      <PageHead title="Recettes" />
      <section className="card">
        <div className="row">
          <span className="ttl" role="status">
            {state.kind === 'loading' ? 'recettes en cours de lecture' : `recettes indisponibles : ${state.reason}`}
          </span>
        </div>
      </section>
    </>
  );
}
