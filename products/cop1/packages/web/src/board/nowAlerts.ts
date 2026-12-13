import type { TileTarget } from './ProjectCard.js';
import type { RetroCaptures } from './retroCaptures.js';
import type { BoardProject } from './types.js';

/**
 * Ce que la méthode publie des alertes de la cloche (`ezk now --json`, contrat `now-show/v1`, relayé par
 * le daemon). L'écran ne calcule aucune alerte : il montre celles qui sont publiées. Un champ non publié
 * s'écrit « non publié », jamais 0.
 */
export type NowAlertType =
  | 'fiche-bloquee'
  | 'idee-a-groomer'
  | 'proposition-retro'
  | 'question-session'
  | 'version-a-poser'
  | 'sprint-sans-retro'
  | 'retro-demandee'
  | 'promesse-ratee'
  | 'promesse-a-juger';

/**
 * Une demande de rétro ne se ferme pas depuis la cloche : c'est un travail en attente, la méthode le refuse.
 * Un type que cet écran ne connaît pas n'offre pas de croix non plus : rien ne dit que la fermeture aboutirait.
 */
export const isClosable = (alert: { type: string }): boolean => alert.type in ALERT_WORD && alert.type !== 'retro-demandee';

export interface NowAlert {
  type: NowAlertType;
  id: string;
  titre: string;
  raison: string;
  decision: string;
  fichier: string;
  date: string;
  /** Les sprints d'une rétro demandée (`retro-demandee`), par le slug de leur compte rendu. */
  sprints?: string[];
}

export interface NowContract {
  alertes: NowAlert[];
  nonMesure: string[];
  /** Les alertes fermées et masquées ; absent ou null = la méthode ne le publie pas. */
  fermees?: number | null;
}

/** Le type d'alerte en mots, tel que la maquette le dit. */
export const ALERT_WORD: Record<NowAlertType, string> = {
  'fiche-bloquee': 'fiche bloquée',
  'idee-a-groomer': 'idée à groomer',
  'proposition-retro': 'rétro à décider',
  'question-session': 'question de session',
  'version-a-poser': 'version à poser',
  'sprint-sans-retro': 'sprint sans rétro',
  'retro-demandee': 'rétro demandée',
  'promesse-ratee': 'promesse ratée',
  'promesse-a-juger': 'promesse à juger',
};

const isNow = (value: unknown): boolean => Array.isArray((value as Partial<NowContract> | null | undefined)?.alertes);

/** La lecture des alertes d'un projet (`/api/now/<projet>`), partagée par la cloche et la pastille de la page Projets. */
export const NOW_READING = {
  path: 'now',
  field: 'now',
  isUsable: isNow,
  incompleteReason: 'contrat des alertes incomplet (alertes absentes)',
};

/**
 * L'ordre des types dans le panneau, du plus pressant au moins pressant : d'abord ce qui demande un geste
 * du PO (la maquette), puis les fiches bloquées, puis les idées à groomer. Chaque type a l'intertitre de son
 * groupe, qui se lit avec n'importe quel compte.
 */
const GROUPS: ReadonlyArray<{ type: NowAlertType; title: string }> = [
  { type: 'version-a-poser', title: 'Versions à poser' },
  { type: 'sprint-sans-retro', title: 'Sprints sans rétro' },
  { type: 'retro-demandee', title: 'Rétros demandées' },
  { type: 'question-session', title: 'Questions de session' },
  { type: 'proposition-retro', title: 'Propositions à trancher' },
  // Des suites de rétro aussi (fiche 20261212140709423) : une promesse ratée ou à juger se relit en rétro.
  { type: 'promesse-ratee', title: 'Promesses ratées' },
  { type: 'promesse-a-juger', title: 'Promesses à juger' },
  { type: 'fiche-bloquee', title: 'Fiches bloquées' },
  { type: 'idee-a-groomer', title: 'Idées à groomer' },
];

export interface AlertGroup {
  /** `autre` : un type que cet écran ne connaît pas encore (méthode plus récente). */
  type: NowAlertType | 'autre';
  title: string;
  alertes: NowAlert[];
}

/** La plus ancienne d'abord ; sans date, à la fin ; à date égale, l'ordre publié par la méthode (tri stable). */
const byDate = (a: NowAlert, b: NowAlert): number => {
  if (a.date === b.date) return 0;
  if (a.date === '') return 1;
  if (b.date === '') return -1;
  return a.date < b.date ? -1 : 1;
};

/** Les alertes rangées par type, dans l'ordre du panneau. Un type sans alerte n'a pas de groupe. */
export function groupAlerts(alertes: readonly NowAlert[]): AlertGroup[] {
  const known: AlertGroup[] = GROUPS.map(({ type, title }) => ({ type, title, alertes: alertes.filter((a) => a.type === type).sort(byDate) }));
  // Une alerte d'un type inconnu de cet écran garde sa ligne, en dernier : l'en-tête et la pastille comptent
  // toutes les alertes publiées, donc aucune ne disparaît du panneau.
  const autres = alertes.filter((a) => !GROUPS.some((g) => g.type === a.type)).sort(byDate);
  return [...known, { type: 'autre' as const, title: 'Autres alertes', alertes: autres }].filter((g) => g.alertes.length > 0);
}

/** La page de l'objet d'une alerte : une fiche, ou une page que les tuiles savent déjà ouvrir. */
export type AlertTarget = { kind: 'fiche'; id: string } | TileTarget;

/**
 * La page que la ligne ouvre, ou `undefined` : une alerte dont l'objet n'est plus publié (sprint trop ancien,
 * capture disparue, fiche inconnue) ou qui n'a pas de page (question de session, rétro demandée) reste du
 * texte. Jamais de lien mort.
 */
export function alertTarget(alert: NowAlert, project: BoardProject, captures: RetroCaptures | undefined): AlertTarget | undefined {
  switch (alert.type) {
    case 'fiche-bloquee':
    case 'idee-a-groomer':
      return project.fiches?.[alert.id] ? { kind: 'fiche', id: alert.id } : undefined;
    case 'version-a-poser':
      return { kind: 'page', view: 'versions' };
    case 'sprint-sans-retro':
      return project.lastSprints?.some((s) => s.slug === alert.id) ? { kind: 'sprint', slug: alert.id } : undefined;
    case 'proposition-retro':
    case 'promesse-ratee':
    case 'promesse-a-juger': {
      const capture = captures?.captures.find((c) => c.file === alert.fichier);
      return capture ? { kind: 'retro', file: capture.file, title: capture.theme } : undefined;
    }
    default:
      return undefined;
  }
}
