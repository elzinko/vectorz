/**
 * Board unifié cop1 — la page d'une recette (fiche 20261114131616451, ADR-086).
 *
 * Le corps de la recette, section par section, dans l'ordre du gabarit, et les projets inscrits qui
 * l'implémentent. Tout vient de `/api/recipes/<projet>/<id>` : le daemon lance `ezk recipes show <id> --json`
 * et croise la source résolue avec la racine de chaque projet inscrit. La page ne lit jamais `recipes/*.md` ;
 * sans réponse, ou avec un format inconnu, elle dit pourquoi.
 */
import { useEffect, useState } from 'react';
import { InfoButton, PageHead } from './Chrome.js';
import { inlineMarkdown } from './inlineMarkdown.js';
import { markdownDocument } from './markdownDocument.js';
import { NonPublie } from './ObjetView.js';
import type { Recipe, RecipesData } from './RecipesView.js';
import type { BoardProject } from './types.js';

/** Une section du corps, telle que la méthode la publie. */
export interface RecipeSection {
  titre: string;
  texte: string;
}

/** Une recette telle que `ezk recipes show --json` la publie. */
export interface RecipeDetail extends Recipe {
  source_resolue: string | null;
  composes: string[];
  home: string;
  created: string;
  updated: string;
  sections: RecipeSection[];
}

type DetailState =
  | { kind: 'loading' }
  | { kind: 'ok'; recipe: RecipeDetail; implementedIn: string[] }
  | { kind: 'unavailable'; reason: string };

/** Délai avant de redemander la recette quand le daemon la lit encore. */
const LOADING_RETRY_MS = 2000;
const INFO_HEADER =
  'Source : ezk recipes show <id> --json (titre, ce qu’elle fabrique, statut, source, dates, recettes composées).';
const INFO_BODY = 'Source : ezk recipes show <id> --json (sections) : le corps est rendu section par section, pas en Markdown brut.';
const INFO_WHERE =
  'Source : ezk recipes show <id> --json (source résolue), croisée par le serveur de mission control avec la racine de chaque projet inscrit.';

/** L'état tel que la méthode le publie, écrit en français. */
export function statusLabel(status: string): string {
  if (status === 'ready') return 'prête';
  if (status === 'draft') return 'brouillon';
  return status || 'non publié';
}

