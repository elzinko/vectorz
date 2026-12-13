/**
 * Board unifié cop1 (ADR-074) — la coque.
 *
 * L'en-tête (marque, sélecteur de projet, recherche, bouton ⚙), la navigation de
 * gauche (Global / Projet) et la zone principale qui route vers une vue. La vue
 * d'ensemble est livrée ici (tranche 20261012231419185) ; chaque autre vue vit
 * dans son fichier, la dernière à arriver étant « Process » (fiche 20261102123552183).
 */
import { useEffect, useRef, useState } from 'react';
import { AddProjectModal } from './AddProjectModal.js';
import { Crumb, Footer, latestTaggedVersion, type CrumbItem } from './Chrome.js';
import { ConfigView } from './ConfigView.js';
import { PluginView } from './PluginView.js';
import { defaultToolConfig, type Role, type Tier } from './configModel.js';
import { ToolConfigView } from './ToolConfigView.js';
import type { BoardData, FicheDetail, PlanState } from './types.js';
import { AlertsBell } from './AlertsBell.js';
import { FichePage, RevuePage, type Pouce } from './FichePage.js';
import { FichesView, type FichesOpen } from './FichesView.js';
import { FileView, type FileBase } from './FileView.js';
import { FleetView } from './FleetView.js';
import type { TileTarget } from './ProjectCard.js';
import { OverviewView } from './OverviewView.js';
import { ObjectifsView } from './ObjectifsView.js';
import { VersionsView } from './VersionsView.js';
import { LawView, type RulesScope } from './LawView.js';
import { CatalogueView } from './CatalogueView.js';
import { RecipesView } from './RecipesView.js';
import { GraphMap } from './GraphMap.js';
import { type ProcessTab, ProcessView } from './ProcessView.js';
import { RunDetailView } from './RunDetailView.js';
import { MesuresView } from './MesuresView.js';
import { RetrosView, type RetroFocus } from './RetrosView.js';
import { ObjetView } from './ObjetView.js';
import type { ObjetRef } from './objetModel.js';
import { SessionsView } from './SessionsView.js';
import { SprintsView, sprintLabel } from './SprintsView.js';
import type { ViewId } from './viewIds.js';

/** Le projet affiché par défaut à l'ouverture du board. */
const DEFAULT_PROJECT = 'vectorz';
/** Délai avant de redemander le board quand une lecture se charge ou se relit côté serveur. */
const LOADING_RETRY_MS = 2000;
/** Rythme auquel une page ouverte redemande le board : la méthode a pu changer entre-temps. Chaque
 *  demande est servie depuis la copie du serveur, qui ne relit `ezk` qu'au plus toutes les 30 s. */
const REFRESH_MS = 15_000;

interface NavItem {
  id: ViewId;
  label: string;
}

/** Le menu suit la portée (fiche 20261114131616818), puis l'ordre de la maquette (fiche 20261124111116126). */
const PROJECT_NAV: NavItem[] = [
  { id: 'overview', label: "Vue d'ensemble" },
  { id: 'objectifs', label: 'Objectifs' },
  { id: 'fiches', label: 'Fiches' },
  { id: 'sprints', label: 'Sprints' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'retros', label: 'Rétros' },
  { id: 'mesures', label: 'Mesures' },
  { id: 'versions', label: 'Versions' },
  { id: 'process', label: 'Process' },
  { id: 'law', label: 'Règles' },
  { id: 'config', label: 'Configuration' },
  { id: 'recipes', label: 'Recettes' },
];

/** La page d'où l'on ouvre un objet : une vue, ou l'onglet « L'annuaire » de Process. */
type ObjetRoot = ViewId | 'annuaire';

const ANNUAIRE_LABEL = 'L’annuaire';

/** Le groupe Global : Projets, rien d'autre ; l'Annuaire de la méthode est un onglet de Process (fiche 20261201120000302). */
const GLOBAL_NAV: NavItem[] = [
  { id: 'fleet', label: 'Projets' },
];

