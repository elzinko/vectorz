/**
 * Ce que la méthode publie des mesures (`ezk mesure show --json`, contrat `mesure-show/v1`, relayé par le
 * daemon sur `/api/mesures/<projet>`) : le dernier relevé du mesureur. La page « Mesures » (fiche
 * 20261212140709423) le montre sans rien calculer. Chaque phrase vient d'un champ publié ; ce qui n'est pas
 * publié se dit en mots, jamais par un zéro.
 */
import type { RetroCaptures } from './retroCaptures.js';

export type Verdict = 'pas-commencee' | 'en-cours' | 'tenue' | 'ratee' | 'sans-donnee' | 'a-juger';
export type Juge = 'sonde' | 'agent' | 'po';

export interface Promesse {
  id: string;
  capture: string;
  rang: number;
  proposition: string;
  mesure: string;
  metrique: string | null;
  seuil: { max: number } | { min: number } | null;
  fenetre: { n: number; horloge: 'clotures' | 'jours'; ecoule: number | null };
  depart: 'decision' | { livraison: string };
  depart_date: string | null;
  juge: Juge;
  raison_juge: string | null;
  verdict: Verdict;
  valeur: number | null;
  sans_donnee: string | null;
}

export interface Metrique {
  id: string;
  en_clair: string;
  sonde: string;
  couche: string;
  fichier: string;
  promesses: string[];
  fenetre: { depuis: string | null; jusqu_a: string };
  valeur: number | null;
  sans_donnee: string | null;
}

export interface AOutiller {
  id: string;
  capture: string;
  rang: number;
  proposition: string;
  mesure: string;
}

export interface Mesures {
  releve: { date: string; contexte: string } | null;
  promesses: Promesse[];
  metriques: Metrique[];
  a_outiller: AOutiller[];
  captures_illisibles: Array<{ capture: string; raison: string }>;
}

const isMesures = (value: unknown): boolean => {
  const v = value as Partial<Mesures> | null | undefined;
  return Array.isArray(v?.promesses) && Array.isArray(v?.metriques) && Array.isArray(v?.a_outiller);
};

/** La lecture des mesures d'un projet, sur le modèle de celle des rétros. */
export const MESURES_READING = {
  path: 'mesures',
  field: 'mesures',
  isUsable: isMesures,
  incompleteReason: 'contrat des mesures incomplet (listes absentes)',
};

/** Le badge de chaque verdict : son mot, et la pastille de la maquette. */
export const VERDICT_BADGE: Record<Verdict, { word: string; tag: string }> = {
  tenue: { word: 'tenue', tag: 'ok' },
  ratee: { word: 'ratée', tag: 'crit' },
  'en-cours': { word: 'en cours', tag: 'rev' },
  'pas-commencee': { word: 'pas commencée', tag: 'idea' },
  // Une absence, pas un échec : bord ambre en pointillé sur fond blanc.
  'sans-donnee': { word: 'sans donnée', tag: 'pub' },
  'a-juger': { word: 'à juger', tag: 'warn' },
};

export const JUGE_WORD: Record<Juge, string> = {
  sonde: 'mesuré',
  agent: 'jugé par un agent',
  po: 'jugé par le PO',
};

const COUCHE_WORD: Record<string, string> = { methode: 'méthode', projet: 'projet' };

/** « méthode » ou « projet » ; une couche que l'écran ne connaît pas s'écrit telle quelle. */
export const coucheWord = (couche: string): string => COUCHE_WORD[couche] ?? couche;

/** « 2026-12-13 15:12 » : la date publiée, sans la reconvertir (elle porte déjà son fuseau). */
export const releveDate = (iso: string): string => iso.replace('T', ' ').slice(0, 16);

/** « au plus 0 », « au moins 3 » ; sans seuil, la promesse est jugée, pas comptée. */
export function seuilText(seuil: Promesse['seuil']): string {
  if (seuil === null) return 'sans seuil';
  return 'max' in seuil ? `au plus ${seuil.max}` : `au moins ${seuil.min}`;
}

/** « 1 / au plus 0 » ; « — » tant que rien n'est compté. */
export const valeurSeuil = (p: Promesse): string => `${p.valeur ?? '—'} / ${seuilText(p.seuil)}`;

/** « 3 sur 5 clôtures », « 12 sur 30 jours », ou « pas ouverte ». */
export function fenetreText(f: Promesse['fenetre']): string {
  if (f.ecoule === null) return 'pas ouverte';
  return `${f.ecoule} sur ${f.n} ${f.horloge === 'clotures' ? 'clôtures' : 'jours'}`;
}

/**
 * « à la décision · depuis le 2026-12-02 », ou « à la livraison de “titre” · pas encore livrée ». Le titre de
 * la fiche vient du board ; une fiche qu'il ne publie pas se nomme par son id.
 */
export function departText(p: Promesse, ficheTitle: (id: string) => string | undefined): string {
  const quand = p.depart_date === null ? null : `depuis le ${p.depart_date}`;
  if (p.depart === 'decision') return `à la décision · ${quand ?? 'date non publiée'}`;
  const fiche = ficheTitle(p.depart.livraison) ?? p.depart.livraison;
  return `à la livraison de « ${fiche} » · ${quand ?? 'pas encore livrée'}`;
}

/** La rétro d'une promesse ou d'une action, jointe par le chemin de sa capture ; absente, rien n'est inventé. */
export const retroOf = (
  file: string,
  retros: RetroCaptures | undefined,
): { file: string; title: string; date: string } | undefined => {
  const capture = retros?.captures.find((c) => c.file === file);
  return capture ? { file: capture.file, title: capture.theme, date: capture.date } : undefined;
};

/** « Rétro du 2026-12-09 · proposition 1 » ; une rétro que la méthode ne publie pas se nomme par son fichier. */
export function originText(file: string, rang: number, retros: RetroCaptures | undefined): string {
  const retro = retroOf(file, retros);
  return `${retro ? `Rétro du ${retro.date}` : file} · proposition ${rang}`;
}

/** « 1, du 2026-12-12 au 2026-12-19 », ou « sans donnée : raison ». La valeur va toujours avec sa fenêtre. */
export function metriqueValeur(m: Metrique): string {
  if (m.valeur === null) return `sans donnée : ${m.sans_donnee ?? 'raison non publiée'}`;
  const { depuis, jusqu_a } = m.fenetre;
  return depuis === null ? `${m.valeur}, jusqu’au ${jusqu_a}` : `${m.valeur}, du ${depuis} au ${jusqu_a}`;
}
