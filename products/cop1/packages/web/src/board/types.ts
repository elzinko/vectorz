/**
 * Board unifié cop1 (ADR-074) — modèle de données.
 *
 * Un *projet* porte UNE vérité : son entonnoir, ses métriques « depuis le début »,
 * ses versions (passées / en cours / à venir) et ses runs observés. Les vues du
 * board lisent toutes ce même objet — pas de métrique recalculée ailleurs.
 *
 * Tranche 20261012231419185 : coque + vue d'ensemble. La donnée est ici un modèle
 * typé (échantillon représentatif) ; le read-model réel (journal + backlog) le
 * remplira aux tranches suivantes sans changer ces types.
 */
import type { ProjectConfig } from './configModel.js';

/** Les quatre états d'une fiche dans le pipeline. */
export type FicheStatus = 'idea' | 'ready' | 'wip' | 'done' | 'parked';

/** Une version = un lot de fiches avec son décompte par état. */
export interface Version {
  ver: string;
  name: string;
  done: number;
  wip: number;
  ready: number;
  idea: number;
  total: number;
  /** Présent seulement pour une version taguée (passée). */
  date?: string;
  /** La méthode dit cette version « à clore » : tout est livré, l'étiquette manque. */
  toClose?: true;
  /** Jetons consommés, présent pour une version passée. */
  tok?: string;
}

/** Les versions d'un projet, rangées par place dans le train. */
export interface ProjectVersions {
  /** La version en cours (la plus basse non taguée), ou `null` si aucune. */
  current: Version | null;
  /** Les versions à venir, dans l'ordre du train. */
  upcoming: Version[];
  /** Les versions réalisées (taguées, ou « à clore »), de la plus récente à la plus ancienne. */
  past: Version[];
}

/** L'entonnoir du pipeline actif d'un projet. */
export interface Funnel {
  idea: number;
  ready: number;
  wip: number;
  /** Fiches sans version assignée. */
  unversioned: number;
  /** Fiches parkées (hors plan). */
  parked: number;
}

/** Les métriques « depuis le début » d'un projet. */
export interface Metrics {
  done: number;
  tokens: string;
  temps: string;
  perFiche: string;
  /** `'—'` = la méthode ne publie pas ce compte (jamais un faux 0 présenté comme une mesure). */
  sprints: number | '—';
  runs: number | '—';
  retros: number | '—';
  /** Pourquoi une tuile n'a pas de chiffre, une phrase chacune (fiche 20261102104443762). */
  notes?: string[];
}

/** La lentille d'un run : côté cadrage, ou côté développement. */
export type RunKind = 'cadrage' | 'dev';

/** Une fiche traitée dans un moment, avec sa transition de statut. */
export interface FicheTransition {
  /** Id de fiche réelle (ouvre la modale), ou absent pour un libellé libre. */
  fid?: string;
  /** Titre libre quand il n'y a pas de fiche réelle. */
  t?: string;
  ver?: string;
  from: string;
  to: string;
}

/** Un moment d'un run = une étape de process (grooming, sprint, rétro…). */
export interface Moment {
  /** Clé d'étape : `grooming`, `sprint`, `release`, `retro`, `ready`, … */
  step: string;
  /** Numéro de sprint, pour les moments `sprint`. */
  n?: number;
  label?: string;
  tok?: string;
  /** Les fiches traitées à ce moment. */
  fiches: FicheTransition[];
}

/**
 * Un run observé (session de la méthode).
 *
 * Garde-fou ADR-079 : on ne grave pas « un run = une session ». Un run POURRA
 * réunir plusieurs sessions (champ `sessions`), pour étendre la vue plus tard au
 * lieu de la réécrire. La coque (fiche 185) ne lit que id/name/ver/live ; les
 * autres champs servent l'activité et le détail (fiche 211).
 */
export interface BoardRun {
  id: string;
  name: string;
  ver: string;
  /** `true` tant que le run est vivant : sa version est « en run ». */
  live: boolean;
  kind?: RunKind;
  date?: string;
  /** Temps compact affiché dans la ligne d'activité (« il y a 12 min », « 2 j »). */
  when?: string;
  verdict?: string;
  tok?: string;
  dur?: string;
  note?: string;
  moments?: Moment[];
  /** Sessions réunies par ce run (ADR-079) — facultatif, un run mono-session l'omet. */
  sessions?: string[];
}

