/**
 * ezkMesureShowSource — les mesures d'un projet (fiche 20261212140709423, ADR-091) : `ezk mesure show --json`,
 * vérifié pour la page « Mesures ». La méthode publie le dernier relevé du mesureur : le verdict de chaque
 * promesse, les métriques en place, les mesures encore « à outiller ». Mission control ne calcule rien.
 *
 * Contrat versionné (`contracts/mesure-show/v1/`) : `schema_version` 1 seulement ; toute autre version, ou
 * son absence, est refusée net. Chaque champ est traduit un à un : un verdict, un juge ou une horloge inconnus
 * sont refusés, jamais devinés. Les preuves d'une valeur (`preuves[]`) et la date où une promesse est tombée
 * (`tombe_le`) ne sont pas relayées : la page ne les montre pas (hors périmètre de la fiche).
 */
import { EzkContractError } from './ezkPlanTranslator.js';
import { EzkSource, type EzkSourceOptions } from './ezkSource.js';

const SUPPORTED_SCHEMA_VERSION = 1;
const COMMANDE = 'ezk mesure show --json';

const VERDICTS = ['pas-commencee', 'en-cours', 'tenue', 'ratee', 'sans-donnee', 'a-juger'] as const;
const JUGES = ['sonde', 'agent', 'po'] as const;
// Le contrat v1 n'a qu'une couche : « projet » viendra avec sa propre version (fiche H). L'écran ouvre
// la déclaration côté méthode ; une autre couche mènerait à un refus, donc on la refuse ici, net.
const COUCHES = ['methode'] as const;
const HORLOGES = ['clotures', 'jours'] as const;

export type VerdictView = (typeof VERDICTS)[number];
export type JugeView = (typeof JUGES)[number];
export type HorlogeView = (typeof HORLOGES)[number];

export interface ReleveView {
  date: string;
  contexte: string;
}

/** Le seuil d'une promesse : au plus `max`, ou au moins `min`. `null` : la promesse est jugée, pas comptée. */
export type SeuilView = { max: number } | { min: number } | null;

export interface PromesseView {
  id: string;
  capture: string;
  rang: number;
  proposition: string;
  mesure: string;
  metrique: string | null;
  seuil: SeuilView;
  fenetre: { n: number; horloge: HorlogeView; ecoule: number | null };
  /** Le départ : la décision du PO, ou la livraison d'une fiche (son id). */
  depart: 'decision' | { livraison: string };
  depart_date: string | null;
  juge: JugeView;
  raison_juge: string | null;
  verdict: VerdictView;
  valeur: number | null;
  sans_donnee: string | null;
}

export interface MetriqueView {
  id: string;
  en_clair: string;
  sonde: string;
  couche: string;
  /** Relatif à la racine du dépôt de la méthode. */
  fichier: string;
  /** Les ids des promesses qui l'utilisent. */
  promesses: string[];
  fenetre: { depuis: string | null; jusqu_a: string };
  valeur: number | null;
  sans_donnee: string | null;
}

export interface AOutillerView {
  id: string;
  capture: string;
  rang: number;
  proposition: string;
  mesure: string;
}

export interface CaptureIllisibleView {
  capture: string;
  raison: string;
}

export interface MesuresViewData {
  releve: ReleveView | null;
  promesses: PromesseView[];
  metriques: MetriqueView[];
  a_outiller: AOutillerView[];
  captures_illisibles: CaptureIllisibleView[];
}

type Json = Record<string, unknown>;

const isRecord = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function fail(what: string): never {
  throw new EzkContractError(`${COMMANDE} : ${what}`);
}

const text = (v: Json, k: string): string => {
  const value = v[k];
  return typeof value === 'string' ? value : fail(`champ ${k} absent`);
};

const textOrNull = (v: Json, k: string): string | null => {
  const value = v[k];
  return value === null ? null : typeof value === 'string' ? value : fail(`champ ${k} mal formé`);
};

const count = (v: Json, k: string): number => {
  const value = v[k];
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : fail(`champ ${k} mal formé`);
};

const numberOrNull = (v: Json, k: string): number | null => {
  const value = v[k];
  return value === null ? null : typeof value === 'number' ? value : fail(`champ ${k} mal formé`);
};

const texts = (v: Json, k: string): string[] => {
  const value = v[k];
  return Array.isArray(value) && value.every((x) => typeof x === 'string')
    ? [...value]
    : fail(`champ ${k} mal formé`);
};

const records = (v: Json, k: string): Json[] => {
  const value = v[k];
  return Array.isArray(value) && value.every(isRecord) ? value : fail(`champ ${k} mal formé`);
};

