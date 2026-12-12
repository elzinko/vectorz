/**
 * verdict — le verdict d'une promesse de rétro (fiche 20261212140709207, ADR-091). PUR.
 *
 * Trois questions, dans cet ordre : la promesse a-t-elle commencé (le départ) ? Sa fenêtre est-elle
 * close (l'horloge) ? Que dit la sonde, jugée par le seuil ? Les six verdicts tombent dans l'ordre
 * du tableau de la fiche ; le premier qui s'applique gagne.
 *
 *   décision ──► départ = lendemain à 0 h        fiche livrée ──► départ = l'instant de sa livraison
 *   horloge jours     : la fenêtre se ferme n jours après le départ, à l'instant (départ + n jours exclu)
 *   horloge clotures  : la fenêtre se ferme à la (n+1)-ième clôture après le départ, car le symptôme
 *                       d'une clôture se voit juste après elle
 *
 * Rien ici ne lit le disque, git ni l'horloge : le contexte apporte l'heure, les clôtures, les
 * livraisons et la sonde.
 */
import { type Fenetre, type Jour, type Mesure, jourLocal } from './mesure.js';
import type { Promesse } from './promesse.js';

export const VERDICTS = ['pas-commencee', 'en-cours', 'tenue', 'ratee', 'sans-donnee', 'a-juger'] as const;
export type Verdict = (typeof VERDICTS)[number];

/** Ce que le backlog et git savent d'une fiche de départ. */
export type EtatLivraison =
  | { etat: 'livree'; instant: Date }
  /** La fiche existe et n'est pas livrée : la promesse attend. */
  | { etat: 'attendue' }
  /** Aucune fiche de cet id. */
  | { etat: 'inconnue' }
  /** Rangée sans livraison (`superseded`…) : la promesse ne commencera jamais. */
  | { etat: 'remplacee' }
  /** Livrée, mais git n'a pas rendu la date. */
  | { etat: 'sans-date' };

export interface ContexteVerdict {
  maintenant: Date;
  /** Les instants des clôtures de sprint (comptes rendus), dans n'importe quel ordre. */
  clotures: readonly Date[];
  livraison(ficheId: string): EtatLivraison;
  /** La sonde de la métrique sur la fenêtre, ou « sans donnée » (métrique inconnue, source illisible). */
  mesurer(metrique: string, fenetre: Fenetre): Mesure;
}

/** Une action de la capture, réduite à ce qui décide du verdict. Une action écartée (❌) n'est jamais évaluée. */
export interface EntreeVerdict {
  status: '✅' | '⏳';
  /** La date de la décision (`AAAA-MM-JJ`) ; absente tant que l'action est en attente. */
  date?: string;
  promesse: Promesse;
}

export interface Evaluation {
  /** Le jour où la promesse commence (ou commencera) ; `null` tant qu'il est inconnu. */
  depart_date: Jour | null;
  /** Les clôtures (ou les jours) passées depuis le départ, plafonnées à n ; `null` avant le départ. */
  ecoule: number | null;
  verdict: Verdict;
  valeur: number | null;
  preuves: string[];
  sans_donnee: string | null;
}

const MS_PAR_JOUR = 86_400_000;

/** Un jour `AAAA-MM-JJ` décalé de `n` jours du calendrier local. */
export function ajouterJours(jour: Jour, n: number): Jour {
  const [a, m, j] = jour.split('-').map(Number) as [number, number, number];
  return jourLocal(new Date(a, m - 1, j + n));
}

const joursEntre = (de: Jour, a: Jour): number => {
  const utc = (jour: Jour): number => {
    const [y, m, d] = jour.split('-').map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(a) - utc(de)) / MS_PAR_JOUR);
};

/** Le lendemain d'une décision, à 0 h, heure locale. */
function lendemainA0h(jourDecision: Jour): Date {
  const [a, m, j] = jourDecision.split('-').map(Number) as [number, number, number];
  return new Date(a, m - 1, j + 1, 0, 0, 0);
}

const sansDonnee = (raison: string, depart_date: Jour | null = null): Evaluation => ({
  depart_date,
  ecoule: null,
  verdict: 'sans-donnee',
  valeur: null,
  preuves: [],
  sans_donnee: raison,
});

const pasCommencee = (depart_date: Jour | null): Evaluation => ({
  depart_date,
  ecoule: null,
  verdict: 'pas-commencee',
  valeur: null,
  preuves: [],
  sans_donnee: null,
});

function raisonDeLivraison(etat: EtatLivraison, id: string): string | null {
  switch (etat.etat) {
    case 'inconnue':
      return `la fiche de départ « ${id} » est inconnue : la promesse ne commencera jamais`;
    case 'remplacee':
      return `la fiche de départ « ${id} » a été remplacée sans livraison : la promesse ne commencera jamais`;
    case 'sans-date':
      return `la date de livraison de la fiche « ${id} » est introuvable dans git`;
    default:
      return null;
  }
}

