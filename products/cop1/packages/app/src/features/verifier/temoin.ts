/**
 * Le projet témoin du contrôle des écrans (fiche 20261104204526516) : ce que la méthode publie
 * (`ezk … --json`) pour un petit projet, et ce que le daemon en sert, bâti avec les VRAIS traducteurs
 * du daemon. Le contrôle se joue ainsi dans la gate, sans les vrais projets ni démon qui tourne.
 */
import { translateNow } from '../board/ezkNowSource.js';
import { translateProcessShow } from '../board/ezkProcessShowSource.js';
import { translateRecipes } from '../board/ezkRecipesSource.js';
import type { LancerEzk, LireRoute } from './verifier.js';

export const DOSSIER_TEMOIN = '/projets/temoin';
export const PROJET_TEMOIN = 'temoin';

const recette = (id: string): Record<string, unknown> => ({
  id,
  title: `Recette ${id}`,
  makes: 'un résultat',
  status: 'ready',
  source: 'src/exemple.ts:1',
  dir: `recipes/${id}.md`,
  complete: true,
  missing: [],
  ici: true,
});

const comptesRecettes = (total: number): Record<string, unknown> => ({
  total,
  par_statut: { ready: total },
  completes: total,
  incompletes: 0,
});

const etape = (id: string, num: number): Record<string, unknown> => ({
  id,
  num,
  titre: `Étape ${num}`,
  enClair: 'Une étape.',
  joueePar: ['humain'],
  agents: [],
  commandes: [],
  regles: [],
  reglages: [],
});

const skill = (id: string, etapes: Record<string, unknown>[]): Record<string, unknown> => ({
  id,
  nom: id,
  enClair: 'Un skill.',
  outil: false,
  etapes,
});

/** Ce que la méthode publie pour le projet témoin, par commande `ezk` (arguments joints par une espace). */
export function sortiesEzkTemoin(): Record<string, unknown> {
  return {
    'board show --json': {
      schema_version: 1,
      comptes: { idees: 4, pretes: 2, enCours: 1, sansVersion: 3, parkees: 1, livrees: 9 },
    },
    'recipes --json': {
      schema_version: 1,
      catalogue: [recette('a'), recette('b'), recette('c')],
      projet: [recette('a'), recette('b')],
      comptes: { catalogue: comptesRecettes(3), projet: comptesRecettes(2) },
    },
    'process show --json': {
      schema_version: 1,
      skills: [
        skill('ezk-backlog', [etape('ajouter', 1), etape('groomer', 2)]),
        skill('ezk-sprint', [etape('start', 1)]),
      ],
      liens: [],
      boucles: [],
    },
    'now --json': {
      schema_version: 1,
      alertes: [
        {
          type: 'fiche-bloquee',
          id: 'f1',
          titre: 'Bloquée',
          raison: 'panel',
          decision: 'attend',
          fichier: 'features/f1.md',
          date: '2026-11-01',
        },
      ],
      non_mesure: [],
      fermees: 0,
    },
  };
}

/** Ce que le daemon sert, tel que ses routes le disent, à partir de ces sorties de la méthode. */
export function reponsesDaemonTemoin(sorties: Record<string, unknown>): Record<string, unknown> {
  const { comptes } = sorties['board show --json'] as { comptes: Record<string, number> };
  const ok = (cle: string, valeur: unknown): unknown => ({ state: 'ok', [cle]: valeur });
  return {
    '/api/supervision/projects': [
      { id: PROJET_TEMOIN, path: '.', method: 'ezk', projectRoot: DOSSIER_TEMOIN },
    ],
    '/api/board': {
      [PROJET_TEMOIN]: {
        plan: { state: 'ok' },
        funnel: {
          idea: comptes.idees,
          ready: comptes.pretes,
          wip: comptes.enCours,
          unversioned: comptes.sansVersion,
          parked: comptes.parkees,
        },
        metrics: { done: comptes.livrees },
      },
    },
    [`/api/recipes/${PROJET_TEMOIN}`]: ok('recipes', translateRecipes(sorties['recipes --json'])),
    [`/api/process/${PROJET_TEMOIN}`]: ok(
      'process',
      translateProcessShow(sorties['process show --json']),
    ),
    [`/api/now/${PROJET_TEMOIN}`]: ok('now', translateNow(sorties['now --json'])),
  };
}

export function lireRouteTemoin(reponses: Record<string, unknown>): LireRoute {
  return async (chemin) =>
    chemin in reponses
      ? { status: 200, body: reponses[chemin] }
      : { status: 404, body: { error: 'not_found' } };
}

export function lancerEzkTemoin(sorties: Record<string, unknown>): LancerEzk {
  return async (_dossier, args) => {
    const sortie = sorties[args.join(' ')];
    return sortie === undefined
      ? { code: 2, stdout: '', stderr: `commande inconnue : ${args.join(' ')}` }
      : { code: 0, stdout: JSON.stringify(sortie), stderr: '' };
  };
}
