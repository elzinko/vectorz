/**
 * `pack-from-args.ts` — les options de `ezk review emit` → un `ReviewPack` validé (ADR-038, fiche
 * 20261114131615719). PUR : pas d'I/O, pas de `process.exit` ; le bord (`bin/review-emit.ts`) décide
 * du code de sortie. Deux familles d'erreurs : un usage faux (`UsageError`, option absente ou mal
 * formée) et un pack incohérent (l'`Error` de `validateReviewPack`).
 */
import {
  CONTRACT_URI,
  type ReviewCritere,
  type ReviewPack,
  type ReviewStatus,
  type ReviewVerdict,
  REVIEW_STATUSES,
  REVIEW_VERDICTS,
  validateReviewPack,
} from './contract.js';

export class UsageError extends Error {}

function requireValue(values: Readonly<Record<string, string>>, key: string): string {
  const value = values[key];
  if (!value) throw new UsageError(`option --${key} est requise`);
  return value;
}

function csv(value: string | undefined): string[] | undefined {
  return value ? value.split(',').map((s) => s.trim()) : undefined;
}

function oneOf<T extends string>(value: string, allowed: readonly T[], option: string): T {
  if (!allowed.includes(value as T)) {
    throw new UsageError(`--${option} doit être l'un de ${allowed.join(', ')} (reçu "${value}")`);
  }
  return value as T;
}

/** `--criteres '[{"n":1,"prouve":true,"preuve":"…"}]'` : une ligne par critère jugé. */
function parseCriteres(value: string | undefined): ReviewCritere[] {
  if (!value) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new UsageError('--criteres attend un tableau JSON : [{"n":1,"prouve":true,"preuve":"…"}]');
  }
  if (!Array.isArray(parsed)) throw new UsageError('--criteres attend un tableau JSON');
  return parsed as ReviewCritere[];
}

const today = (): string => new Date().toISOString().slice(0, 10);

export function buildPackFromArgs(values: Readonly<Record<string, string>>): ReviewPack {
  const status: ReviewStatus = oneOf(requireValue(values, 'status'), REVIEW_STATUSES, 'status');
  const verdict: ReviewVerdict | null =
    values.verdict === undefined ? null : oneOf(values.verdict, REVIEW_VERDICTS, 'verdict');

  const pack: ReviewPack = {
    frontMatter: {
      schema: CONTRACT_URI,
      fiche: requireValue(values, 'fiche'),
      branch: requireValue(values, 'branch'),
      product: requireValue(values, 'product'),
      method: {
        name: requireValue(values, 'method-name'),
        version: requireValue(values, 'method-version'),
      },
      status,
      verdict,
      relecteur: values.relecteur,
      date: values.date ?? today(),
      criteres: parseCriteres(values.criteres),
      created: values.created ?? today(),
      run_id: values['run-id'],
      pr: values.pr,
    },
    sections: {
      resume: requireValue(values, 'resume'),
      rendus: csv(values.rendus) ?? [],
      matriceValidation: requireValue(values, 'matrice'),
      aTester: requireValue(values, 'a-tester'),
      qualite: values.qualite,
      provisioning: requireValue(values, 'provisioning'),
      trouvailles: csv(values.trouvailles),
    },
  };

  validateReviewPack(pack);
  return pack;
}