const record = (v: Json, k: string): Json => {
  const value = v[k];
  return isRecord(value) ? value : fail(`champ ${k} mal formé`);
};

function oneOf<T extends string>(list: readonly T[], value: string, what: string): T {
  return (list as readonly string[]).includes(value) ? (value as T) : fail(what);
}

function readSeuil(v: Json): SeuilView {
  const seuil = v.seuil;
  if (seuil === null) return null;
  if (isRecord(seuil) && 'max' in seuil) return { max: count(seuil, 'max') };
  if (isRecord(seuil) && 'min' in seuil) return { min: count(seuil, 'min') };
  return fail('champ seuil mal formé');
}

function readDepart(v: Json): PromesseView['depart'] {
  const depart = v.depart;
  if (depart === 'decision') return 'decision';
  if (isRecord(depart)) return { livraison: text(depart, 'livraison') };
  return fail('champ depart mal formé');
}

function readPromesse(v: Json): PromesseView {
  const fenetre = record(v, 'fenetre');
  const horloge = text(fenetre, 'horloge');
  const juge = text(v, 'juge');
  const verdict = text(v, 'verdict');
  return {
    id: text(v, 'id'),
    capture: text(v, 'capture'),
    rang: count(v, 'rang'),
    proposition: text(v, 'proposition'),
    mesure: text(v, 'mesure'),
    metrique: textOrNull(v, 'metrique'),
    seuil: readSeuil(v),
    fenetre: {
      n: count(fenetre, 'n'),
      horloge: oneOf(HORLOGES, horloge, `horloge ${horloge} inconnue`),
      ecoule: fenetre.ecoule === null ? null : count(fenetre, 'ecoule'),
    },
    depart: readDepart(v),
    depart_date: textOrNull(v, 'depart_date'),
    juge: oneOf(JUGES, juge, `juge ${juge} inconnu`),
    raison_juge: textOrNull(v, 'raison_juge'),
    verdict: oneOf(VERDICTS, verdict, `verdict ${verdict} inconnu`),
    valeur: numberOrNull(v, 'valeur'),
    sans_donnee: textOrNull(v, 'sans_donnee'),
  };
}

function readMetrique(v: Json): MetriqueView {
  const fenetre = record(v, 'fenetre');
  const couche = text(v, 'couche');
  return {
    id: text(v, 'id'),
    en_clair: text(v, 'en_clair'),
    sonde: text(v, 'sonde'),
    couche: oneOf(COUCHES, couche, `couche ${couche} inconnue`),
    fichier: text(v, 'fichier'),
    promesses: texts(v, 'promesses'),
    fenetre: { depuis: textOrNull(fenetre, 'depuis'), jusqu_a: text(fenetre, 'jusqu_a') },
    valeur: numberOrNull(v, 'valeur'),
    sans_donnee: textOrNull(v, 'sans_donnee'),
  };
}

const readAOutiller = (v: Json): AOutillerView => ({
  id: text(v, 'id'),
  capture: text(v, 'capture'),
  rang: count(v, 'rang'),
  proposition: text(v, 'proposition'),
  mesure: text(v, 'mesure'),
});

const readIllisible = (v: Json): CaptureIllisibleView => ({
  capture: text(v, 'capture'),
  raison: text(v, 'raison'),
});

/** Le JSON publié, vérifié ; un format inconnu est refusé net, jamais deviné. */
export function translateMesures(json: unknown): MesuresViewData {
  if (!isRecord(json)) fail('réponse mal formée');
  if (json.schema_version !== SUPPORTED_SCHEMA_VERSION)
    fail(
      `schema_version ${String(json.schema_version)} inconnu (attendu ${SUPPORTED_SCHEMA_VERSION})`,
    );
  const releve = json.releve;
  return {
    releve:
      releve === null
        ? null
        : isRecord(releve)
          ? { date: text(releve, 'date'), contexte: text(releve, 'contexte') }
          : fail('champ releve mal formé'),
    promesses: records(json, 'promesses').map(readPromesse),
    metriques: records(json, 'metriques').map(readMetrique),
    a_outiller: records(json, 'a_outiller').map(readAOutiller),
    captures_illisibles: records(json, 'captures_illisibles').map(readIllisible),
  };
}

export class EzkMesureShowSource extends EzkSource<{ mesures: MesuresViewData }> {
  constructor(options: EzkSourceOptions) {
    super(options, async (root, run) => ({
      mesures: translateMesures(
        JSON.parse(await run(['--root', root, 'mesure', 'show', '--json'])),
      ),
    }));
  }
}
