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
  | 'retro-demandee';

/** Une demande de rétro ne se ferme pas depuis la cloche : c'est un travail en attente, la méthode le refuse. */
export const isClosable = (alert: { type: string }): boolean => alert.type !== 'retro-demandee';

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
};

/** Les alertes qui visent une fiche : leur `id` est l'id de la fiche. */
export const aimsAtFiche = (alert: NowAlert): boolean =>
  alert.type === 'fiche-bloquee' || alert.type === 'idee-a-groomer';

const isNow = (value: unknown): boolean => Array.isArray((value as Partial<NowContract> | null | undefined)?.alertes);

/** La lecture des alertes d'un projet (`/api/now/<projet>`), partagée par la cloche et la pastille de la page Projets. */
export const NOW_READING = {
  path: 'now',
  field: 'now',
  isUsable: isNow,
  incompleteReason: 'contrat des alertes incomplet (alertes absentes)',
};
