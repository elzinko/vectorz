/**
 * Board unifié cop1 — la page « Catalogue des recettes » (fiche 20261129163317140, ADR-086).
 *
 * Toutes les recettes de la méthode en cartes, avec quatre tuiles de chiffres et des filtres. Tout vient de
 * `ezk recipes --json`, servi par `/api/recipes/<projet>` : la page ne devine rien. Chaque chiffre est le
 * nombre de cartes que sa grille montre quand on le clique : il se compte sur la même liste que la grille.
 * Une carte entière ouvre la page de la recette ; « + Ajouter » montre `ezk recipes add <id>` sans le lancer.
 */
import { useState } from 'react';
import { InfoButton, PageHead } from './Chrome.js';
import { openable } from './clickable.js';
import { CommandHint } from './PlanBits.js';
import { NOT_PUBLISHED, canAdd, catalogueRows, useRecipes, type Recipe, type Row } from './RecipesView.js';
import { statusLabel } from './RecipePage.js';
import type { BoardProject } from './types.js';

const INFO =
  'Toutes les recettes de la méthode. « ici » = implémentée dans ce projet. « source manquante » = la recette ne pointe pas encore vers du vrai code. Chaque chiffre est le nombre de cartes que le filtre correspondant montre. Source : ezk recipes --json.';

/** `suggest` du skill ezk-chef : lecture seule, deux chemins à fournir (rapport de sprint, récits de session) ; sans eux il refuse. */
const SUGGEST_COMMAND = '/ezk-chef suggest <rapport.json> <récit.md>';

type FilterId = 'all' | 'first' | 'ready' | 'draft' | 'ici' | 'incomplete';

/** Les filtres de la maquette ; une tuile pose le filtre de ce qu'elle compte. */
const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'toutes' },
  { id: 'first', label: "prêtes d'abord" },
  { id: 'ici', label: 'utilisées ici' },
  { id: 'incomplete', label: 'incomplètes' },
];
const TILES: { id: Exclude<FilterId, 'all' | 'first'>; label: string; note?: string }[] = [
  { id: 'ready', label: 'prêtes' },
  { id: 'draft', label: 'brouillons' },
  { id: 'incomplete', label: 'incomplètes', note: '(source manquante)' },
  { id: 'ici', label: 'implémentées ici' },
];

const isReady = ({ recipe }: Row): boolean => recipe.status === 'ready';

/** Les cartes qu'un filtre montre ; « prêtes d'abord » garde toutes les cartes, les prêtes en tête. */
function applyFilter(rows: Row[], filter: FilterId): Row[] {
  switch (filter) {
    case 'all':
      return rows;
    case 'first':
      return [...rows.filter(isReady), ...rows.filter((r) => !isReady(r))];
    case 'ready':
      return rows.filter(isReady);
    case 'draft':
      return rows.filter(({ recipe }) => recipe.status === 'draft');
    case 'ici':
      return rows.filter((r) => r.added);
    case 'incomplete':
      return rows.filter(({ recipe }) => !recipe.complete);
  }
}

/** Ce qui manque à une recette incomplète, dit comme la maquette quand c'est la source. */
function missingLabel(recipe: Recipe): string {
  return recipe.missing.includes('source') ? 'source manquante' : 'incomplète';
}

function RecipeCard({ row, onOpen }: { row: Row; onOpen: (r: Recipe) => void }): JSX.Element {
  const { recipe: r, added } = row;
  return (
    <li className="cat-card" {...openable(() => onOpen(r), r.title || r.id)}>
      <div className="t">{r.title || r.id}</div>
      <div className="m">
        <span className={r.status === 'ready' ? 'chip ready' : 'chip idea'}>{statusLabel(r.status)}</span>
        {added && <span className="chip ok">ici</span>}
        {!r.complete && (
          <span className="chip crit" title={`Champs requis absents : ${r.missing.length > 0 ? r.missing.join(', ') : 'front-matter illisible'}`}>
            {missingLabel(r)}
          </span>
        )}
      </div>
      <div className="m cat-makes">fabrique : {r.makes || NOT_PUBLISHED}</div>
      {canAdd(r, added) && (
        <div className="cat-add">
          <CommandHint label="+ Ajouter" command={`ezk recipes add ${r.id}`} />
        </div>
      )}
    </li>
  );
}

interface Props {
  project: BoardProject;
  /** Ouvre la page d'une recette (dans la vue Recettes). */
  onOpenRecipe: (id: string, title: string) => void;
}

export function CatalogueView({ project, onOpenRecipe }: Props): JSX.Element {
  const state = useRecipes(project.name);
  const [filter, setFilter] = useState<FilterId>('all');

  if (state.kind !== 'ok') {
    return (
      <>
        <PageHead title="Catalogue des recettes" />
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

  const rows = catalogueRows(state.recipes);
  const shown = applyFilter(rows, filter);
  const toggle = (id: FilterId): void => setFilter((now) => (now === id ? 'all' : id));
  return (
    <>
      <PageHead title="Catalogue des recettes">
        <div className="sp">
          <CommandHint label="Proposer une recette" command={SUGGEST_COMMAND} />
        </div>
      </PageHead>
      <section className="card" aria-label="Recettes du catalogue">
        <h3>
          <span>{rows.length} recettes</span>
          <InfoButton text={INFO} />
        </h3>
        <div className="mgrid">
          {TILES.map((t) => {
            const count = applyFilter(rows, t.id).length;
            return (
              <button
                key={t.id}
                type="button"
                className="mcell mtile"
                aria-pressed={filter === t.id}
                aria-label={`${count} ${t.label}`}
                onClick={() => toggle(t.id)}
              >
                <div className="mv">{count}</div>
                <div className="mk">
                  {t.label} {t.note && <span className="note">{t.note}</span>}
                </div>
              </button>
            );
          })}
        </div>
        <div className="bd">
          <div className="cat-filters">
            <span className="rcp-group" role="group" aria-label="Filtre">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" className={filter === f.id ? 'tgl on' : 'tgl'} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </span>
            <span className="note" role="status">
              {shown.length} sur {rows.length} recettes
            </span>
          </div>
          {shown.length === 0 ? (
            <p className="mnote">{rows.length === 0 ? 'aucune recette publiée' : 'aucune recette ne correspond'}</p>
          ) : (
            <ul className="cat-grid" aria-label="Cartes des recettes">
              {shown.map((row) => (
                <RecipeCard key={`${row.recipe.dir}:${row.recipe.id}`} row={row} onOpen={(r) => onOpenRecipe(r.id, r.title || r.id)} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