/** Le type d'un évènement de chronologie. */
export type EventKind = 'sprint' | 'lancement' | 'tag' | 'retro' | 'gate';

/**
 * Vers quoi pointe un évènement cliquable : le run (ou le sprint, qui ouvre son
 * run). Les jalons non cliquables (version taguée, rétro…) n'ont pas de `ref`.
 */
export type TimelineRef = { type: 'run' | 'sprint'; id: string };

/**
 * Un évènement de chronologie : un jalon daté (run lancé, lot figé, version
 * taguée, rétro, sprint). Garde-fou ADR-079 : `session` est facultatif pour
 * porter plus tard un libellé de session, sans supposer « un run = une session ».
 */
export interface TimelineEvent {
  /** Temps compact affiché à gauche (« maintenant », « hier », « 2 j »). */
  when: string;
  /** L'instant ISO du jalon dans le journal, quand il se lit ; absent sinon (fiche 20261128094701643). */
  at?: string;
  kind: EventKind;
  ver?: string;
  title: string;
  tok?: string;
  cost?: 'lo' | 'mid' | 'hi';
  live?: boolean;
  /** Détail ouvert au clic ; absent = ligne non cliquable. */
  ref?: TimelineRef;
  /** Session réunie par ce jalon (ADR-079) — facultatif. */
  session?: string;
}

/** L'état d'une session (un ouvrier) : vivante, au jalon, finie, ou présumée morte. */
export type SessionState = 'live' | 'gate' | 'done' | 'dead';

/**
 * Une session (un ouvrier) vue dans un chantier (ADR-079 §D8/D11). Elle porte son
 * propre fil (niveau 3 de la chronologie) et, si elle pilote, le drapeau `pilot`.
 */
export interface ChantierSession {
  /** Clé stable de la session (sert d'id de navigation et de filtre). */
  id: string;
  /** Libellé lisible : branche + rôle (« feat/0211 · activité », « Orchestration · pilote »). */
  label: string;
  state: SessionState;
  /** Vrai pour la session qui pilote les autres (hiérarchie). */
  pilot?: boolean;
  /** Le fil propre de cette session (niveau 3). */
  events: TimelineEvent[];
  /** L'horodatage ISO de son premier évènement du journal ; absent s'il est illisible. */
  startedAt?: string;
  /** L'horodatage ISO de son dernier évènement ; absent s'il est illisible. */
  lastAt?: string;
}

/**
 * Un chantier (un travail de méthode, ex. « Réalisation v0.17 ») qui réunit N
 * sessions par la clé de chantier (ADR-079 §D2/D8). C'est le niveau 1 et 2 de la
 * chronologie : la vue globale liste les chantiers, un chantier montre ses sessions
 * et son fil fusionné (`merged`, chaque évènement étiqueté par sa session).
 */
export interface BoardChantier {
  key: string;
  name: string;
  ver?: string;
  state: SessionState;
  /** Temps compact de la dernière activité (« il y a 2 min », « hier »). */
  age: string;
  sessions: ChantierSession[];
  /** Fil fusionné des sessions (niveau 2) — chaque évènement porte son libellé `session`. */
  merged: TimelineEvent[];
}

/** Une fiche en détail, telle que la modale la montre. */
export interface FicheDetail {
  id: string;
  title: string;
  prio: string;
  status: FicheStatus;
  ver: string;
  enclair: string;
  ctx: string;
  crit: string[];
  verif: string;
  pr?: string;
  /** Raison du blocage (fiche bloquée) ; absente ou vide si la fiche n'est pas bloquée. */
  blocked?: string;
  /** Le pouce de revue publié par la méthode (fiche 20261102151630248) ; absent s'il n'y en a pas. */
  verdict?: 'up' | 'down';
  /** Ce que la méthode publie en plus pour la page d'une fiche ; absent quand elle ne le publie pas. */
  type?: string;
  objectif?: string;
  labels?: string[];
  file?: string;
  /** Les sections « Proposition » et « Notes / décisions » ; absentes quand la méthode ne les publie pas. */
  proposition?: string;
  notes?: string;
  /** Une case par critère de `crit`, dans le même ordre : cochée dans la fiche ou non. */
  cochees?: boolean[];
  /** La revue adverse de la fiche, quand la méthode en publie une ; absente sinon (« non publié »). */
  revue?: RevueData;
}

