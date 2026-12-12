/**
 * mesure-releve — construit le relevé du mesureur : toutes les promesses de rétro et leur verdict
 * (fiche 20261212140709207, ADR-091). PUR.
 *
 *   captures lues + catalogue + contexte (heure, clôtures, livraisons, sonde) + relevé précédent
 *        └──► construireReleve ──► un relevé, conforme à `mesure-contract.ts`
 *
 * Un verdict tombé (`tenue`, `ratee`, `a-juger`) ne bouge plus : le relevé suivant le reporte tel quel,
 * tant que la promesse n'a pas changé dans la capture.
 */
import { type Mesure, jourLocal } from './mesure.js';
import {
  MESURE_SHOW_SCHEMA_VERSION,
  type AOutiller,
  type MetriqueReleve,
  type PromesseReleve,
  type Releve,
} from './mesure-contract.js';
import type { RetroAction, RetroCapture } from './retro-capture.js';
import { type ContexteVerdict, type Verdict, evaluerPromesse } from './verdict.js';

/** Une métrique du catalogue de la méthode, telle que le relevé la montre. */
export interface MetriqueCatalogue {
  id: string;
  en_clair: string;
  sonde: string;
  /** Relatif à la racine du dépôt de la méthode. */
  fichier: string;
}

export interface EntreeReleve {
  maintenant: Date;
  contexte: string;
  captures: readonly RetroCapture[];
  /** Les fichiers de capture que le mesureur n'a pas pu lire. */
  illisibles: readonly string[];
  catalogue: readonly MetriqueCatalogue[];
  ctx: Omit<ContexteVerdict, 'maintenant'>;
  precedent: Releve | null;
}

const VERDICTS_DEFINITIFS: readonly Verdict[] = ['tenue', 'ratee', 'a-juger'];

/** Un relevé qui n'a jamais été écrit : `releve: null` et des listes vides. */
export function releveVide(): Releve {
  return { schema_version: MESURE_SHOW_SCHEMA_VERSION, releve: null, promesses: [], metriques: [], a_outiller: [], captures_illisibles: [] };
}

/** L'instant local en ISO 8601 avec son décalage : `2026-12-12T15:04:05+01:00`. */
export function isoLocal(date: Date): string {
  const deux = (n: number): string => String(n).padStart(2, '0');
  const decalage = -date.getTimezoneOffset();
  const signe = decalage >= 0 ? '+' : '-';
  const abs = Math.abs(decalage);
  const heure = `${deux(date.getHours())}:${deux(date.getMinutes())}:${deux(date.getSeconds())}`;
  return `${jourLocal(date)}T${heure}${signe}${deux(Math.floor(abs / 60))}:${deux(abs % 60)}`;
}

/** Ce qui définit une promesse : si l'un de ces champs change dans la capture, le verdict reporté ne vaut plus. */
const empreinte = (p: Pick<PromesseReleve, 'proposition' | 'mesure' | 'metrique' | 'seuil' | 'depart' | 'juge' | 'raison_juge'> & { fenetre: { n: number; horloge: string } }): string =>
  JSON.stringify([p.proposition, p.mesure, p.metrique, p.seuil, p.fenetre.n, p.fenetre.horloge, p.depart, p.juge, p.raison_juge]);

function promesseReleve(capture: RetroCapture, action: RetroAction, rang: number, entree: EntreeReleve, aujourdhui: string): PromesseReleve | null {
  const { promesse } = action;
  if (promesse === undefined || action.status === '❌') return null;
  const ctx: ContexteVerdict = { ...entree.ctx, maintenant: entree.maintenant };
  const evaluation = evaluerPromesse({ status: action.status, ...(action.date !== undefined ? { date: action.date } : {}), promesse }, ctx);
  const id = `${capture.file}#${rang}`;
  const courante: PromesseReleve = {
    id,
    capture: capture.file,
    rang,
    proposition: action.proposition,
    mesure: action.mesure,
    metrique: promesse.metrique ?? null,
    seuil: promesse.seuil ?? null,
    fenetre: { ...promesse.fenetre, ecoule: evaluation.ecoule },
    depart: promesse.depart,
    depart_date: evaluation.depart_date,
    juge: promesse.juge,
    raison_juge: promesse.raison_juge ?? null,
    verdict: evaluation.verdict,
    valeur: evaluation.valeur,
    preuves: evaluation.preuves,
    sans_donnee: evaluation.sans_donnee,
    tombe_le: VERDICTS_DEFINITIFS.includes(evaluation.verdict) ? aujourdhui : null,
  };
  const ancienne = entree.precedent?.promesses.find((p) => p.id === id);
  if (ancienne !== undefined && VERDICTS_DEFINITIFS.includes(ancienne.verdict) && empreinte(ancienne) === empreinte(courante)) return ancienne;
  return courante;
}

function metriqueReleve(m: MetriqueCatalogue, promesses: readonly PromesseReleve[], entree: EntreeReleve, aujourdhui: string): MetriqueReleve {
  const depuis = entree.precedent?.releve ? entree.precedent.releve.date.slice(0, 10) : null;
  // Le relevé précédent est exclu, à la milliseconde : deux relevés le même jour ne comptent pas deux fois un commit.
  const apresPrecedent = entree.precedent?.releve ? { de: new Date(new Date(entree.precedent.releve.date).getTime() + 1) } : {};
  const mesure: Mesure = entree.ctx.mesurer(m.id, { depuis, jusqu_a: aujourdhui, ...apresPrecedent });
  const vue = 'sans_donnee' in mesure ? { valeur: null, preuves: [], sans_donnee: mesure.sans_donnee } : { valeur: mesure.valeur, preuves: mesure.preuves, sans_donnee: null };
  return {
    id: m.id,
    en_clair: m.en_clair,
    sonde: m.sonde,
    couche: 'methode',
    fichier: m.fichier,
    promesses: promesses.filter((p) => p.metrique === m.id).map((p) => p.id),
    fenetre: { depuis, jusqu_a: aujourdhui },
    ...vue,
  };
}

/** Le relevé de toutes les promesses des captures, à l'instant `entree.maintenant`. */
export function construireReleve(entree: EntreeReleve): Releve {
  const aujourdhui = jourLocal(entree.maintenant);
  const promesses: PromesseReleve[] = [];
  const aOutiller: AOutiller[] = [];
  for (const capture of entree.captures) {
    capture.actions.forEach((action, index) => {
      const rang = index + 1;
      const promesse = promesseReleve(capture, action, rang, entree, aujourdhui);
      if (promesse !== null) promesses.push(promesse);
      else if (action.status !== '❌' && action.mesure !== '' && action.promesse === undefined) {
        aOutiller.push({ id: `${capture.file}#${rang}`, capture: capture.file, rang, proposition: action.proposition, mesure: action.mesure });
      }
    });
  }
  return {
    schema_version: MESURE_SHOW_SCHEMA_VERSION,
    releve: { date: isoLocal(entree.maintenant), contexte: entree.contexte },
    promesses,
    metriques: entree.catalogue.map((m) => metriqueReleve(m, promesses, entree, aujourdhui)),
    a_outiller: aOutiller,
    captures_illisibles: entree.illisibles.map((capture) => ({ capture, raison: 'l’en-tête de la capture ne respecte pas le format : lance `ezk retro captures --check` pour le détail' })),
  };
}
