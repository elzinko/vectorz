/**
 * mesure-entrees — le bord qui rassemble ce que le relevé calcule (fiche 20261212140709207, ADR-091) :
 * les captures, les clôtures de sprint, la livraison des fiches de départ, le catalogue et la sonde.
 *
 * Le cœur (`core/mesure-releve.ts`, `core/verdict.ts`) ne lit rien ; tout ce qui touche au disque ou à
 * git passe par ici. `ezk mesure check` et `ezk retro captures --check` s'y appuient.
 */
import { execFileSync } from 'node:child_process';
import { join, relative, sep } from 'node:path';
import { type Fenetre, type Mesure, prouverMetrique, mesurer } from '../core/mesure.js';
import type { EtatLivraison } from '../core/verdict.js';
import { type MetriqueCatalogue } from '../core/mesure-releve.js';
import { type Fiche, loadFiches } from '../loaders/fiches.js';
import { parseShipDates } from '../sprint-metrics/adapters/repoSource.js';
import { CATALOGUE_METHODE, chargerMetrique, idsDuCatalogue } from './mesure-catalogue.js';
import { type Lecture, lireSource } from './mesure-git.js';
import { sprintReports } from './sprint-reports.js';

/** La racine du dépôt de la méthode : le catalogue est à `<racine>/products/mega-city/metrics`. */
const RACINE_METHODE = join(CATALOGUE_METHODE, '..', '..', '..');

/**
 * Les instants des clôtures : le champ `generatedAt` de chaque compte rendu JSON de `docs/sprints/`.
 * Un compte rendu JSON illisible n'est pas une clôture, et `signaler` reçoit son nom : il ne disparaît pas en silence.
 */
export function cloturesDuProjet(root: string, signaler: (fichierIllisible: string) => void): Date[] {
  const instants: Date[] = [];
  for (const rapport of sprintReports(root)) {
    if (rapport.json === undefined) continue;
    try {
      const genere = (JSON.parse(rapport.json) as { generatedAt?: unknown }).generatedAt;
      const instant = typeof genere === 'string' ? new Date(genere) : null;
      if (instant !== null && !Number.isNaN(instant.getTime())) instants.push(instant);
    } catch {
      signaler(rapport.name.replace(/\.md$/, '.json'));
    }
  }
  return instants.sort((a, b) => a.getTime() - b.getTime());
}

/** Les dates de rangement dans `features/done/` : un seul `git log`, sans détection de renommage. Vide hors dépôt git. */
function datesDeLivraison(root: string): Map<string, string> {
  try {
    const sortie = execFileSync('git', ['log', '--no-renames', '--diff-filter=A', '--format=%cI', '--name-only', '--', 'features/done/'], {
      cwd: root,
      encoding: 'utf8',
      stdio: 'pipe',
      maxBuffer: 256 * 1024 * 1024,
    });
    return parseShipDates(sortie);
  } catch {
    return new Map();
  }
}

function etatDe(fiche: Fiche | undefined, dates: ReadonlyMap<string, string>): EtatLivraison {
  if (fiche === undefined) return { etat: 'inconnue' };
  if (!fiche.done) return { etat: 'attendue' };
  if (fiche.status !== 'shipped') return { etat: 'remplacee' };
  const date = dates.get(fiche.file);
  return date === undefined ? { etat: 'sans-date' } : { etat: 'livree', instant: new Date(date) };
}

/** La livraison des fiches du projet, lue une fois : l'état d'une fiche par son id. */
export function livraisonsDuProjet(root: string): (ficheId: string) => EtatLivraison {
  const fiches = new Map(loadFiches(root).map((f) => [f.id, f]));
  const dates = datesDeLivraison(root);
  return (id) => etatDe(fiches.get(id), dates);
}

/** Les ids des fiches du projet (actives et livrées) : de quoi vérifier qu'une fiche de départ existe. */
export const idsDeFiches = (root: string): Set<string> => new Set(loadFiches(root).map((f) => f.id));

export interface Sonde {
  catalogue: MetriqueCatalogue[];
  mesurer(metrique: string, fenetre: Fenetre): Mesure;
}

/**
 * Le catalogue et la sonde de la méthode, pour le projet `root`. Avant de mesurer, une métrique rejoue
 * ses deux cas (comme `ezk mesure run`) : une sonde qui rate son cas rouge ne donne qu'un « sans donnée ».
 */
export function sondeDuProjet(root: string, options: { catalogue?: string; lire?: typeof lireSource } = {}): Sonde {
  const dossier = options.catalogue ?? CATALOGUE_METHODE;
  const lire = options.lire ?? lireSource;
  const lectures = new Map<string, Lecture>();
  const lireUneFois = (source: 'commits' | 'arbre', fenetre: Fenetre): Lecture => {
    const cle = `${source}|${fenetre.depuis}|${fenetre.jusqu_a}`;
    let lecture = lectures.get(cle);
    if (lecture === undefined) {
      lecture = lire(source, root, fenetre);
      lectures.set(cle, lecture);
    }
    return lecture;
  };
  const fichier = (id: string): string => relative(RACINE_METHODE, join(dossier, `${id}.yml`)).split(sep).join('/');

  const catalogue: MetriqueCatalogue[] = idsDuCatalogue(dossier).map((id) => {
    const chargement = chargerMetrique(id, dossier);
    return chargement !== null && chargement.ok
      ? { id, en_clair: chargement.chargee.metrique.en_clair, sonde: chargement.chargee.metrique.sonde.nom, fichier: fichier(id) }
      : { id, en_clair: 'métrique mal déclarée : lance `ezk mesure run` pour le détail', sonde: 'inconnue', fichier: fichier(id) };
  });

  return {
    catalogue,
    mesurer(id, fenetre) {
      const chargement = chargerMetrique(id, dossier);
      if (chargement === null) return { sans_donnee: `la métrique « ${id} » manque au catalogue` };
      if (!chargement.ok) return { sans_donnee: `la métrique « ${id} » est mal déclarée : ${chargement.erreurs.join(' ; ')}` };
      const { metrique, cas } = chargement.chargee;
      const rates = prouverMetrique(metrique, cas);
      if (rates.length > 0) return { sans_donnee: `la sonde de « ${id} » rate ses cas : ${rates.join(' ; ')}` };
      const lecture = lireUneFois(metrique.sonde.source, fenetre);
      return 'sans_donnee' in lecture ? lecture : mesurer(metrique, lecture.instantane, fenetre);
    },
  };
}
