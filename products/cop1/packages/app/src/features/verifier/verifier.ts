/**
 * verifier — le contrôle des écrans de mission control (fiche 20261104204526516). Pour chaque projet
 * que le daemon connaît, il compare ce que quatre routes du daemon servent à ce que la méthode publie
 * (`ezk … --json`, lancée sur le dossier du projet). Le cœur est pur : il reçoit deux ports, « lire une
 * route du daemon » et « lancer ezk sur un dossier », et ne fait aucune entrée-sortie lui-même.
 */

/** Lit une route du daemon (ex. `/api/board`) : le code HTTP et le corps JSON déjà décodé. */
export type LireRoute = (chemin: string) => Promise<{ status: number; body: unknown }>;

/** Lance `ezk <args>` sur ce dossier de projet et rend son code de sortie et ses deux sorties. */
export type LancerEzk = (
  dossier: string,
  args: string[],
) => Promise<{ code: number; stdout: string; stderr: string }>;

export interface EntreeVerifier {
  lireRoute: LireRoute;
  lancerEzk: LancerEzk;
  /** Pause entre deux lectures d'une route encore en chargement. */
  attendre?: (ms: number) => Promise<void>;
  /** Nombre de lectures avant de déclarer une route « toujours en chargement » (défaut 60). */
  tentatives?: number;
  pauseMs?: number;
}

export interface ProjetLu {
  id: string;
  /** Le dossier que le daemon lit pour ce projet. */
  dossier: string;
  /** Vrai quand ce dossier est un worktree (`.claude/worktrees/`), pas le dossier principal. */
  worktree: boolean;
}

/** Un compteur comparé : le nom que lit le PO, et sa valeur. */
type Compteurs = Record<string, number>;

export interface LigneVerifiee {
  projet: string;
  route: string;
  /** La route du daemon lue, pour retrouver l'écran. */
  chemin: string;
  ok: boolean;
  /** Ce qui a été comparé, compteur par compteur ; vide quand la comparaison n'a pas pu se faire. */
  compteurs: { nom: string; servi: number; attendu: number }[];
  /** Pourquoi la comparaison n'a pas pu se faire (route indisponible, ezk en échec...). */
  raison?: string;
}

export interface Rapport {
  projets: ProjetLu[];
  lignes: LigneVerifiee[];
  /** Les lignes en écart, plus les écarts qui ne tiennent à aucun couple (projet, route). */
  ecarts: LigneVerifiee[];
}

type Lecture<T> =
  | { etat: 'ok'; valeur: T }
  | { etat: 'loading' }
  | { etat: 'echec'; raison: string };

interface Route {
  nom: string;
  chemin: (projet: string) => string;
  /** Les arguments d'`ezk` qui publient la même chose que la route. */
  commande: string[];
  /** Les compteurs que la route sert, ou l'état où elle en est. */
  servi: (body: unknown, projet: string) => Lecture<Compteurs>;
  /** Les compteurs que la méthode publie. */
  attendu: (json: unknown) => Compteurs;
}

const estObjet = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const longueur = (v: unknown): number => (Array.isArray(v) ? v.length : Number.NaN);

const nombre = (v: unknown): number => (typeof v === 'number' ? v : Number.NaN);

/** Le motif commun des routes `{ state: 'ok' | 'loading' | 'unavailable', <cle>: … }`. */
function lireEtat(body: unknown, cle: string): Lecture<Record<string, unknown>> {
  if (!estObjet(body)) return { etat: 'echec', raison: 'réponse du daemon mal formée' };
  if (body.state === 'loading') return { etat: 'loading' };
  if (body.state === 'unavailable') {
    return {
      etat: 'echec',
      raison: `le daemon dit « indisponible » : ${String(body.reason ?? 'sans raison')}`,
    };
  }
  const contenu = body[cle];
  return body.state === 'ok' && estObjet(contenu)
    ? { etat: 'ok', valeur: contenu }
    : { etat: 'echec', raison: `réponse du daemon sans « ${cle} »` };
}

const nombreEtapes = (skills: unknown): number =>
  Array.isArray(skills)
    ? skills.reduce(
        (somme: number, s) => somme + (estObjet(s) ? longueur(s.etapes) : Number.NaN),
        0,
      )
    : Number.NaN;