/**
 * La revue adverse d'une fiche, publiée par la méthode (fiche 20261114131615719). Le verdict est celui du
 * RELECTEUR ; le pouce du PO reste `verdict` de la fiche. Un pack d'avant le verdict structuré a un verdict
 * que la méthode déduit de son `status` (`verdictSource: 'status'`) : l'écran ne déduit rien lui-même.
 */
export interface RevueData {
  verdict: 'GO' | 'NO-GO' | null;
  /** D'où vient le verdict : écrit par le relecteur (`verdict`), ou déduit du statut d'un ancien pack (`status`). */
  verdictSource: 'verdict' | 'status' | null;
  status: string | null;
  date: string | null;
  relecteur: string | null;
  /** Le fichier de la dernière revue, relatif à la racine du projet. */
  fichier: string;
}

/** Où en est le plan d'un projet : reçu de la méthode, en chargement, ou indisponible (avec la raison).
 *  `refreshing` : le serveur relit la méthode, un chiffre plus frais arrive. */
export type PlanState = (
  | { state: 'ok'; reason?: string }
  | { state: 'loading' }
  | { state: 'unavailable'; reason: string }
) & { refreshing?: true };

/** Une milestone et son avancement, tels que la méthode les publie (fiche 20261102123552182). */
export interface PilotageMilestone {
  name: string;
  status: string;
  total: number;
  shipped: number;
}

/** Une session close, telle que la méthode la lit dans son récit. */
export interface PilotageSession {
  date: string;
  title: string;
  /** Le récit, relatif à la racine du projet. */
  file: string;
  fiches: string[];
  prs: string[];
  /**
   * L'en-tête structuré du récit (fiche 20261114131614243) : absent quand la méthode ne le publie pas ;
   * `null` ou `[]` quand le récit n'a pas d'en-tête. Jamais 0, jamais une valeur devinée.
   */
  branche?: string | null;
  /** L'instant ISO d'ouverture. */
  debut?: string | null;
  /** L'instant ISO de clôture. */
  fin?: string | null;
  dureeMs?: number | null;
  /** Les numéros des sprints de la session. */
  sprints?: number[];
  /** Les comptes rendus de ces sprints (chemins). */
  comptesRendus?: string[];
}

/** Ce que la méthode publie pour le pilotage : l'avancement par milestone, et les sessions closes (la plus récente d'abord) que lit la page Sessions. */
export interface Pilotage {
  milestones: PilotageMilestone[];
  sessions: PilotageSession[];
}

/** Les étapes du process, dans l'ordre du flux (fiche 20261102123552183). */
export type ProcessStageId = 'idee' | 'prete' | 'en-sprint' | 'en-revue' | 'livree';

/** Une fiche sur son étape, avec le signal qui l'y place, tel que la méthode le publie. */
export interface ProcessFiche {
  id: string;
  title: string;
  priority: string;
  version: string;
  branch: string | null;
  pr: string | null;
  /** Le dossier de la session qui travaille la fiche, ou `null`. */
  session: string | null;
}

export interface ProcessStage {
  stage: ProcessStageId;
  label: string;
  fiches: ProcessFiche[];
  /** Le nombre de fiches de l'étape ; plus grand que `fiches` quand la liste est coupée (livrées). */
  total: number;
}

/** Chaque fiche du projet posée sur son étape par la méthode (`ezk board process --json`). */
export interface ProjectProcess {
  github: boolean;
  /** « En revue » inconnue : GitHub non lu ou muet. */
  reviewUnknown: boolean;
  stages: ProcessStage[];
}

