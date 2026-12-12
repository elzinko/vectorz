/**
 * Le mesureur — le cœur pur (fiche 20261212140709101, ADR-091).
 *
 * Trois objets s'empilent : une SONDE lit une source, une MÉTRIQUE est une sonde réglée pour un
 * symptôme, une PROMESSE (fiche suivante) pose un seuil sur une métrique. Ici vivent les deux premiers.
 *
 *   instantané (lu par un adaptateur de src/io/) ──► sonde(paramètres, fenêtre) ──► { valeur, preuves }
 *
 * Rien ici ne lit le disque ni git : une sonde reçoit l'instantané que l'adaptateur a lu. Une source
 * qui n'a pas pu être lue arrive en « sans donnée », jamais en zéro.
 */
import { z } from 'zod';

/** Un jour, à l'heure locale du poste qui mesure : `AAAA-MM-JJ`. */
export type Jour = string;

/** Le jour local d'un instant, `AAAA-MM-JJ`. */
export function jourLocal(date: Date = new Date()): Jour {
  const deux = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

/**
 * La période où une sonde compte. `null` : pas de borne de ce côté. Bornes en jours comprises.
 * `de` (inclus) et `avant` (exclu) resserrent la fenêtre à l'instant près : une promesse de rétro
 * part d'un instant (un commit, une clôture), pas d'un jour entier. Ils n'agissent que sur les
 * commits qui portent leur instant.
 */
export interface Fenetre {
  depuis: Jour | null;
  jusqu_a: Jour | null;
  de?: Date;
  avant?: Date;
}

/** Un commit tel que l'adaptateur git le lit. `jour` : sa date de commit, à l'heure locale. */
export interface CommitLu {
  sha: string;
  jour: Jour;
  /** L'instant du commit, ISO 8601 avec décalage ; absent : seul le jour décide. */
  instant?: string;
  /** La première ligne du message. */
  sujet: string;
  /** Les chemins que le commit touche. */
  chemins: string[];
}

/** Ce qu'un adaptateur a lu de la source. Une sonde dit lequel des deux elle lit. */
export type Instantane = { commits: CommitLu[] } | { chemins: string[] };

/** La réponse d'une sonde : un nombre et ses preuves, ou la raison de l'absence de donnée. */
export type Mesure = { valeur: number; preuves: string[] } | { sans_donnee: string };

/** La source qu'une sonde lit : l'historique des commits, ou l'arbre des fichiers suivis. */
export type SourceSonde = 'commits' | 'arbre';

export interface Sonde<P = unknown> {
  nom: string;
  source: SourceSonde;
  parametres: z.ZodType<P>;
  mesurer(instantane: Instantane, parametres: P, fenetre: Fenetre): Mesure;
}

export const JOUR = /^\d{4}-\d{2}-\d{2}$/;

/** Le jour est-il dans la fenêtre ? Les jours `AAAA-MM-JJ` se comparent comme des chaînes. */
export function dansFenetre(jour: Jour, fenetre: Fenetre): boolean {
  if (fenetre.depuis !== null && jour < fenetre.depuis) return false;
  if (fenetre.jusqu_a !== null && jour > fenetre.jusqu_a) return false;
  return true;
}

/** L'instant du commit est-il dans les bornes à l'instant ? Sans instant, le jour a déjà décidé. */
function dansInstants(instant: string | undefined, fenetre: Fenetre): boolean {
  if (instant === undefined) return true;
  const ms = new Date(instant).getTime();
  if (fenetre.de !== undefined && ms < fenetre.de.getTime()) return false;
  if (fenetre.avant !== undefined && ms >= fenetre.avant.getTime()) return false;
  return true;
}

const echapper = (s: string): string => s.replace(/[.+^${}()|[\]\\?]/g, '\\$&');

/**
 * Un motif de chemin en expression régulière. `*` couvre un seul segment de chemin, `**` plusieurs
 * (zéro compris). Aucune dépendance : le paquet n'a pas d'outil de motif, et `path.matchesGlob` n'existe
 * qu'à partir de Node 20.17, quand le dépôt accepte Node 20.0.
 */
export function motifVersRegex(motif: string): RegExp {
  let source = '';
  for (let i = 0; i < motif.length; i += 1) {
    const c = motif[i] as string;
    if (c !== '*') {
      source += echapper(c);
      continue;
    }
    if (motif[i + 1] !== '*') {
      source += '[^/]*';
      continue;
    }
    // `**` : plusieurs segments. Suivi d'un `/`, il couvre aussi zéro segment (`a/**/b` vaut `a/b`).
    i += 1;
    if (motif[i + 1] === '/') {
      i += 1;
      source += '(?:.*/)?';
    } else {
      source += '.*';
    }
  }
  return new RegExp(`^${source}$`);
}

const commitsDe = (instantane: Instantane): CommitLu[] | null => ('commits' in instantane ? instantane.commits : null);
const cheminsDe = (instantane: Instantane): string[] | null => ('chemins' in instantane ? instantane.chemins : null);

const parametresGit = z
  .object({
    sujet: z.string().min(1).optional(),
    chemins: z.array(z.string().min(1)).min(1).optional(),
  })
  .strict()
  .refine((p) => p.sujet !== undefined || p.chemins !== undefined, {
    message: 'il faut au moins « sujet » ou « chemins »',
  })
  .refine(
    (p) => {
      if (p.sujet === undefined) return true;
      try {
        new RegExp(p.sujet);
        return true;
      } catch {
        return false;
      }
    },
    { message: '« sujet » n’est pas une expression régulière valide' },
  );

export type ParametresGit = z.infer<typeof parametresGit>;

/**
 * `git` : les commits de la fenêtre dont le sujet suit `sujet` ET qui touchent au moins un chemin de
 * `chemins`. Un paramètre absent ne filtre pas. Les fusions sont écartées par l'adaptateur.
 */
export const sondeGit: Sonde<ParametresGit> = {
  nom: 'git',
  source: 'commits',
  parametres: parametresGit,
  mesurer(instantane, parametres, fenetre) {
    const commits = commitsDe(instantane);
    if (commits === null) return { sans_donnee: 'la sonde git attend des commits, l’instantané n’en porte pas' };
    const sujet = parametres.sujet === undefined ? null : new RegExp(parametres.sujet);
    const motifs = (parametres.chemins ?? []).map(motifVersRegex);
    const preuves = commits
      .filter((c) => dansFenetre(c.jour, fenetre) && dansInstants(c.instant, fenetre))
      .filter((c) => sujet === null || sujet.test(c.sujet))
      .filter((c) => motifs.length === 0 || c.chemins.some((chemin) => motifs.some((m) => m.test(chemin))))
      .map((c) => c.sha);
    return { valeur: preuves.length, preuves };
  },
};

const parametresFichiers = z.object({ motif: z.string().min(1) }).strict();

export type ParametresFichiers = z.infer<typeof parametresFichiers>;

/**
 * `fichiers` : les chemins suivis qui suivent `motif`. Sonde d'ÉTAT : l'adaptateur lui passe l'arbre du
 * dernier commit avant la fin de la fenêtre ; elle ne voit donc que la fin de la fenêtre.
 */
export const sondeFichiers: Sonde<ParametresFichiers> = {
  nom: 'fichiers',
  source: 'arbre',
  parametres: parametresFichiers,
  mesurer(instantane, parametres) {
    const chemins = cheminsDe(instantane);
    if (chemins === null) return { sans_donnee: 'la sonde fichiers attend un arbre, l’instantané n’en porte pas' };
    const motif = motifVersRegex(parametres.motif);
    const preuves = chemins.filter((c) => motif.test(c)).sort();
    return { valeur: preuves.length, preuves };
  },
};

/** Les sondes connues, par nom. Une métrique qui en nomme une autre est refusée. */
export const SONDES: ReadonlyMap<string, Sonde> = new Map<string, Sonde>([
  [sondeGit.nom, sondeGit as Sonde],
  [sondeFichiers.nom, sondeFichiers as Sonde],
]);

/** Une métrique validée : sa sonde est connue et ses paramètres acceptés par elle. */
export interface Metrique {
  id: string;
  en_clair: string;
  sonde: Sonde;
  parametres: unknown;
  cas: { rouge: string; vert: string };
}

const metriqueBrute = z
  .object({
    id: z.string().min(1),
    en_clair: z.string(),
    sonde: z.string().min(1),
    parametres: z.record(z.string(), z.unknown()).default({}),
    cas: z.object({ rouge: z.string().min(1), vert: z.string().min(1) }).strict(),
  })
  .strict();

const champ = (path: PropertyKey[]): string => (path.length === 0 ? '(racine)' : path.map(String).join('.'));

/**
 * Valide une métrique lue de `<nomFichier>` (`<id>.yml`). Chaque refus nomme le fichier et le champ.
 * L'existence des fichiers de cas se vérifie au bord : ici, seule leur déclaration compte.
 */
export function parseMetrique(
  nomFichier: string,
  brut: unknown,
): { ok: true; metrique: Metrique } | { ok: false; erreurs: string[] } {
  const refus = (champ: string, raison: string): string => `${nomFichier} : champ « ${champ} » — ${raison}`;
  const lu = metriqueBrute.safeParse(brut);
  if (!lu.success) {
    return { ok: false, erreurs: lu.error.issues.map((i) => refus(champ(i.path), i.message)) };
  }
  const m = lu.data;
  const erreurs: string[] = [];
  const attendu = nomFichier.replace(/\.ya?ml$/, '');
  if (m.id !== attendu) erreurs.push(refus('id', `« ${m.id} » diffère du nom du fichier « ${attendu} »`));
  if (m.en_clair.trim() === '') erreurs.push(refus('en_clair', 'la phrase en clair est vide'));
  const sonde = SONDES.get(m.sonde);
  if (sonde === undefined) {
    erreurs.push(refus('sonde', `sonde inconnue « ${m.sonde} » (connues : ${[...SONDES.keys()].join(', ')})`));
    return { ok: false, erreurs };
  }
  const parametres = sonde.parametres.safeParse(m.parametres);
  if (!parametres.success) {
    for (const i of parametres.error.issues) {
      erreurs.push(refus(`parametres${i.path.length > 0 ? `.${champ(i.path)}` : ''}`, `la sonde ${sonde.nom} refuse : ${i.message}`));
    }
  }
  if (erreurs.length > 0 || !parametres.success) return { ok: false, erreurs };
  return { ok: true, metrique: { id: m.id, en_clair: m.en_clair, sonde, parametres: parametres.data, cas: m.cas } };
}

/** Un fichier de cas : un instantané figé, et la fenêtre où le compter (absente : sans borne). */
export interface Cas {
  fenetre: Fenetre;
  instantane: Instantane;
}

const commitCas = z
  .object({
    sha: z.string().min(1),
    jour: z.string().regex(JOUR),
    instant: z.string().datetime({ offset: true }).optional(),
    sujet: z.string(),
    chemins: z.array(z.string()),
  })
  .strict();

const casBrut = z
  .object({
    note: z.string().optional(),
    fenetre: z
      .object({ depuis: z.string().regex(JOUR).nullable(), jusqu_a: z.string().regex(JOUR).nullable() })
      .strict()
      .optional(),
    instantane: z.union([
      z.object({ commits: z.array(commitCas) }).strict(),
      z.object({ chemins: z.array(z.string()) }).strict(),
    ]),
  })
  .strict();

/** Valide un fichier de cas. L'instantané doit être celui que la sonde lit. */
export function parseCas(nomFichier: string, brut: unknown, source: SourceSonde): { ok: true; cas: Cas } | { ok: false; erreur: string } {
  const lu = casBrut.safeParse(brut);
  if (!lu.success) {
    const i = lu.error.issues[0];
    return { ok: false, erreur: `${nomFichier} : champ « ${champ(i?.path ?? [])} » — ${i?.message ?? 'invalide'}` };
  }
  const attendu = source === 'commits' ? 'commits' : 'chemins';
  if (!(attendu in lu.data.instantane)) {
    return { ok: false, erreur: `${nomFichier} : champ « instantane » — la sonde attend « ${attendu} »` };
  }
  return { ok: true, cas: { fenetre: lu.data.fenetre ?? { depuis: null, jusqu_a: null }, instantane: lu.data.instantane } };
}

/** Joue une métrique sur un instantané : la sonde, ses paramètres, la fenêtre. */
export function mesurer(metrique: Metrique, instantane: Instantane, fenetre: Fenetre): Mesure {
  return metrique.sonde.mesurer(instantane, metrique.parametres, fenetre);
}

/**
 * La preuve par les cas : le rouge doit compter au moins 1, le vert 0. Rend la liste des cas ratés,
 * chacun en une phrase ; vide = la sonde mérite confiance.
 */
export function prouverMetrique(metrique: Metrique, cas: { rouge: Cas; vert: Cas }): string[] {
  const rates: string[] = [];
  const rouge = mesurer(metrique, cas.rouge.instantane, cas.rouge.fenetre);
  if ('sans_donnee' in rouge) rates.push(`cas rouge (${metrique.cas.rouge}) : sans donnée — ${rouge.sans_donnee}`);
  else if (rouge.valeur < 1) rates.push(`cas rouge (${metrique.cas.rouge}) : compte 0, il devait voir le symptôme`);
  const vert = mesurer(metrique, cas.vert.instantane, cas.vert.fenetre);
  if ('sans_donnee' in vert) rates.push(`cas vert (${metrique.cas.vert}) : sans donnée — ${vert.sans_donnee}`);
  else if (vert.valeur !== 0) rates.push(`cas vert (${metrique.cas.vert}) : compte ${vert.valeur}, il devait compter 0 (${vert.preuves.join(', ')})`);
  return rates;
}
