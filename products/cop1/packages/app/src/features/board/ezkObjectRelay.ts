/**
 * ezkObjectRelay — deux lectures à la demande, une par objet (ADR-086) : un objet de la loi
 * (`ezk law show <genre>:<id> --json`, fiche 20261129134050107) et une fiche, livrée ou non
 * (`ezk backlog show <id> --json`, fiche 20261129134050138). La commande est lancée sans shell, après
 * validation de l'identifiant par `validateIdentifier` (refus 400, aucune commande lancée). Un échec ou une
 * réponse mal formée rend « non publié » avec la raison, jamais une page vide.
 */
import type { EzkExecRunner } from './ezkExec.js';
import { type LawGenre, isLawGenre, validateIdentifier } from './ezkIdentifier.js';
import { optionalText } from './ezkPlanTranslator.js';
import type { RelayCache } from './ezkRelayCache.js';
import { readRevue } from './ezkRevue.js';
import type { RevueData } from './planTypes.js';

export interface RelayReply {
  status: number;
  body: unknown;
}

/** Ce que la méthode publie d'un objet de la loi : l'identifiant et ce que sa page affiche. */
export type LawObjectView =
  | { genre: 'regle'; id: string; texte: string }
  | {
      genre: 'bundle';
      id: string;
      extends: string[];
      regles: string[];
      skills: string[];
      agents: string[];
      profils: string[];
    }
  | {
      genre: 'profile';
      id: string;
      extends: string[];
      bundles: string[];
      agents: string[];
      skills: string[];
      regles: string[];
    };

/** Ce que la méthode publie de la « prête » (`ezk dor show --json`, contrat `dor-show/v1`, fiche 20261129163317180). */
export interface DorView {
  socle: {
    id: string;
    critere: string;
    doitContenir: string;
    condition: string | null;
    verifiePar: string[];
  }[];
  /** Le manifeste du projet, relatif à sa racine ; `null` quand le projet n'en a pas : le socle seul. */
  fichier: string | null;
  /** Où un projet déclare ses ajouts (`.vectorz/dor.yml`), qu'il ait ce fichier ou non. */
  emplacement: string;
  ajouts: { id: string; section: string; question: string; items: string[] }[];
  seuilDeLot: number | null;
}

export interface FicheBodyView {
  id: string;
  file: string;
  enClair: string;
  contexte: string;
  criteres: { texte: string; coche: boolean }[];
  commentVerifier: string;
  /** Les sections « Proposition » et « Notes / décisions » ; absentes quand la méthode n'en publie pas ou qu'elles sont vides. */
  proposition?: string;
  notes?: string;
  /** La revue adverse de la fiche, quand la méthode en publie une (fiche 20261114131615719). */
  revue?: RevueData;
}

const REASON_MAX = 300;
const MALFORMED = 'réponse mal formée de la méthode';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStrings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === 'string');

const unavailable = (reason: string): RelayReply => ({
  status: 200,
  body: { state: 'unavailable', reason },
});
const refused = (message: string): RelayReply => ({
  status: 400,
  body: { error: 'identifiant_refuse', message },
});