/** La page que chaque sorte de tuile ouvre. */
const TILE_VIEW: Record<'sprint' | 'objectif' | 'retro' | 'fiches' | 'versions' | 'sprints' | 'retros' | 'process', ViewId> = {
  process: 'process',
  sprint: 'sprints',
  objectif: 'objectifs',
  retro: 'retros',
  fiches: 'fiches',
  versions: 'versions',
  sprints: 'sprints',
  retros: 'retros',
};

/** Où en est la source des données du board. */
type BoardSource =
  | { kind: 'loading' }
  | { kind: 'unreachable' }
  | { kind: 'empty' }
  | { kind: 'live'; data: BoardData };

const SOURCE_MESSAGE: Record<Exclude<BoardSource['kind'], 'live'>, string> = {
  loading: 'chargement du board…',
  unreachable: 'serveur de mission control injoignable',
  empty: 'aucun projet surveillé',
};

/** Écran sans données : un message clair, jamais des chiffres d'exemple. */
function SourceMessage({ kind }: { kind: Exclude<BoardSource['kind'], 'live'> }): JSX.Element {
  return (
    <div className="bd">
      <div className="top">
        <span className="brand">
          <span className="dot" aria-hidden="true" />
          Mission control
          <span className="src-sample" role="status">
            {SOURCE_MESSAGE[kind]}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Un chiffre plus frais arrive-t-il bientôt pour cette lecture ? */
function awaitsFresher(state: PlanState | undefined): boolean {
  return state?.state === 'loading' || state?.refreshing === true;
}

/**
 * Pose le pouce de revue par le daemon, qui lance `ezk review verdict` (fiche 20261102151630248).
 * Rend le message d'erreur, ou `null` si c'est posé ; dans ce cas, `onDone` fait redemander le board.
 */
async function postVerdict(
  projet: string,
  id: string,
  pouce: Pouce,
  onDone: () => void,
): Promise<string | null> {
  try {
    const res = await fetch('/api/verdict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projet, id, pouce }),
    });
    if (res.ok) {
      onDone();
      return null;
    }
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return body.error ?? `pouce refusé (HTTP ${res.status})`;
  } catch {
    return 'serveur de mission control injoignable';
  }
}

/** Le message à montrer quand le plan d'un projet n'est pas arrivé ; `null` s'il l'est. */
function planMessage(plan: PlanState | undefined): string | null {
  if (!plan || plan.state === 'ok') return null;
  return plan.state === 'loading' ? 'plan en cours de chargement' : `plan indisponible : ${plan.reason}`;
}

export function Board(): JSX.Element {
  const [projectName, setProjectName] = useState<string>(DEFAULT_PROJECT);
  // Accueil « Tous les projets » (cas 8 piste 1) en tête de nav Global ; le board par
  // projet, lui, ne change pas — on ouvre comme avant sur sa vue d'ensemble.
  const [view, setView] = useState<ViewId>('overview');
  // Drill-down dans la vue courante (détail d'un run) — null = la vue elle-même.
  const [runDetailId, setRunDetailId] = useState<string | null>(null);
  // Le sprint à ouvrir quand une autre page mène à la page Sprints (page d'une session).
  const [sprintFocus, setSprintFocus] = useState<string | null>(null);
  const [versionFocus, setVersionFocus] = useState<string | null>(null);
  const [objectifFocus, setObjectifFocus] = useState<string | null>(null);
  // Les filtres sur lesquels la liste Fiches s'ouvre (depuis un objectif, ou depuis « À versionner »).
  const [fichesOpen, setFichesOpen] = useState<FichesOpen | null>(null);
  // La session close ouverte, retrouvée au retour du détail d'un lancement.
  const [sessionFocus, setSessionFocus] = useState<number | null>(null);
  const [retroFocus, setRetroFocus] = useState<RetroFocus | null>(null);
  // La recette ouverte dans la vue Recettes (fiche 20261114131616451) : son id pour la rouvrir, son titre pour le fil d'Ariane.
  const [recipeFocus, setRecipeFocus] = useState<{ id: string; title: string } | null>(null);
  // La page du plugin GitHub, ouverte depuis Configuration.
  const [pluginOpen, setPluginOpen] = useState(false);
  // Les pages d'un objet de la loi : les objets ouverts de proche en proche, et la vue d'où l'on vient.
  const [objetStack, setObjetStack] = useState<ObjetRef[]>([]);
  const [objetRoot, setObjetRoot] = useState<ObjetRoot>('annuaire');
  // Le fichier Markdown ouvert par-dessus la page d'où l'on vient — null = aucun (fiche 20261128093846710).
  const [lawPaquet, setLawPaquet] = useState('');
  // La page Règles : la position de son bouton, et la catégorie sur laquelle son catalogue s'ouvre (depuis une recette).
  const [lawScope, setLawScope] = useState<RulesScope>('ici');
  const [lawCategorie, setLawCategorie] = useState('');
  // L'onglet de la page Process : le déroulé par défaut, l'annuaire quand un lien y mène.
  const [processTab, setProcessTab] = useState<ProcessTab>('deroule');
  // Le zoom du schéma Process (phase ou étape) : retrouvé au retour d'une page d'agent ou de règle (fiche 20261209070145805).
  const [processFocus, setProcessFocus] = useState<string | null>(null);
  // Chaque passage par le menu rouvre le schéma sur sa vue d'ensemble, même si Process était déjà affiché.
  const [processVisit, setProcessVisit] = useState(0);
  const [fileOpen, setFileOpen] = useState<{ path: string; base: FileBase } | null>(null);
  // La fiche dont la page est ouverte — null = aucune ; et, par-dessus, sa page de revue adverse.
  const [ficheOpenId, setFicheOpenId] = useState<string | null>(null);
  const [revueOpen, setRevueOpen] = useState(false);
  // Dernier détail vu de la fiche ouverte : livrée entre deux relectures, elle quitte le plan,
  // mais sa page reste ouverte au lieu de se fermer en silence.
  const lastFicheSeen = useRef<FicheDetail | undefined>(undefined);
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [query, setQuery] = useState('');
  // Config de l'outil (portée poste) : partagée par la config projet (modèle
  // résolu) et la page ⚙ config outil (édition du mapping).
  const [toolConfig, setToolConfig] = useState(defaultToolConfig());
  // Tier par rôle édité dans la config projet, par projet : remonté ici pour
  // survivre à la navigation (on ne le perd pas en allant régler l'outil).
  const [roleOverrides, setRoleOverrides] = useState<Record<string, Partial<Record<Role, Tier>>>>({});
  const [addProjOpen, setAddProjOpen] = useState(false);
  // Source des données du board : l'endpoint local `/api/board` (le plan y vient de la méthode,
  // ADR-086). Jamais d'échantillon figé : tant que la source n'a pas répondu, ou si elle est
  // injoignable, la page le dit au lieu d'inventer des chiffres.
  const [source, setSource] = useState<BoardSource>({ kind: 'loading' });
  // Après un geste qui écrit (le pouce de revue), on redemande le board tout de suite.
  const [reloadTick, setReloadTick] = useState(0);

  // Montage : fetch de la source live. Toute erreur (pas de daemon, HTTP, réseau, JSON cassé,
  // `fetch` absent) donne « injoignable ». Le serveur demande son plan à `ezk` en arrière-plan :
  // tant qu'une lecture se charge ou se relit, la page redemande toutes les LOADING_RETRY_MS ;
  // sinon toutes les REFRESH_MS, pour suivre la méthode sans qu'on recharge.
  useEffect(() => {
    if (typeof fetch !== 'function') {
      setSource({ kind: 'unreachable' });
      return;
    }
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const load = (): void => {
      fetch('/api/board')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((data: BoardData) => {
          if (!alive) return;
          const valid = data && typeof data === 'object' && Object.keys(data).length > 0;
          setSource(valid ? { kind: 'live', data } : { kind: 'empty' });
          const pending =
            valid &&
            Object.values(data).some((p) => awaitsFresher(p.plan) || awaitsFresher(p.configState));
          retry = setTimeout(load, pending ? LOADING_RETRY_MS : REFRESH_MS);
        })
        .catch(() => {
          if (!alive) return;
          setSource({ kind: 'unreachable' });
          retry = setTimeout(load, REFRESH_MS);
        });
    };
    load();
    return () => {
      alive = false;
      if (retry) clearTimeout(retry);
    };
  }, [reloadTick]);

  // Fermeture clavier de la modale (Échap) tant qu'elle est ouverte.
  useEffect(() => {
    if (!projModalOpen) return;
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') setProjModalOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [projModalOpen]);

  if (source.kind !== 'live') return <SourceMessage kind={source.kind} />;
  const base: BoardData = source.data;
  const project = base[projectName] ?? base[DEFAULT_PROJECT] ?? Object.values(base)[0];
  const currentVer = project.versions.current?.ver ?? '—';

  /** Ouvre la page d'une fiche, en quittant le fichier ou la revue ouverts. */
  function openFiche(id: string): void {
    setFileOpen(null);
    setRevueOpen(false);
    setFicheOpenId(id);
  }

  /** Navigue vers une vue en quittant tout détail et toute modale ouverts. */
  function go(v: ViewId): void {
    setRunDetailId(null);
    setFicheOpenId(null);
    setRevueOpen(false);
    setSprintFocus(null);
    setVersionFocus(null);
    setObjectifFocus(null);
    setFichesOpen(null);
    setSessionFocus(null);
    setRetroFocus(null);
    setRecipeFocus(null);
    setPluginOpen(false);
    setObjetStack([]);
    setLawPaquet('');
    setLawScope('ici');
    setLawCategorie('');
    setProcessTab('deroule');
    setProcessFocus(null);
    setProcessVisit((n) => n + 1);
    setFileOpen(null);
    setView(v);
  }

  /** Ouvre l'Annuaire de la méthode : la page Process, sur son onglet « L'annuaire ». */
  function openAnnuaire(): void {
    go('process');
    setProcessTab('annuaire');
  }

  /** Revient d'une page d'objet au schéma Process, sans perdre son zoom. */
  function backToProcess(): void {
    setObjetStack([]);
    setView('process');
  }

  /** Ouvre la page Règles sur tout le catalogue ; une catégorie l'ouvre filtré sur elle. */
  function openRules(categorie = ''): void {
    go('law');
    setLawScope('catalogue');
    setLawCategorie(categorie);
  }

  /** Ouvre la page d'une recette, dans la vue Recettes, d'où qu'on vienne. */
  function openRecipePage(id: string, title: string): void {
    go('recipes');
    setRecipeFocus({ id, title });
  }

  /** Ouvre la page d'un objectif, d'où qu'on vienne. */
  function openObjectif(slug: string): void {
    go('objectifs');
    setObjectifFocus(slug);
  }

  /**
   * Ouvre la liste des fiches, déjà filtrée. Une recherche restée dans la barre du haut est vidée : le lien
   * annonce un compte, la page ouverte doit montrer ces fiches-là, pas leur croisement avec une vieille recherche.
   */
  function seeFiches(open: FichesOpen): void {
    setQuery('');
    go('fiches');
    setFichesOpen(open);
  }

  /** Ouvre la page d'un objet de la loi : depuis une vue, c'est la première page ; depuis une page d'objet, la suivante. */
  function openObjet(ref: ObjetRef): void {
    if (view === 'objet') {
      setObjetStack([...objetStack, ref]);
      return;
    }
    setObjetRoot(view === 'process' && processTab === 'annuaire' ? 'annuaire' : view);
    setObjetStack([ref]);
    setView('objet');
  }

  /** Ouvre la page d'une session close, depuis la page ou la liste d'un sprint. */
  function openSession(index: number): void {
    setSessionFocus(index);
    setView('sessions');
  }

  /** Ouvre la page d'une rétro depuis la page d'un sprint. */
  function openRetro(focus: RetroFocus): void {
    setRetroFocus(focus);
    setView('retros');
  }

  /** Ouvre la page d'un fichier Markdown ; le projet est celui de la page courante. */
  function showFile(path: string, base: FileBase = 'projet'): void {
    setFileOpen({ path, base });
  }

  function chooseProject(name: string): void {
    setProjectName(name);
    setLawScope('ici');
    setLawCategorie('');
    setLawPaquet('');
    setProcessFocus(null);
    setRunDetailId(null);
    setFicheOpenId(null);
    setRevueOpen(false);
    setFileOpen(null);
    setView('overview');
    setProjModalOpen(false);
  }

  /** Ouvre la page de l'objet d'une tuile de carte, dans le projet nommé. */
  function openTile(name: string, target: TileTarget): void {
    chooseProject(name);
    if (target.kind === 'sprint') setSprintFocus(target.slug);
    if (target.kind === 'objectif') setObjectifFocus(target.slug);
    if (target.kind === 'retro') setRetroFocus({ file: target.file, title: target.title });
    setView(TILE_VIEW[target.kind === 'page' ? target.view : target.kind]);
  }

  const runDetail = runDetailId ? project.runs[runDetailId] : undefined;
  const liveFiche = ficheOpenId ? project.fiches?.[ficheOpenId] : undefined;
  if (liveFiche) lastFicheSeen.current = liveFiche;
  const ficheOpen =
    liveFiche ?? (ficheOpenId && lastFicheSeen.current?.id === ficheOpenId ? lastFicheSeen.current : undefined);

  const pageLabel = PROJECT_NAV.find((n) => n.id === view)?.label;
  const objet = objetStack[objetStack.length - 1];
  const pageTrail: CrumbItem[] | null = ficheOpen
    ? ficheTrail(ficheOpen)
    : view === 'objet'
      ? objetTrail()
      : pageLabel
        ? projectTrail()
        : methodTrail();
  // Un fichier ouvert : le fil garde la page d'où l'on vient, qui y ramène, puis nomme le fichier.
  const crumbTrail: CrumbItem[] | null =
    fileOpen && pageTrail
      ? [
          ...pageTrail.slice(0, -1),
          { ...(pageTrail[pageTrail.length - 1] as CrumbItem), onClick: () => setFileOpen(null) },
          { label: fileOpen.path.split('/').pop() ?? fileOpen.path },
        ]
      : pageTrail;

  /** Le fil d'Ariane d'une page d'objet : la vue d'où l'on vient, puis chaque objet ouvert, le dernier sans lien. */
  function objetTrail(): CrumbItem[] {
    const home: CrumbItem = { label: 'Projets', onClick: () => go('fleet') };
    const proj: CrumbItem = { label: project.name, onClick: () => go('overview') };
    const steps: CrumbItem[] = objetStack.map((s, i) =>
      i === objetStack.length - 1 ? { label: s.label } : { label: s.label, onClick: () => setObjetStack(objetStack.slice(0, i + 1)) },
    );
    if (objetRoot === 'annuaire') return [home, proj, ...annuaireTrail({ label: ANNUAIRE_LABEL, onClick: () => openAnnuaire() }), ...steps];
    // Depuis le schéma Process : revenir le rouvre au même zoom, l'étape toujours sélectionnée.
    if (objetRoot === 'process') return [home, proj, { label: 'Process', onClick: backToProcess }, ...steps];
    const root: CrumbItem = { label: PROJECT_NAV.find((n) => n.id === objetRoot)?.label ?? '', onClick: () => go(objetRoot) };
    return [home, proj, root, ...steps];
  }

  /** Le début du fil d'Ariane d'une page rangée sous l'annuaire : Process › L'annuaire (le dernier maillon est donné). */
  function annuaireTrail(last: CrumbItem): CrumbItem[] {
    return [{ label: 'Process', onClick: () => go('process') }, last];
  }

  /** Le fil d'Ariane d'une fiche : la liste des fiches y ramène, la revue adverse revient à sa fiche. */
  function ficheTrail(fiche: FicheDetail): CrumbItem[] {
    const lead: CrumbItem[] = [
      { label: 'Projets', onClick: () => go('fleet') },
      { label: project.name, onClick: () => go('overview') },
      { label: 'Fiches', onClick: () => go('fiches') },
    ];
    return revueOpen
      ? [...lead, { label: fiche.title, onClick: () => setRevueOpen(false) }, { label: 'Revue adverse' }]
      : [...lead, { label: fiche.title }];
  }

  /** Le fil d'Ariane des pages de la méthode : la carte et le catalogue se rangent sous l'annuaire de Process. */
  function methodTrail(): CrumbItem[] | null {
    const lead: CrumbItem[] = [{ label: 'Projets', onClick: () => go('fleet') }, { label: project.name, onClick: () => go('overview') }];
    const annuaire: CrumbItem = { label: ANNUAIRE_LABEL, onClick: () => openAnnuaire() };
    if (view === 'graph') return [...lead, ...annuaireTrail(annuaire), { label: 'Carte de la méthode' }];
    if (view === 'catalogue') return [...lead, ...annuaireTrail(annuaire), { label: 'Catalogue des recettes' }];
    return null;
  }

  function projectTrail(): CrumbItem[] {
    const home: CrumbItem = { label: 'Projets', onClick: () => go('fleet') };
    const proj = (last: boolean): CrumbItem => ({ label: project.name, onClick: last ? undefined : () => go('overview') });
    const page = (onClick?: () => void): CrumbItem => ({ label: pageLabel as string, onClick });
    if (runDetail) return [home, proj(false), page(() => setRunDetailId(null)), { label: runDetail.name }];
    if (view === 'overview') return [home, proj(true)];
    if (view === 'process' && processTab === 'annuaire') return [home, proj(false), ...annuaireTrail({ label: ANNUAIRE_LABEL })];
    if (view === 'objectifs' && objectifFocus) return [home, proj(false), page(() => go('objectifs')), { label: objectifFocus }];
    if (view === 'sprints' && sprintFocus) return [home, proj(false), page(() => go('sprints')), { label: sprintLabel(project, sprintFocus) }];
    if (view === 'versions' && versionFocus) return [home, proj(false), page(() => go('versions')), { label: versionFocus }];
    const sessionTitle = view === 'sessions' && sessionFocus !== null ? project.pilotage?.sessions[sessionFocus]?.title : undefined;
    if (sessionTitle) return [home, proj(false), page(() => setSessionFocus(null)), { label: sessionTitle }];
    if (view === 'retros' && retroFocus) return [home, proj(false), page(() => go('retros')), { label: retroFocus.title }];
    if (view === 'recipes' && recipeFocus) return [home, proj(false), page(() => go('recipes')), { label: recipeFocus.title }];
    if (view === 'config' && pluginOpen) return [home, proj(false), page(() => go('config')), { label: 'Plugins' }, { label: 'GitHub' }];
    return [home, proj(false), page()];
  }

  // Une fiche ouverte se range sous « Fiches », d'où qu'on l'ait ouverte.
  const navView: ViewId = ficheOpen ? 'fiches' : view;
  const navButton = (item: NavItem): JSX.Element => (
    <button
      key={item.id}
      type="button"
      className={navView === item.id ? 'on' : undefined}
      aria-current={navView === item.id ? 'page' : undefined}
      title={item.label}
      onClick={() => go(item.id)}
    >
      <span className="lbl">{item.label}</span>
    </button>
  );

  return (
    <div className="bd">
      <div className="top">
        <span className="brand">
          <span className="dot" aria-hidden="true" />
          Mission control
          {planMessage(project.plan) && (
            <span className="src-sample" role="status">
              {planMessage(project.plan)}
            </span>
          )}
        </span>
        <button
          type="button"
          className="projbtn"
          onClick={() => setProjModalOpen(true)}
          aria-haspopup="dialog"
        >
          {project.live && <span className="live" aria-hidden="true" />}
          {project.name} <span className="cv">{currentVer}</span> <span className="ch" aria-hidden="true">▾</span>
        </button>
        <span className="bv" title="Dernière version étiquetée du projet">
          {latestTaggedVersion(project)}
        </span>
        <label className="search">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4-4" />
          </svg>
          <input
            placeholder="Rechercher une fiche…"
            aria-label="Rechercher une fiche"
            value={query}
            onChange={(e) => {
              const q = e.target.value;
              setQuery(q);
              // La recherche porte sur les fiches : on bascule sur leur vue pour voir
              // le résultat (sinon l'utilisateur taperait dans le vide).
              if (q.trim() && view !== 'fiches') go('fiches');
            }}
          />
        </label>
        <button
          type="button"
          className="toolbtn"
          title="Configuration de l'outil (global)"
          aria-label="Configuration de l'outil"
          onClick={() => go('tool')}
        >
          ⚙
        </button>
        <AlertsBell project={project} onOpenFiche={openFiche} onOpenTarget={(target) => openTile(project.name, target)} />
      </div>

      <div className="shell">
        <nav className="nav" aria-label="Navigation du board">
          <div className="grp">Global</div>
          {GLOBAL_NAV.map(navButton)}
          <div className="grp">Projet · {project.name}</div>
          {PROJECT_NAV.map(navButton)}
        </nav>

        <main className="main">
          {crumbTrail && <Crumb trail={crumbTrail} />}
          {fileOpen ? (
            <FileView projet={project.name} path={fileOpen.path} base={fileOpen.base} backLabel={pageTrail?.[pageTrail.length - 1]?.label ?? 'la page précédente'} onBack={() => setFileOpen(null)} />
          ) : ficheOpen ? (
            revueOpen ? (
              <RevuePage project={project} fiche={ficheOpen} />
            ) : (
              <FichePage
                project={project}
                fiche={ficheOpen}
                onOpenSprint={(slug) => {
                  setFicheOpenId(null);
                  setSprintFocus(slug);
                  setView('sprints');
                }}
                onOpenObjectif={(slug) => {
                  setFicheOpenId(null);
                  setObjectifFocus(slug);
                  setView('objectifs');
                }}
                onOpenRevue={() => setRevueOpen(true)}
                onOpenFile={showFile}
                onVerdict={(fid, pouce) => postVerdict(project.name, fid, pouce, () => setReloadTick((n) => n + 1))}
              />
            )
          ) : runDetail ? (
            <RunDetailView
              project={project}
              run={runDetail}
              onBack={() => setRunDetailId(null)}
              onOpenFiche={openFiche}
            />
          ) : view === 'fleet' ? (
            <FleetView projects={base} onOpenProject={chooseProject} onOpenTile={openTile} onAddProject={() => setAddProjOpen(true)} />
          ) : view === 'overview' ? (
            <OverviewView project={project} onOpenObjectifs={() => go('objectifs')} onOpenTile={(t) => openTile(projectName, t)} />
          ) : view === 'objectifs' ? (
            <ObjectifsView key={objectifFocus ?? 'liste'} project={project} onOpenFiche={openFiche} onSeeFiches={(slug) => seeFiches({ filters: { objectif: [slug] } })} initialOpen={objectifFocus} onFocusChange={setObjectifFocus} />
          ) : view === 'versions' ? (
            <VersionsView key={versionFocus ?? 'liste'} project={project} onOpenFiche={openFiche} onSeeLivrees={(scope) => seeFiches({ scope })} onOpenObjectif={openObjectif} onOpenSprint={(slug) => { setSprintFocus(slug); setView('sprints'); }} onOpenSession={openSession} initialOpen={versionFocus} onFocusChange={setVersionFocus} />
          ) : view === 'sprints' ? (
            <SprintsView key={sprintFocus ?? 'liste'} project={project} onOpenFiche={openFiche} initialOpen={sprintFocus} onFocusChange={setSprintFocus} onOpenSession={openSession} onOpenFile={showFile} onOpenRetro={openRetro} />
          ) : view === 'sessions' ? (
            <SessionsView
              key={sessionFocus ?? 'liste'}
              project={project}
              initialOpen={sessionFocus}
              onOpenChange={setSessionFocus}
              onOpenFiche={openFiche}
              onOpenSprint={(slug) => {
                setSprintFocus(slug);
                setView('sprints');
              }}
              onViewRun={(runId) => setRunDetailId(runId)}
              onOpenFile={showFile}
              onSeeFiches={(scope) => seeFiches({ scope })}
            />
          ) : view === 'retros' ? (
            <RetrosView
              project={project}
              openFile={retroFocus?.file ?? null}
              onOpenChange={setRetroFocus}
              onOpenFile={showFile}
              onOpenSprint={(slug) => {
                setSprintFocus(slug);
                setView('sprints');
              }}
            />
          ) : view === 'mesures' ? (
            <MesuresView project={project} onOpenRetro={openRetro} onOpenFile={showFile} />
          ) : view === 'fiches' ? (
            <FichesView key={fichesOpen ? JSON.stringify(fichesOpen) : 'liste'} project={project} onOpenFiche={openFiche} query={query} initialFilters={fichesOpen?.filters} initialScope={fichesOpen?.scope} />
          ) : view === 'config' && pluginOpen && project.config ? (
            <PluginView config={project.config} />
          ) : view === 'config' ? (
            <ConfigView
              project={project}
              tool={toolConfig}
              roles={roleOverrides[projectName] ?? project.config?.roles ?? {}}
              onSetRole={(role, tier) =>
                setRoleOverrides((prev) => ({
                  ...prev,
                  [projectName]: { ...(prev[projectName] ?? project.config?.roles ?? {}), [role]: tier },
                }))
              }
              onGotoTool={() => go('tool')}
              onOpenObjet={openObjet}
              onOpenPlugin={() => setPluginOpen(true)}
              onOpenProcess={() => go('process')}
            />
          ) : view === 'graph' ? (
            <GraphMap project={project} />
          ) : view === 'catalogue' ? (
            <CatalogueView project={project} onOpenRecipe={openRecipePage} />
          ) : view === 'law' ? (
            <LawView
              key={`${lawPaquet}|${lawScope}|${lawCategorie}`}
              project={project}
              onOpenObjet={openObjet}
              onOpenAnnuaire={() => openAnnuaire()}
              initialPaquet={lawPaquet}
              initialScope={lawScope}
              initialCategorie={lawCategorie}
            />
          ) : view === 'objet' && objet ? (
            <ObjetView
              project={project}
              objet={objet}
              onOpen={openObjet}
              onOpenFile={showFile}
              onOpenLaw={(paquet) => {
                go('law');
                setLawPaquet(paquet);
              }}
              onSeeFiches={seeFiches}
              onOpenConfig={() => go('config')}
              onOpenProcess={() => go('process')}
            />
          ) : view === 'recipes' ? (
            <RecipesView key={recipeFocus?.id ?? 'liste'} project={project} initialOpen={recipeFocus?.id ?? null} onFocusChange={setRecipeFocus} onOpenCatalogue={() => go('catalogue')} onOpenObjet={openObjet} onOpenRules={openRules} />
          ) : view === 'tool' ? (
            <ToolConfigView tool={toolConfig} onChange={setToolConfig} />
          ) : (
            <ProcessView
              key={processVisit}
              project={project}
              tab={processTab}
              onTabChange={setProcessTab}
              annuaire={{ onOpenGraph: () => go('graph'), onOpenCatalogue: () => go('catalogue'), onOpenRules: () => openRules(), onOpenObjet: openObjet }}
              deroule={{ initialFocus: processFocus, onFocusChange: setProcessFocus, onOpenObjet: openObjet }}
            />
          )}
          <Footer />
        </main>
      </div>

      {projModalOpen && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-label="Choisir un projet"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProjModalOpen(false);
          }}
        >
          <div className="sheet2">
            <div className="mh">
              <h3>Choisir un projet</h3>
              <button type="button" className="x" onClick={() => setProjModalOpen(false)}>
                Fermer ✕
              </button>
            </div>
            <div className="pmlist">
              {Object.values(base).map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className={`pmcard${p.name === projectName ? ' on' : ''}`}
                  onClick={() => chooseProject(p.name)}
                >
                  <span className="nm">
                    {p.live && <span className="live" aria-hidden="true" />}
                    {p.name}
                  </span>
                  <span className="pv">{p.versions.current?.ver ?? '—'}</span>
                  {/* Sans plan, pas de compteurs : des zéros passeraient pour de vrais chiffres. */}
                  {planMessage(p.plan) ? (
                    <span className="prow">{planMessage(p.plan)}</span>
                  ) : (
                    <span className="prow">
                      <span>
                        {p.funnel.ready} prêtes · {p.funnel.wip} en cours
                      </span>
                      <span>{p.funnel.idea} idées</span>
                    </span>
                  )}
                </button>
              ))}
              <button
                type="button"
                className="pmcard pmadd"
                onClick={() => {
                  setProjModalOpen(false);
                  setAddProjOpen(true);
                }}
              >
                + Ajouter un projet…
              </button>
            </div>
          </div>
        </div>
      )}

      {addProjOpen && (
        <AddProjectModal
          takenNames={Object.keys(base)}
          onClose={() => setAddProjOpen(false)}
        />
      )}
    </div>
  );
}

export default Board;