const ROUTES: Route[] = [
  {
    nom: 'board',
    chemin: () => '/api/board',
    commande: ['board', 'show', '--json'],
    servi: (body, projet) => {
      const projetServi = estObjet(body) ? body[projet] : undefined;
      if (!estObjet(projetServi)) return { etat: 'echec', raison: 'projet absent de /api/board' };
      const plan = estObjet(projetServi.plan) ? projetServi.plan : {};
      if (plan.state === 'loading') return { etat: 'loading' };
      if (plan.state === 'unavailable') {
        return {
          etat: 'echec',
          raison: `le daemon dit « indisponible » : ${String(plan.reason ?? 'sans raison')}`,
        };
      }
      const f = estObjet(projetServi.funnel) ? projetServi.funnel : {};
      return {
        etat: 'ok',
        valeur: {
          idées: nombre(f.idea),
          prêtes: nombre(f.ready),
          'en cours': nombre(f.wip),
          'sans version': nombre(f.unversioned),
          parkées: nombre(f.parked),
          livrées: nombre(estObjet(projetServi.metrics) ? projetServi.metrics.done : undefined),
        },
      };
    },
    attendu: (json) => {
      const c = estObjet(json) && estObjet(json.comptes) ? json.comptes : {};
      return {
        idées: nombre(c.idees),
        prêtes: nombre(c.pretes),
        'en cours': nombre(c.enCours),
        'sans version': nombre(c.sansVersion),
        parkées: nombre(c.parkees),
        livrées: nombre(c.livrees),
      };
    },
  },
  {
    nom: 'recipes',
    chemin: (projet) => `/api/recipes/${encodeURIComponent(projet)}`,
    commande: ['recipes', '--json'],
    servi: (body) => {
      const lu = lireEtat(body, 'recipes');
      if (lu.etat !== 'ok') return lu;
      return {
        etat: 'ok',
        valeur: {
          'recettes du projet': longueur(lu.valeur.projet),
          'recettes du catalogue': longueur(lu.valeur.catalogue),
        },
      };
    },
    attendu: (json) => ({
      'recettes du projet': estObjet(json) ? longueur(json.projet) : Number.NaN,
      'recettes du catalogue': estObjet(json) ? longueur(json.catalogue) : Number.NaN,
    }),
  },
  {
    nom: 'process',
    chemin: (projet) => `/api/process/${encodeURIComponent(projet)}`,
    commande: ['process', 'show', '--json'],
    servi: (body) => {
      const lu = lireEtat(body, 'process');
      if (lu.etat !== 'ok') return lu;
      return {
        etat: 'ok',
        valeur: { skills: longueur(lu.valeur.skills), étapes: nombreEtapes(lu.valeur.skills) },
      };
    },
    attendu: (json) => ({
      skills: estObjet(json) ? longueur(json.skills) : Number.NaN,
      étapes: estObjet(json) ? nombreEtapes(json.skills) : Number.NaN,
    }),
  },
  {
    nom: 'now',
    chemin: (projet) => `/api/now/${encodeURIComponent(projet)}`,
    commande: ['now', '--json'],
    servi: (body) => {
      const lu = lireEtat(body, 'now');
      return lu.etat === 'ok'
        ? { etat: 'ok', valeur: { alertes: longueur(lu.valeur.alertes) } }
        : lu;
    },
    attendu: (json) => ({ alertes: estObjet(json) ? longueur(json.alertes) : Number.NaN }),
  },
];

const PAUSE_DEFAUT_MS = 500;
/** 60 × 0,5 s : la première lecture du plan d'un gros projet prend plusieurs secondes. */
const TENTATIVES_DEFAUT = 60;

const attendreVraiment = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const dansUnWorktree = (dossier: string): boolean => dossier.includes('/.claude/worktrees/');

/** Lit une route jusqu'à ce qu'elle ait fini de charger (le daemon répond tout de suite, puis relit la méthode). */
async function lireServi(
  route: Route,
  projet: string,
  entree: EntreeVerifier,
): Promise<Lecture<Compteurs>> {
  const tentatives = entree.tentatives ?? TENTATIVES_DEFAUT;
  const attendre = entree.attendre ?? attendreVraiment;
  for (let essai = 1; essai <= tentatives; essai++) {
    const { status, body } = await entree.lireRoute(route.chemin(projet));
    if (status !== 200)
      return { etat: 'echec', raison: `le daemon répond ${status} sur ${route.chemin(projet)}` };
    const lecture = route.servi(body, projet);
    if (lecture.etat !== 'loading') return lecture;
    if (essai < tentatives) await attendre(entree.pauseMs ?? PAUSE_DEFAUT_MS);
  }
  return { etat: 'echec', raison: 'la route est restée « en chargement »' };
}

/** La sortie JSON d'`ezk` ; un code non nul avec une sortie complète reste lisible (ex. `ezk now`). */
async function lireAttendu(
  route: Route,
  dossier: string,
  lancerEzk: LancerEzk,
): Promise<Lecture<Compteurs>> {
  const { code, stdout, stderr } = await lancerEzk(dossier, route.commande);
  if (stdout.trim() === '') {
    // La dernière ligne : ezk ouvre sa sortie d'erreur par un bandeau « Projet visé », l'erreur vient après.
    const detail = stderr.trim().split('\n').at(-1) ?? '';
    return {
      etat: 'echec',
      raison: `ezk ${route.commande.join(' ')} a échoué (code ${code}) : ${detail}`,
    };
  }
  try {
    return { etat: 'ok', valeur: route.attendu(JSON.parse(stdout)) };
  } catch {
    return { etat: 'echec', raison: `ezk ${route.commande.join(' ')} : sortie JSON illisible` };
  }
}