/** La raison d'un échec : la première ligne utile de la sortie d'erreur de la méthode. */
function failureReason(code: number, stderr: string): string {
  const line = stderr
    .split('\n')
    .map((l) => l.trim())
    .find(
      (l) => l !== '' && !l.startsWith('Projet visé') && !/s['’]est terminé avec le code/.test(l),
    );
  return (line ?? `la commande a échoué (code ${code})`).slice(0, REASON_MAX);
}

/** Lance la commande, parse le JSON, puis laisse `read` le vérifier ; une chaîne rendue = la raison du refus. */
async function relay<T extends object>(
  run: EzkExecRunner,
  args: string[],
  read: (json: unknown) => T | string,
  kind: 'objet' | 'fiche' | 'dor',
): Promise<RelayReply> {
  const result = await run(args);
  if (result.code !== 0) return unavailable(failureReason(result.code, result.stderr));
  let json: unknown;
  try {
    json = JSON.parse(result.stdout);
  } catch {
    return unavailable('réponse illisible de la méthode (JSON invalide)');
  }
  const value = read(json);
  return typeof value === 'string'
    ? unavailable(value)
    : { status: 200, body: { state: 'ok', [kind]: value } };
}

function readLawObjectView(genre: LawGenre, id: string, json: unknown): LawObjectView | string {
  if (!isRecord(json) || json.type !== genre || json.objet !== `${genre}:${id}`) return MALFORMED;
  if (genre === 'regle') {
    return typeof json.texte === 'string'
      ? { genre, id, texte: json.texte }
      : 'la méthode ne publie pas le texte de cette règle';
  }
  const ids = (v: unknown): string[] | null =>
    Array.isArray(v) && v.every((r) => isRecord(r) && typeof r.id === 'string')
      ? v.map((r: { id: string }) => r.id)
      : null;
  const { extends: ext, skills, agents } = json;
  if (!isStrings(ext) || !isStrings(skills) || !isStrings(agents)) return MALFORMED;
  const regles = ids(json.regles);
  if (regles === null) return MALFORMED;
  if (genre === 'bundle') {
    return isStrings(json.profils)
      ? { genre, id, extends: ext, regles, skills, agents, profils: json.profils }
      : MALFORMED;
  }
  return isStrings(json.bundles)
    ? { genre, id, extends: ext, bundles: json.bundles, agents, skills, regles }
    : MALFORMED;
}

/** `GET` d'un objet de la loi : `regle`, `bundle` ou `profile`, par son identifiant. */
export async function readLawObject(
  run: EzkExecRunner,
  root: string,
  genre: string,
  id: string,
  cache?: RelayCache,
): Promise<RelayReply> {
  if (!isLawGenre(genre)) return refused('Genre refusé : regle, bundle ou profile seulement.');
  const check = validateIdentifier(id);
  if (!check.ok) return refused(check.message);
  const read = (): Promise<RelayReply> =>
    relay(
      run,
      ['--root', root, 'law', 'show', `${genre}:${check.id}`, '--json'],
      (json) => readLawObjectView(genre, check.id, json),
      'objet',
    );
  return cache ? cache.get(JSON.stringify([root, 'law show', genre, check.id]), read) : read();
}

function readFicheBody(id: string, json: unknown): FicheBodyView | string {
  if (!isRecord(json) || json.id !== id) return MALFORMED;
  const { file, enClair, contexte, commentVerifier, criteres } = json;
  const revue = readRevue(json.revue);
  const proposition = optionalText(json.proposition);
  const notes = optionalText(json.notes);
  if (
    typeof file !== 'string' ||
    typeof enClair !== 'string' ||
    typeof contexte !== 'string' ||
    typeof commentVerifier !== 'string'
  )
    return MALFORMED;
  if (
    !Array.isArray(criteres) ||
    !criteres.every((c) => isRecord(c) && typeof c.texte === 'string')
  )
    return MALFORMED;
  return {
    id,
    file,
    enClair,
    contexte,
    criteres: criteres.map((c: { texte: string; coche?: unknown }) => ({
      texte: c.texte,
      coche: c.coche === true,
    })),
    commentVerifier,
    ...(proposition ? { proposition } : {}),
    ...(notes ? { notes } : {}),
    ...(revue ? { revue } : {}),
  };
}

/** `GET` d'une fiche, livrée ou non, par son identifiant. */
export async function readFiche(
  run: EzkExecRunner,
  root: string,
  id: string,
  cache?: RelayCache,
): Promise<RelayReply> {
  const check = validateIdentifier(id);
  if (!check.ok) return refused(check.message);
  const read = (): Promise<RelayReply> =>
    relay(
      run,
      ['--root', root, 'backlog', 'show', check.id, '--json'],
      (json) => readFicheBody(check.id, json),
      'fiche',
    );
  return cache
    ? cache.get(JSON.stringify([root, 'backlog show', 'fiche', check.id]), read)
    : read();
}

const DOR_SCHEMA_VERSION = 1;
const isNullableString = (v: unknown): v is string | null => v === null || typeof v === 'string';

function readDorView(json: unknown): DorView | string {
  if (!isRecord(json)) return MALFORMED;
  if (json.schema_version !== DOR_SCHEMA_VERSION)
    return `schema_version ${String(json.schema_version)} inconnu (attendu ${DOR_SCHEMA_VERSION})`;
  const { socle, fichier, emplacement, ajouts, seuil_de_lot: seuil } = json;
  if (
    !Array.isArray(socle) ||
    !Array.isArray(ajouts) ||
    !isNullableString(fichier) ||
    typeof emplacement !== 'string'
  )
    return MALFORMED;
  if (seuil !== null && typeof seuil !== 'number') return MALFORMED;
  const base = socle.map((c) =>
    isRecord(c) &&
    typeof c.id === 'string' &&
    typeof c.critere === 'string' &&
    typeof c.doit_contenir === 'string' &&
    isNullableString(c.condition) &&
    isStrings(c.verifie_par)
      ? {
          id: c.id,
          critere: c.critere,
          doitContenir: c.doit_contenir,
          condition: c.condition,
          verifiePar: c.verifie_par,
        }
      : null,
  );
  const added = ajouts.map((a) =>
    isRecord(a) &&
    typeof a.id === 'string' &&
    typeof a.section === 'string' &&
    typeof a.question === 'string' &&
    isStrings(a.items)
      ? { id: a.id, section: a.section, question: a.question, items: a.items }
      : null,
  );
  if (base.includes(null) || added.includes(null)) return MALFORMED;
  return {
    socle: base as DorView['socle'],
    fichier,
    emplacement,
    ajouts: added as DorView['ajouts'],
    seuilDeLot: seuil,
  };
}

/** `GET` de la « prête » du projet : le socle, les ajouts du projet, le seuil de lot. Aucun identifiant : le projet suffit. */
export async function readDor(
  run: EzkExecRunner,
  root: string,
  cache?: RelayCache,
): Promise<RelayReply> {
  const read = (): Promise<RelayReply> =>
    relay(run, ['--root', root, 'dor', 'show', '--json'], readDorView, 'dor');
  return cache ? cache.get(JSON.stringify([root, 'dor show']), read) : read();
}