/** « 2026-08-29 » en « 29 août 2026 » ; le texte reçu tel quel s'il n'est pas une date. */
function dateLabel(iso: string): string {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00Z`) : null;
  if (day === null || Number.isNaN(day.getTime())) return iso;
  return day.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function useRecipe(projet: string, id: string): DetailState {
  const [state, setState] = useState<DetailState>({ kind: 'loading' });
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = (): void => {
      fetch(`/api/recipes/${encodeURIComponent(projet)}/${encodeURIComponent(id)}`)
        .then(async (res) => {
          const body = (await res.json()) as {
            state?: string;
            recipe?: RecipeDetail;
            implementedIn?: string[];
            reason?: string;
            error?: string;
          };
          if (!alive) return;
          if (body.state === 'ok' && body.recipe) {
            setState({ kind: 'ok', recipe: body.recipe, implementedIn: body.implementedIn ?? [] });
          } else if (body.state === 'loading') {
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
  }, [projet, id]);
  return state;
}

interface PageProps {
  project: BoardProject;
  id: string;
  /** Le titre connu par la liste, montré tant que la recette se charge. */
  fallbackTitle: string;
  /** La liste que la vue a déjà lue : elle dit quelles recettes composées ont une page. */
  known: RecipesData;
  onOpenRecipe: (id: string, title: string) => void;
}

function Composes({ ids, known, onOpenRecipe }: { ids: string[]; known: Recipe[]; onOpenRecipe: PageProps['onOpenRecipe'] }): JSX.Element {
  if (ids.length === 0) return <span className="note">aucune autre recette</span>;
  return (
    <span className="inl">
      {ids.map((composed) => {
        const target = known.find((r) => r.id === composed);
        return target ? (
          <button key={composed} type="button" className="chip nt" onClick={() => onOpenRecipe(target.id, target.title || target.id)}>
            {target.title || target.id}
          </button>
        ) : (
          <span key={composed} className="chip nt">
            {composed}
          </span>
        );
      })}
    </span>
  );
}

function Header({ recipe, known, onOpenRecipe }: { recipe: RecipeDetail; known: Recipe[]; onOpenRecipe: PageProps['onOpenRecipe'] }): JSX.Element {
  return (
    <section className="card" aria-label="En-tête">
      <h3>
        <span>En-tête</span>
        <InfoButton text={INFO_HEADER} />
      </h3>
      <dl className="kv rcp-kv">
        <dt>Fabrique</dt>
        <dd>{recipe.makes ? inlineMarkdown(recipe.makes) : <NonPublie />}</dd>
        <dt>Fiche du livre</dt>
        <dd>{recipe.dir ? <span className="cmd">{recipe.dir}</span> : <NonPublie />}</dd>
        <dt>Compose</dt>
        <dd>
          <Composes ids={recipe.composes} known={known} onOpenRecipe={onOpenRecipe} />
        </dd>
      </dl>
    </section>
  );
}

function Body({ sections }: { sections: RecipeSection[] }): JSX.Element {
  return (
    <section className="card" aria-label="Le corps">
      <h3>
        <span>Le corps</span>
        <span className="lnk">rendu en sections, pas en Markdown brut</span>
        <InfoButton text={INFO_BODY} />
      </h3>
      <div className="rcp-sections">
        {sections.length === 0 ? (
          <p className="note">aucune section publiée</p>
        ) : (
          sections.map((s, i) => (
            <div key={`${i}:${s.titre}`} className="sec md-doc">
              <h4>{s.titre}</h4>
              {markdownDocument(s.texte)}
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function Where({ recipe, implementedIn, current }: { recipe: RecipeDetail; implementedIn: string[]; current: string }): JSX.Element {
  return (
    <section className="card" aria-label="Où elle est implémentée">
      <h3>
        <span>Où elle est implémentée</span>
        <InfoButton text={INFO_WHERE} />
      </h3>
      <div className="rcp-where">
        <div className="inl">
          <span className="note">Source :</span>
          {recipe.source_resolue ? <span className="cmd">{recipe.source_resolue}</span> : <NonPublie />}
        </div>
        <div className="inl">
          <span className="note">Implémentée dans :</span>
          {implementedIn.length === 0 ? (
            <span className="note">{recipe.source_resolue ? 'aucun projet inscrit' : 'non publié'}</span>
          ) : (
            implementedIn.map((name) => (
              <span key={name} className={name === current ? 'chip ok' : 'chip nt'}>
                {name}
              </span>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function Summary({ recipe, hereToo }: { recipe: RecipeDetail; hereToo: boolean }): JSX.Element {
  const dates = [
    recipe.created && `créée le ${dateLabel(recipe.created)}`,
    recipe.updated && `mise à jour le ${dateLabel(recipe.updated)}`,
    recipe.home && `home : ${recipe.home}`,
  ].filter(Boolean);
  return (
    <div className="inl">
      <span className={recipe.status === 'ready' ? 'chip ready' : 'chip idea'}>{statusLabel(recipe.status)}</span>
      {hereToo && <span className="chip ok">implémentée ici</span>}
      <span className="chip nt">
        {recipe.complete ? 'complète' : `incomplète : ${recipe.missing.length > 0 ? recipe.missing.join(', ') : 'front-matter illisible'}`}
      </span>
      <span className="note">{dates.length > 0 ? `· ${dates.join(' · ')}` : '· dates non publiées'}</span>
    </div>
  );
}

export function RecipePage({ project, id, fallbackTitle, known, onOpenRecipe }: PageProps): JSX.Element {
  const state = useRecipe(project.name, id);
  if (state.kind !== 'ok')
    return (
      <>
        <PageHead title={fallbackTitle} />
        <section className="card">
          <div className="row">
            <span className="ttl" role="status">
              {state.kind === 'loading' ? 'recette en cours de lecture' : `recette indisponible : ${state.reason}`}
            </span>
          </div>
        </section>
      </>
    );
  const { recipe, implementedIn } = state;
  return (
    <>
      <PageHead title={recipe.title || fallbackTitle} />
      <Summary recipe={recipe} hereToo={implementedIn.includes(project.name)} />
      <Header recipe={recipe} known={[...known.catalogue, ...known.projet]} onOpenRecipe={onOpenRecipe} />
      <Body sections={recipe.sections} />
      <Where recipe={recipe} implementedIn={implementedIn} current={project.name} />
    </>
  );
}