function comparer(
  projet: string,
  route: Route,
  servi: Lecture<Compteurs>,
  attendu: Lecture<Compteurs>,
): LigneVerifiee {
  const base = { projet, route: route.nom, chemin: route.chemin(projet), compteurs: [] };
  if (servi.etat !== 'ok')
    return { ...base, ok: false, raison: servi.etat === 'echec' ? servi.raison : 'en chargement' };
  if (attendu.etat !== 'ok')
    return {
      ...base,
      ok: false,
      raison: attendu.etat === 'echec' ? attendu.raison : 'en chargement',
    };
  const compteurs = Object.keys(attendu.valeur).map((nom) => ({
    nom,
    servi: servi.valeur[nom] ?? Number.NaN,
    attendu: attendu.valeur[nom] ?? Number.NaN,
  }));
  // Un compteur illisible (NaN) n'est jamais égal à rien : il compte comme écart.
  return { ...base, ok: compteurs.every((c) => c.servi === c.attendu), compteurs };
}

/** Les projets que le daemon connaît, avec le dossier qu'il lit pour chacun. */
async function lireProjets(lireRoute: LireRoute): Promise<ProjetLu[]> {
  const { status, body } = await lireRoute('/api/supervision/projects');
  if (status !== 200 || !Array.isArray(body)) {
    throw new Error(`le daemon répond ${status} sur /api/supervision/projects`);
  }
  return body.filter(estObjet).map((p) => {
    const dossier = String(p.projectRoot ?? '');
    return { id: String(p.id ?? ''), dossier, worktree: dansUnWorktree(dossier) };
  });
}

export async function verifierEcrans(entree: EntreeVerifier): Promise<Rapport> {
  const projets = await lireProjets(entree.lireRoute);
  if (projets.length === 0) {
    const ligne: LigneVerifiee = {
      projet: '—',
      route: '—',
      chemin: '/api/supervision/projects',
      ok: false,
      compteurs: [],
      raison: 'aucun projet connu du daemon : rien n’a été vérifié',
    };
    return { projets, lignes: [], ecarts: [ligne] };
  }
  const lignes: LigneVerifiee[] = [];
  for (const projet of projets) {
    for (const route of ROUTES) {
      const [servi, attendu] = await Promise.all([
        lireServi(route, projet.id, entree).catch(
          (e: unknown): Lecture<Compteurs> => ({
            etat: 'echec',
            raison: `lecture du daemon impossible : ${e instanceof Error ? e.message : String(e)}`,
          }),
        ),
        lireAttendu(route, projet.dossier, entree.lancerEzk),
      ]);
      lignes.push(comparer(projet.id, route, servi, attendu));
    }
  }
  return { projets, lignes, ecarts: lignes.filter((l) => !l.ok) };
}

/** Le rapport tel que le PO le lit : les dossiers lus, une ligne par couple (projet, route), le bilan. */
export function formaterRapport(rapport: Rapport): string[] {
  const sortie: string[] = [];
  for (const p of rapport.projets) {
    sortie.push(
      `dossier lu · ${p.id} → ${p.dossier}${p.worktree ? '  ⚠ worktree (pas le dossier principal)' : ''}`,
    );
  }
  for (const l of rapport.lignes) sortie.push(formaterLigne(l));
  for (const e of rapport.ecarts.filter((e) => !rapport.lignes.includes(e))) {
    sortie.push(`✗ ${e.projet} · ${e.route} (${e.chemin}) : ${e.raison ?? ''}`);
  }
  sortie.push(
    rapport.ecarts.length === 0
      ? `OK : ${rapport.lignes.length} contrôle(s), aucun écart.`
      : `ÉCART : ${rapport.ecarts.length} sur ${rapport.lignes.length} contrôle(s).`,
  );
  return sortie;
}

function formaterLigne(l: LigneVerifiee): string {
  const entete = `${l.ok ? '✓' : '✗'} ${l.projet} · ${l.route}`;
  if (l.raison !== undefined) return `${entete} (${l.chemin}) : ${l.raison}`;
  if (l.ok) return `${entete} : ${l.compteurs.map((c) => `${c.nom} ${c.servi}`).join(', ')}`;
  const ecarts = l.compteurs
    .filter((c) => c.servi !== c.attendu)
    .map((c) => `${c.nom} : servi ${c.servi}, attendu ${c.attendu}`);
  return `${entete} (${l.chemin}) : ${ecarts.join(' ; ')}`;
}