/** Le départ : l'instant où la promesse commence, ou `null` s'il n'est pas (encore) connu. */
function instantDeDepart(entree: EntreeVerdict, livraison: EtatLivraison | null): Date | null {
  if (livraison !== null) return livraison.etat === 'livree' ? livraison.instant : null;
  return entree.date === undefined ? null : lendemainA0h(entree.date);
}

interface Fermeture {
  ecoule: number;
  /** L'instant où la fenêtre se ferme (exclu) ; `null` tant qu'elle court. */
  fermeeA: Date | null;
}

/** Le même instant, `n` jours du calendrier local plus tard (l'heure du jour ne bouge pas). */
const plusNJours = (instant: Date, n: number): Date =>
  new Date(instant.getFullYear(), instant.getMonth(), instant.getDate() + n, instant.getHours(), instant.getMinutes(), instant.getSeconds(), instant.getMilliseconds());

function fermeture(promesse: Promesse, depart: Date, ctx: ContexteVerdict): Fermeture {
  const { n, horloge } = promesse.fenetre;
  if (horloge === 'jours') {
    const echeance = plusNJours(depart, n);
    return {
      ecoule: Math.min(n, Math.max(0, joursEntre(jourLocal(depart), jourLocal(ctx.maintenant)))),
      fermeeA: ctx.maintenant.getTime() >= echeance.getTime() ? echeance : null,
    };
  }
  const apres = ctx.clotures.filter((c) => c.getTime() > depart.getTime()).sort((a, b) => a.getTime() - b.getTime());
  return { ecoule: Math.min(n, apres.length), fermeeA: apres[n] ?? null };
}

/** La fenêtre de la sonde : du départ (inclus) à la fermeture (exclue), ou jusqu'à aujourd'hui tant qu'elle court. */
function fenetreDeSonde(depart: Date, fermeeA: Date | null, maintenant: Date): Fenetre {
  const dernierInstant = fermeeA === null ? maintenant : new Date(fermeeA.getTime() - 1);
  const base = { depuis: jourLocal(depart), jusqu_a: jourLocal(dernierInstant), de: depart };
  return fermeeA === null ? base : { ...base, avant: fermeeA };
}

/** Le verdict de la promesse d'une action, au moment `ctx.maintenant`. */
export function evaluerPromesse(entree: EntreeVerdict, ctx: ContexteVerdict): Evaluation {
  const { promesse } = entree;
  const ficheId = typeof promesse.depart === 'object' ? promesse.depart.livraison : null;
  const livraison = ficheId === null ? null : ctx.livraison(ficheId);

  // Avant tout : une fiche de départ qui ne livrera jamais, ou dont la date manque, rend « sans donnée ».
  const raison = livraison === null || ficheId === null ? null : raisonDeLivraison(livraison, ficheId);
  if (raison !== null) return sansDonnee(raison);

  const depart = instantDeDepart(entree, livraison);
  const departJour = depart === null ? null : jourLocal(depart);
  if (entree.status !== '✅' || depart === null || depart.getTime() > ctx.maintenant.getTime()) return pasCommencee(departJour);

  const { ecoule, fermeeA } = fermeture(promesse, depart, ctx);
  const close = fermeeA !== null;
  const fenetre = fenetreDeSonde(depart, fermeeA, ctx.maintenant);
  const lire = (): Mesure | null => (promesse.metrique === undefined ? null : ctx.mesurer(promesse.metrique, fenetre));
  const base = { depart_date: jourLocal(depart), ecoule };

  if (promesse.juge !== 'sonde') {
    // La valeur, si une métrique est donnée, s'affiche pour information : elle ne décide pas.
    const mesure = lire();
    const verdict: Verdict = close ? 'a-juger' : 'en-cours';
    if (mesure === null) return { ...base, verdict, valeur: null, preuves: [], sans_donnee: null };
    if ('sans_donnee' in mesure) return { ...base, verdict, valeur: null, preuves: [], sans_donnee: mesure.sans_donnee };
    return { ...base, verdict, valeur: mesure.valeur, preuves: mesure.preuves, sans_donnee: null };
  }

  const mesure = lire();
  if (mesure === null || 'sans_donnee' in mesure) {
    const raisonSonde = mesure === null ? 'la promesse ne nomme aucune métrique' : mesure.sans_donnee;
    return { ...base, verdict: 'sans-donnee', valeur: null, preuves: [], sans_donnee: raisonSonde };
  }
  const { seuil } = promesse;
  const depasse = seuil !== undefined && 'max' in seuil && mesure.valeur > seuil.max;
  const sousLeMin = seuil !== undefined && 'min' in seuil && mesure.valeur < seuil.min;
  // « max » casse dès qu'il est dépassé ; « min » ne casse qu'à la fermeture : la valeur peut encore monter.
  const verdict: Verdict = depasse || (close && sousLeMin) ? 'ratee' : close ? 'tenue' : 'en-cours';
  return { ...base, verdict, valeur: mesure.valeur, preuves: mesure.preuves, sans_donnee: null };
}