/** Un projet : la seule source de vérité de ses chiffres. */
export interface BoardProject {
  name: string;
  desc: string;
  live: boolean;
  /** État du plan (ADR-086). Absent = plan reçu. Sinon `funnel`, `versions` et `fiches` sont vides. */
  plan?: PlanState;
  funnel: Funnel;
  metrics: Metrics;
  versions: ProjectVersions;
  /** Les runs observés, indexés par id. */
  runs: Record<string, BoardRun>;
  /** Les fiches en détail, indexées par id (pour la modale fiche). Facultatif. */
  fiches?: Record<string, FicheDetail>;
  /**
   * Les chantiers du projet (multi-sessions, ADR-079), lus dans le journal : la page Sessions
   * en tire les sessions en cours et les lancements. Alimente aussi l'accueil « Tous les
   * projets » (compte de sessions).
   */
  chantiers?: BoardChantier[];
  /** La config du projet (portée projet, `.vectorz/config.yml`). Facultatif. */
  config?: ProjectConfig;
  /** État de la lecture de la config (ADR-086). Absent = config reçue. Sinon `config` est absent. */
  configState?: PlanState;
  /** Publié par la méthode avec le plan ; absent si elle ne le publie pas (la vue le dit). */
  pilotage?: Pilotage;
  /** Les derniers sprints et leurs indicateurs, publiés par la méthode (fiche 20261104090517904). */
  lastSprints?: SprintSummary[];
  /** Les objectifs publiés par la méthode, dans son ordre (fiche 20261124111115865). */
  objectifs?: Objectif[];
  /** Les versions et la prochaine coupe publiées par la méthode (fiche 20261124111115783). */
  versionsPage?: VersionsPage;
  /** État de la lecture du process. Absent = process reçu. Sinon `process` est absent. */
  processState?: PlanState;
  /** Chaque fiche sur son étape (vue « Process »). */
  process?: ProjectProcess;
}

/** Un objectif (une milestone) tel que la méthode le publie. `nom: null` = nom non publié. */
export interface Objectif {
  slug: string;
  nom: string | null;
  status: string;
  total: number;
  shipped: number;
  counts: Record<string, number>;
  /** Ses fiches actives, hors livrées. */
  aFaire: string[];
  livrees: string[];
  versions: string[];
}

/** Un lot de version tel que la méthode le publie. `nom: null` = nom non publié. */
export interface VersionLot {
  version: string;
  nom: string | null;
  milestones: string[];
  etat: string;
  cycleDeVie: string;
  etiquette: string | null;
  dateEtiquette: string | null;
  livrees: string[];
  aFaire: string[];
  pretes: string[];
  bloquees: string[];
}

/** Ce qui attend la prochaine coupe. `null` = non publié par la méthode. */
export interface ProchaineCoupe {
  derniereEtiquette: string | null;
  livrees: { id: string; titre: string; objectif: string }[];
  nombre: number | null;
  gate: {
    version: string;
    verdict: 'GO' | 'NO-GO';
    date: string;
    passes: { id: string; title: string; go: boolean; sautee: boolean }[];
  } | null;
  numeroPropose: string | null;
}

export interface VersionsPage {
  /** Dans l'ordre publié : croissant. */
  lots: VersionLot[];
  prochaineCoupe: ProchaineCoupe;
}

/** L'ensemble des projets, indexés par leur nom (clé de navigation). */
export type BoardData = Record<string, BoardProject>;

/** Un sprint résumé par la méthode. `null` = non mesuré par son compte rendu, jamais un faux zéro. */
export interface SprintSummary {
  slug: string;
  fichier: string;
  jour: string;
  fin: string | null;
  dureeMs: number | null;
  tokens: number | null;
  livrees: { id: string; title: string }[];
  blocages: number | null;
  /** Le numéro continu, le but et la branche, quand la méthode les publie (fiche 20261114131612204). */
  numero?: number;
  but?: string;
  branche?: string;
  /** La capture de rétro qui a relu ce sprint ; `null` = aucune ; absent = la méthode ne le publie pas (fiche 20261114131614801). */
  retro?: string | null;
}
