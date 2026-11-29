/**
 * ezkGlossaireSource — le glossaire de la méthode (fiche 20261129144920465, ADR-086) :
 * `ezk glossaire show --json` (contrat `glossaire/v1`), traduit pour l'onglet « Glossaire » de
 * l'Annuaire. Mission control ne recopie aucune définition. Un glossaire bouge rarement : relu au plus
 * toutes les cinq minutes, et servi tout de suite depuis la dernière réponse.
 */
import { EzkContractError } from './ezkPlanTranslator.js';
import { EzkSource, type EzkSourceOptions } from './ezkSource.js';

const SUPPORTED_SCHEMA_VERSION = 1;
const COMMANDE = 'ezk glossaire show --json';
const GLOSSAIRE_TTL_MS = 5 * 60_000;
/** Les verdicts que le contrat publie (`glossaire/v1`). */
const VERDICTS = ['garder', 'traduire', 'supprimer'] as const;
export type GlossaireVerdict = (typeof VERDICTS)[number];

export interface GlossaireTerm {
  terme: string;
  enClair: string;
  ouIlJoue: string;
  verdict: GlossaireVerdict;
  /** Le mot Scrum équivalent ; chaîne vide s'il n'y en a pas. */
  scrum: string;
  /** Ce qu'il faut dire à la place, ou la nuance du verdict ; chaîne vide s'il n'y en a pas. */
  conseil: string;
  renvois: string[];
}

export interface GlossaireView {
  termes: GlossaireTerm[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function fail(what: string): never {
  throw new EzkContractError(`${COMMANDE} : ${what}`);
}

const text = (v: Record<string, unknown>, k: string): string => {
  const value = v[k];
  return typeof value === 'string' ? value : fail(`champ ${k} absent`);
};

const verdict = (v: Record<string, unknown>): GlossaireVerdict => {
  const value = v.verdict;
  return VERDICTS.find((x) => x === value) ?? fail(`verdict ${String(value)} inconnu`);
};

const strings = (v: Record<string, unknown>, k: string): string[] => {
  const value = v[k];
  return Array.isArray(value) && value.every((s) => typeof s === 'string')
    ? value
    : fail(`champ ${k} mal formé`);
};

/** Le JSON publié, vérifié ; un format inconnu est refusé net, jamais deviné. */
export function translateGlossaire(json: unknown): GlossaireView {
  if (!isRecord(json)) fail('réponse mal formée');
  if (json.schema_version !== SUPPORTED_SCHEMA_VERSION)
    fail(
      `schema_version ${String(json.schema_version)} inconnu (attendu ${SUPPORTED_SCHEMA_VERSION})`,
    );
  const termes = json.termes;
  if (!Array.isArray(termes) || !termes.every(isRecord)) fail('champ termes mal formé');
  return {
    termes: termes.map((t) => ({
      terme: text(t, 'terme'),
      enClair: text(t, 'en_clair'),
      ouIlJoue: text(t, 'ou_il_joue'),
      verdict: verdict(t),
      scrum: text(t, 'scrum'),
      conseil: text(t, 'conseil'),
      renvois: strings(t, 'renvois'),
    })),
  };
}

export class EzkGlossaireSource extends EzkSource<{ glossaire: GlossaireView }> {
  constructor(options: EzkSourceOptions) {
    super({ ttlMs: GLOSSAIRE_TTL_MS, ...options }, async (root, run) => ({
      glossaire: translateGlossaire(
        JSON.parse(await run(['--root', root, 'glossaire', 'show', '--json'])),
      ),
    }));
  }
}
