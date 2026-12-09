/**
 * Board unifié cop1 — la page d'une recette (fiche 20261114131616451, ADR-086).
 *
 * Le corps de la recette, section par section, dans l'ordre du gabarit, et les projets inscrits qui
 * l'implémentent. Tout vient de `/api/recipes/<projet>/<id>` : le daemon lance `ezk recipes show <id> --json`
 * et croise la source résolue avec la racine de chaque projet inscrit. La page ne lit jamais `recipes/*.md` ;
 * sans réponse, ou avec un format inconnu, elle dit pourquoi.
 *
 * « Qui en répond » (fiche 20261129175147914) : le gardien et les règles viennent de la loi publiée
 * (`/api/law/<projet>`, la lecture de l'Annuaire) ; le point d'entrée n'est publié par aucune commande.
 */
import { useEffect, useState } from 'react';
import { LAW_READING, guardiansOf, rulesOfCategory } from './annuaireModel.js';
import { InfoButton, PageHead } from './Chrome.js';
import { inlineMarkdown } from './inlineMarkdown.js';
import { projectFolder } from './configModel.js';
import type { LawData } from './lawModel.js';
import { markdownDocument } from './markdownDocument.js';
import { shellQuote } from './AddProjectModal.js';
import { NonPublie, NonPublieParce } from './ObjetView.js';
import { CommandHint } from './PlanBits.js';
import { type ObjetRef, agentRef } from './objetModel.js';
import type { Recipe, RecipesData } from './RecipesView.js';
import type { BoardProject } from './types.js';
import { useDaemonContract } from './useDaemonContract.js';

/** La commande qui revalide une recette : `check` du skill ezk-chef prend l'`id` du front-matter (SKILL.md, tableau « Usage »). */
const checkCommand = (id: string): string => `/ezk-chef check ${id}`;

/** La commande qui ouvre le dossier d'implémentation, comme « Ouvrir dans l'éditeur » d'un fichier : `code` ouvre aussi un dossier. */
const openFolderCommand = (path: string): string => `code ${shellQuote(path)}`;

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
const INFO_WHO =
  'Source : ezk law show --json (les règles de la catégorie recipe et l’agent qui les vérifie). Le point d’entrée n’est pas publié par la méthode.';
/** La catégorie que la méthode donne aux règles des recettes. */
const RECIPE_CATEGORY = 'recipe';
const ENTRY_POINT_WHY = 'La méthode ne relie pas une recette à sa compétence : ce lien n’existe que dans le texte de sa description.';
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

/**
 * Un chemin dans le dossier du projet s'écrit relatif à ce dossier ; un chemin hors du projet reste entier.
 * Le dossier vient de la racine que la méthode publie avec la config (`config.root`), telle quelle ou ramenée
 * à l'arbre principal quand c'est un worktree. Sans racine publiée, rien n'est coupé.
 */
export function relativeToProject(path: string, root: string | undefined): string {
  if (!root) return path;
  for (const base of [root, projectFolder(root)]) {
    const prefix = `${base.replace(/\/+$/, '')}/`;
    if (path.startsWith(prefix) && path.length > prefix.length) return path.slice(prefix.length);
  }
  return path;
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
  onOpenObjet: (ref: ObjetRef) => void;
  onOpenRules: (categorie: string) => void;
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

const isIngredients = (s: RecipeSection): boolean => /^ingrédients\b/i.test(s.titre);
const isTools = (s: RecipeSection): boolean => /^ustensiles\b/i.test(s.titre);

/** Les sections dans l'ordre publié ; Ingrédients et Ustensiles forment un rang quand la recette porte les deux. */
type BodyItem = { kind: 'section'; section: RecipeSection } | { kind: 'pair'; first: RecipeSection; second: RecipeSection };

function bodyItems(sections: RecipeSection[]): BodyItem[] {
  const ingredients = sections.find(isIngredients);
  const tools = sections.find(isTools);
  if (!ingredients || !tools) return sections.map((section) => ({ kind: 'section', section }));
  const [first, second] = sections.indexOf(ingredients) < sections.indexOf(tools) ? [ingredients, tools] : [tools, ingredients];
  return sections.flatMap((section): BodyItem[] => {
    if (section === first) return [{ kind: 'pair', first, second }];
    return section === second ? [] : [{ kind: 'section', section }];
  });
}

function Section({ section }: { section: RecipeSection }): JSX.Element {
  return (
    <div className="sec md-doc">
      <h4>{section.titre}</h4>
      {markdownDocument(section.texte)}
    </div>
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
          bodyItems(sections).map((item, i) =>
            item.kind === 'pair' ? (
              <div key={`${i}:pair`} className="rcp-pair">
                <Section section={item.first} />
                <Section section={item.second} />
              </div>
            ) : (
              <Section key={`${i}:${item.section.titre}`} section={item.section} />
            ),
          )
        )}
      </div>
    </section>
  );
}

