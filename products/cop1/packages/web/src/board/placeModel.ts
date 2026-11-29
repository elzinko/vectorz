/**
 * placeModel — la place d'une compétence ou d'un agent dans la méthode (fiche 20261129163317100).
 * CŒUR PUR : tout vient du graphe que la méthode publie (`ezk graph check --json`, relayé par le
 * serveur local). Aucun lien n'est déduit : ce que le graphe ne porte pas n'est ni compté ni dessiné.
 */
import type { GraphCheck, GraphKind } from './graphCheck.js';

/** Un objet au bout d'un lien publié, avec le verbe du lien. */
export interface Voisin {
  kind: GraphKind;
  id: string;
  verb: string;
}

export interface LiensPublies {
  /** La brique figure dans le graphe publié. */
  presente: boolean;
  /** Ce qui désigne la brique (ce qui la convoque, la compose, l'applique…). */
  entrants: Voisin[];
  /** Ce que la brique désigne (ce qu'elle convoque, compose, applique, utilise). */
  sortants: Voisin[];
}

/** Les agents, compétences et règles ouvrent une page ; les autres familles viennent ensuite. */
const ORDRE_FAMILLES: GraphKind[] = ['agent', 'skill', 'rule', 'bundle', 'profile', 'command', 'tool', 'recipe'];

const rang = (kind: GraphKind): number => ORDRE_FAMILLES.indexOf(kind);

const cle = (v: Voisin): string => `${v.verb}\t${v.kind}\t${v.id}`;

function ordonnes(voisins: Map<string, Voisin>): Voisin[] {
  return [...voisins.values()].sort(
    (a, b) => rang(a.kind) - rang(b.kind) || a.verb.localeCompare(b.verb) || a.id.localeCompare(b.id),
  );
}

/** Les liens publiés d'une brique, dans les deux sens, sans doublon (deux arêtes de même verbe se confondent). */
export function liensPublies(graph: GraphCheck, kind: GraphKind, id: string): LiensPublies {
  const entrants = new Map<string, Voisin>();
  const sortants = new Map<string, Voisin>();
  for (const e of graph.edges) {
    if (e.fromKind === kind && e.from === id) {
      const v = { kind: e.toKind, id: e.to, verb: e.verb };
      sortants.set(cle(v), v);
    }
    if (e.toKind === kind && e.to === id) {
      const v = { kind: e.fromKind, id: e.from, verb: e.verb };
      entrants.set(cle(v), v);
    }
  }
  return {
    presente: graph.nodes.some((n) => n.kind === kind && n.id === id),
    entrants: ordonnes(entrants),
    sortants: ordonnes(sortants),
  };
}

/**
 * Le mot affiché pour un lien ENTRANT, à UN endroit : un profil qui « compose » une compétence
 * l'INSTALLE. C'est la même arête du graphe, seul le libellé change. Les autres liens gardent leur verbe
 * publié (un paquet qui compose reste « compose » ; le graphe n'a pas de paquet → compétence).
 */
const LIBELLE_ENTRANT: Partial<Record<GraphKind, Record<string, string>>> = { profile: { compose: 'installe' } };

export const verbeAffiche = (v: Voisin, sens: 'entrant' | 'sortant'): string =>
  (sens === 'entrant' && LIBELLE_ENTRANT[v.kind]?.[v.verb]) || v.verb;

/** Les entrants qui composent la brique sans être un profil : « Composée par ». */
export const composeurs = (entrants: Voisin[]): Voisin[] =>
  avecVerbe(entrants, 'compose').filter((v) => verbeAffiche(v, 'entrant') === 'compose');

/** Les profils qui installent la brique : « Installée par ». */
export const installeurs = (entrants: Voisin[]): Voisin[] =>
  avecVerbe(entrants, 'compose').filter((v) => verbeAffiche(v, 'entrant') === 'installe');

export function avecVerbe(voisins: Voisin[], verb: string): Voisin[] {
  return voisins.filter((v) => v.verb === verb);
}

export interface Bornee<T> {
  montres: T[];
  /** Le vrai nombre, même au-delà de la limite : un compte à côté d'une liste coupée dit la coupe. */
  total: number;
}

export function borne<T>(items: T[], limite: number): Bornee<T> {
  return { montres: items.slice(0, limite), total: items.length };
}

/** « 6 sur 23 » quand la liste est coupée, « 23 » sinon. */
export const compteBorne = ({ montres, total }: Bornee<unknown>): string =>
  montres.length < total ? `${montres.length} sur ${total}` : String(total);