function Where({ recipe, implementedIn, current, root }: { recipe: RecipeDetail; implementedIn: string[]; current: string; root: string | undefined }): JSX.Element {
  return (
    <section className="card" aria-label="Où elle est implémentée">
      <h3>
        <span>Où elle est implémentée</span>
        <InfoButton text={INFO_WHERE} />
      </h3>
      <div className="rcp-where">
        <div className="inl">
          <span className="note">Source :</span>
          {recipe.source_resolue ? (
            <>
              <span className="cmd" title={recipe.source_resolue}>
                {relativeToProject(recipe.source_resolue, root)}
              </span>
              {implementedIn.includes(current) && <CommandHint label="Ouvrir le dossier" command={openFolderCommand(relativeToProject(recipe.source_resolue, root))} />}
            </>
          ) : (
            <NonPublie />
          )}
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

interface WhoProps {
  project: BoardProject;
  onOpenObjet: (ref: ObjetRef) => void;
  /** Ouvre la page Règles sur le catalogue, filtré sur cette catégorie. */
  onOpenRules: (categorie: string) => void;
}

/** Le gardien et les règles viennent de la loi publiée ; le point d'entrée n'est publié par aucune commande. */
function Who({ project, onOpenObjet, onOpenRules }: WhoProps): JSX.Element {
  const law = useDaemonContract<LawData>(project.name, LAW_READING);
  const rules = law.kind === 'ok' ? rulesOfCategory(law.contract.regles, RECIPE_CATEGORY) : [];
  const guardians = guardiansOf(rules);
  const reading = (render: () => JSX.Element): JSX.Element => {
    if (law.kind === 'loading') return <span className="note">lecture…</span>;
    if (law.kind === 'unavailable') return <NonPublieParce reason={law.reason} />;
    return render();
  };
  return (
    <section className="card" aria-label="Qui en répond">
      <h3>
        <span>Qui en répond</span>
        <InfoButton text={INFO_WHO} />
      </h3>
      <dl className="kv rcp-kv">
        <dt>Gardien</dt>
        <dd>
          {reading(() =>
            guardians.length === 0 ? (
              <NonPublie />
            ) : (
              <span className="inl">
                {guardians.map((name) => (
                  <button key={name} type="button" className="chip ag" onClick={() => onOpenObjet(agentRef(name))}>
                    {name}
                  </button>
                ))}
              </span>
            ),
          )}
        </dd>
        <dt>Point d’entrée</dt>
        <dd>
          <span title={ENTRY_POINT_WHY}>
            <NonPublie />
          </span>
        </dd>
        <dt>Règles</dt>
        <dd>
          {reading(() => {
            const label = `${rules.length} règle${rules.length > 1 ? 's' : ''} de la catégorie recette`;
            return rules.length === 0 ? (
              <span className="note">aucune règle de la catégorie recette</span>
            ) : (
              <button type="button" className="chip rg" onClick={() => onOpenRules(RECIPE_CATEGORY)}>
                {label}
              </button>
            );
          })}
        </dd>
      </dl>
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

export function RecipePage({ project, id, fallbackTitle, known, onOpenRecipe, onOpenObjet, onOpenRules }: PageProps): JSX.Element {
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
      <PageHead title={recipe.title || fallbackTitle}>
        <div className="sp">
          <CommandHint label="Vérifier la recette" command={checkCommand(recipe.id)} />
        </div>
      </PageHead>
      <Summary recipe={recipe} hereToo={implementedIn.includes(project.name)} />
      <Header recipe={recipe} known={[...known.catalogue, ...known.projet]} onOpenRecipe={onOpenRecipe} />
      <Body sections={recipe.sections} />
      <Where recipe={recipe} implementedIn={implementedIn} current={project.name} root={project.config?.root} />
      <Who project={project} onOpenObjet={onOpenObjet} onOpenRules={onOpenRules} />
    </>
  );
}
