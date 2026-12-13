/**
 * now-contract — le CONTRAT JSON de `ezk now --json`. PUR (ADR-0003).
 *
 * En clair : la cloche de mission control liste ce qui attend une décision du PO. La méthode la
 * publie, une alerte par élément, tirée de ce qu'elle publie déjà (le plan, les lots, la dernière
 * rétro). Mission control n'en déduit rien (ADR-086). Fiche 20261114131612944.
 *
 * Le format est décrit UNE fois, ici, en zod ; le schéma JSON rangé dans `contracts/now-show/` en est
 * tiré (`pnpm board:contract --write`). Même règle de version que `board-contract.ts` : `schema_version`
 * monte quand un champ disparaît ou change de sens, jamais pour un champ ajouté.
 *
 * Ce que la méthode ne sait pas encore calculer ne devient jamais un zéro : `non_mesure[]` le dit en mots.
 */
import { z } from 'zod';
import { blockedLibelle } from '../backlog/run-eligibility.js';
import type { BoardContract } from './board-contract.js';
import type { PromesseReleve } from './mesure-contract.js';
import type { NowSuggestion } from './now.js';
import type { RetroCapture } from './retro-capture.js';
import type { RetroDemande } from './retro-demandes.js';

export const NOW_SCHEMA_VERSION = 1;

export const ALERT_TYPES = [
  'fiche-bloquee',
  'idee-a-groomer',
  'proposition-retro',
  'question-session',
  'version-a-poser',
  'sprint-sans-retro',
  'retro-demandee',
  'promesse-ratee',
  'promesse-a-juger',
] as const;

/**
 * Les alertes que le PO peut fermer (`ezk now close`). Une demande de rétro n'en est pas : c'est un travail
 * en attente, pas un signal ; elle sort quand une rétro la joue.
 */
export const CLOSABLE_ALERT_TYPES = ALERT_TYPES.filter((type) => type !== 'retro-demandee');

export const isClosable = (type: string): boolean => (CLOSABLE_ALERT_TYPES as readonly string[]).includes(type);

/**
 * Les trois bornes de ce qui sonne, à UN endroit (fiche 20261129175151232, bornes du product-owner virtuel,
 * à confirmer par le PO). Sans elles, 63 propositions et 95 sprints sortiraient d'un coup.
 *
 * - Propositions : seules celles des captures datées de MOINS de ce nombre de jours avant la capture la
 *   plus récente sont annoncées ; les autres sont comptées dans `non_mesure`.
 * - Version : une alerte à partir de ce nombre de fiches livrées depuis la dernière étiquette.
 * - Sprints : seuls ceux clos STRICTEMENT après la capture la plus récente sont annoncés (`sprintsAnnonces`) :
 *   les anciennes captures ne nomment pas leurs sprints, on ne sait pas lesquels elles ont relus.
 */
export const PROPOSITION_FENETRE_JOURS = 14;
export const VERSION_SEUIL_FICHES = 5;

const AlerteSchema = z.strictObject({
  type: z.enum(ALERT_TYPES),
  id: z.string().describe('Identifiant de l’élément : id de fiche, version (`depuis-<étiquette>` pour les fiches livrées depuis la dernière), slug du sprint, ou `<capture>#<rang>` pour une proposition de rétro.'),
  titre: z.string(),
  raison: z.string().describe('Pourquoi l’élément alerte : le mot de `blocked:`, le genre de la proposition, l’état du lot.'),
  decision: z.string().describe('La décision attendue du PO, en français.'),
  fichier: z.string().describe("Le fichier source, relatif à la racine du projet ; '' si la source n'est pas un fichier."),
  date: z.string().describe("Date de l'élément (`AAAA-MM-JJ`) ; '' si la méthode ne la connaît pas."),
  sprints: z
    .array(z.string())
    .optional()
    .describe('Les sprints à relire, par le slug de leur compte rendu : seulement sur une alerte `retro-demandee`.'),
});

const SuiteSchema = z.strictObject({
  kind: z.enum(['suite', 'piste']),
  command: z.string(),
  reason: z.string(),
});

export const NowShowSchema = z.strictObject({
  schema_version: z.literal(NOW_SCHEMA_VERSION),
  alertes: z.array(AlerteSchema).describe('Une alerte par élément, jamais de regroupement.'),
  non_mesure: z
    .array(z.string())
    .describe('Ce que la méthode ne calcule pas encore, en mots. Un type listé ici n’a aucune alerte, ce n’est pas un zéro.'),
  suites: z.array(SuiteSchema).describe('Les suites de la boussole, comme la sortie texte de `ezk now`.'),
  fermees: z
    .strictObject({
      total: z
        .number()
        .int()
        .min(0)
        .describe('Alertes que le PO a fermées et que cette sortie ne republie pas : seules comptent les fermetures qui masquent une alerte encore publiable.'),
    })
    .describe('La trace des alertes masquées : une alerte fermée ne disparaît jamais sans qu’on le dise.'),
});

export type NowShow = z.infer<typeof NowShowSchema>;
export type NowAlert = NowShow['alertes'][number];

type Active = BoardContract['actives'][number];
type Lot = BoardContract['versions']['lots'][number];
type Coupe = BoardContract['versions']['prochaineCoupe'];
type Sprint = BoardContract['sprints'][number];

export interface NowShowInput {
  /** Fiches à faire du plan (`board show` : `actives`). */
  actives: readonly Pick<Active, 'id' | 'title' | 'status' | 'blocked' | 'enCours' | 'file'>[];
  /** Lots de version (`board show` : `versions.lots`). */
  lots: readonly Pick<Lot, 'version' | 'nom' | 'etat' | 'etiquette'>[];
  /** Date de création des fiches, par id, lue au bord ; absente = '' . */
  dates: ReadonlyMap<string, string>;
  /** Les captures de rétro lisibles (`board show` ne les publie pas : lues par `ezk retro captures`). */
  captures: readonly RetroCapture[];
  /** Les fichiers des captures dont l'en-tête est illisible : dits en mots, jamais ignorés. */
  capturesIllisibles?: readonly string[];
  /** Ce qui est livré depuis la dernière étiquette (`board show` : `versions.prochaineCoupe`). */
  coupe: Pick<Coupe, 'derniereEtiquette' | 'nombre'>;
  /** Les sprints publiés (`board show` : `sprints`), `retro` dit celui que nulle capture n'a relu. */
  sprints: readonly Pick<Sprint, 'slug' | 'numero' | 'but' | 'fichier' | 'jour' | 'retro'>[];
  /** Les rétros demandées et pas encore jouées, lues au bord (`io/retro-demandes-load.ts`) ; absentes = aucune. */
  demandes?: readonly RetroDemande[];
  /** Les suites de la boussole (`suggestNow`). */
  suites: readonly NowSuggestion[];
  /** Les alertes fermées par le PO (clés `alertKey`) : elles ne sont pas republiées. */
  fermees?: ReadonlySet<string>;
  /** Le fichier des fermetures quand il est illisible : dit en mots, aucune alerte n'est alors masquée. */
  fermeesIllisible?: string;
  /**
   * Les promesses du dernier relevé du mesureur (`ezk mesure show --json` : `promesses`), lues au bord.
   * `null` ou absent : aucun relevé, ce que `non_mesure` dit en mots (fiche 20261212140709314).
   */
  promesses?: readonly PromesseReleve[] | null;
  /** Le dernier relevé quand il est illisible : dit en mots, aucune alerte de promesse n'est publiée. */
  releveIllisible?: string;
}

/** La clé d'une alerte : son type et son identifiant (un même id peut servir à deux types). */
export const alertKey = (type: string, id: string): string => `${type}:${id}`;

const NON_MESURE = [
  'Questions posées par la méthode dans une session (`question-session`) : pas encore calculées, aucune alerte de ce type n’est publiée.',
  'Sprints sans rétro (`sprint-sans-retro`) : seuls ceux clos après la dernière rétro sont annoncés ; les plus anciens ne le sont pas, parce que les anciennes captures ne nomment pas leurs sprints.',
];

function ficheAlert(f: NowShowInput['actives'][number], dates: ReadonlyMap<string, string>): NowAlert | null {
  const date = dates.get(f.id) ?? '';
  if (f.blocked !== '') {
    const decision = blockedLibelle(f.blocked);
    return { type: 'fiche-bloquee', id: f.id, titre: f.title, raison: f.blocked, decision, fichier: f.file, date };
  }
  if (f.status === 'idea' && !f.enCours) {
    const raison = 'idée pas encore préparée';
    const decision = 'groomer la fiche jusqu’à ce qu’elle soit tirable';
    return { type: 'idee-a-groomer', id: f.id, titre: f.title, raison, decision, fichier: f.file, date };
  }
  return null;
}

function versionAlert(lot: NowShowInput['lots'][number]): NowAlert {
  return {
    type: 'version-a-poser',
    id: lot.version,
    titre: lot.nom === '' ? lot.version : lot.nom,
    raison: 'toutes les fiches du lot sont livrées, aucune étiquette posée',
    decision: `poser l’étiquette ${lot.version}`,
    fichier: lot.nom === '' ? '' : `features/versions/${lot.version}.md`,
    date: '',
  };
}

const DAY_MS = 86_400_000;
const daysBetween = (from: string, to: string): number => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS;

/** La date de la capture la plus récente, ou `null` sans capture lisible. */
const newestCaptureDate = (captures: readonly RetroCapture[]): string | null =>
  captures.reduce<string | null>((newest, c) => (newest === null || c.date > newest ? c.date : newest), null);

const pendingActions = (capture: RetroCapture) => capture.actions.flatMap((action, index) => (action.status === '⏳' ? [{ action, rank: index + 1 }] : []));

/**
 * Les propositions en attente, coupées en deux d'après `PROPOSITION_FENETRE_JOURS` : celles qu'on annonce,
 * et le NOMBRE des plus anciennes, que `non_mesure` dit. Les deux viennent de la même lecture.
 */
function retroAlerts(captures: readonly RetroCapture[]): { alerts: NowAlert[]; olderPending: number } {
  const newest = newestCaptureDate(captures);
  const alerts: NowAlert[] = [];
  let olderPending = 0;
  for (const capture of captures) {
    const recent = newest !== null && daysBetween(capture.date, newest) < PROPOSITION_FENETRE_JOURS;
    for (const { action, rank } of pendingActions(capture)) {
      if (!recent) {
        olderPending += 1;
        continue;
      }
      alerts.push({
        type: 'proposition-retro',
        id: `${capture.file}#${rank}`,
        titre: action.proposition,
        raison: `proposition de rétro (${action.kind}) en attente`,
        decision: 'accepter ou refuser la proposition',
        fichier: capture.file,
        date: capture.date,
      });
    }
  }
  return { alerts, olderPending };
}

/** Les sprints clos strictement après la capture la plus récente (tous, sans capture lisible), sans rétro et pas déjà demandés. */
function sprintAlerts(input: NowShowInput): NowAlert[] {
  const newest = newestCaptureDate(input.captures);
  const asked = new Set((input.demandes ?? []).flatMap((d) => d.slugs));
  return input.sprints
    .filter((s) => s.retro === null && !asked.has(s.slug) && (newest === null || s.jour > newest))
    .map((s) => ({
      type: 'sprint-sans-retro' as const,
      id: s.slug,
      titre: s.but === null ? `Sprint ${s.numero}` : `Sprint ${s.numero} : ${s.but}`,
      raison: 'sprint clos que nulle rétro n’a relu',
      decision: 'relire le sprint dans une rétro : /ezk-retro run',
      fichier: s.fichier,
      date: s.jour,
    }));
}

/** La valeur face au seuil, en mots : « 2 pour un maximum de 0 ». */
function valeurFaceAuSeuil(p: PromesseReleve): string {
  if (p.valeur === null || p.seuil === null) return 'promesse ratée';
  return 'max' in p.seuil ? `${p.valeur} pour un maximum de ${p.seuil.max}` : `${p.valeur} pour un minimum de ${p.seuil.min}`;
}

const JUGE_EN_MOTS = { po: 'le PO', agent: 'un agent', sonde: 'une sonde' } as const;

/**
 * Une alerte par promesse ratée ou à juger du dernier relevé (ADR-091, point 5). Elle sonne tant
 * qu'aucune capture de rétro n'est datée du jour du verdict ou d'après : la règle de `sprint-sans-retro`.
 */
function promesseAlerts(promesses: readonly PromesseReleve[], captures: readonly RetroCapture[]): NowAlert[] {
  const newest = newestCaptureDate(captures);
  return promesses.flatMap((p): NowAlert[] => {
    if (p.verdict !== 'ratee' && p.verdict !== 'a-juger') return [];
    const date = p.tombe_le ?? '';
    if (newest !== null && date !== '' && newest >= date) return [];
    const commun = { id: p.id, titre: p.mesure, fichier: p.capture, date };
    return p.verdict === 'ratee'
      ? [{ type: 'promesse-ratee', ...commun, raison: valeurFaceAuSeuil(p), decision: 'relire la promesse dans une rétro : retirer, ajuster ou outiller (/ezk-retro run)' }]
      : [
          {
            type: 'promesse-a-juger',
            ...commun,
            raison: `à juger par ${JUGE_EN_MOTS[p.juge]} : ${p.raison_juge ?? 'aucune sonde ne la mesure'}`,
            decision: 'juger la promesse dans une rétro : tenue ou ratée (/ezk-retro run)',
          },
        ];
  });
}

const SANS_RELEVE =
  'Promesses de rétro (`promesse-ratee`, `promesse-a-juger`) : aucun relevé du mesureur, aucune alerte de ces types n’est publiée. Un relevé se prend à la clôture de sprint, ou par `ezk mesure check --write`.';

/** « Version à poser » depuis la dernière étiquette : son id la porte, donc fermée elle reste fermée jusqu'à l'étiquette suivante. */
function coupeAlert({ derniereEtiquette, nombre }: NowShowInput['coupe']): NowAlert[] {
  if (derniereEtiquette === null || nombre === null || nombre < VERSION_SEUIL_FICHES) return [];
  return [
    {
      type: 'version-a-poser',
      id: `depuis-${derniereEtiquette}`,
      titre: `${nombre} fiches livrées depuis ${derniereEtiquette}`,
      raison: `${nombre} fiches livrées depuis la dernière étiquette, ${derniereEtiquette}`,
      decision: 'poser la prochaine étiquette de version',
      fichier: '',
      date: '',
    },
  ];
}

const olderPendingSentence = (n: number): string =>
  `${n} ${n === 1 ? 'proposition de rétro plus ancienne attend encore, non annoncée' : 'propositions de rétro plus anciennes attendent encore, non annoncées'} (capture datée de ${PROPOSITION_FENETRE_JOURS} jours ou plus avant la plus récente).`;

function demandeAlerts(demandes: readonly RetroDemande[]): NowAlert[] {
  return demandes.map((d) => ({
    type: 'retro-demandee' as const,
    id: d.id,
    titre: d.titre,
    raison: 'rétro demandée, en attente d’une session',
    decision: 'jouer la rétro dans une session : /ezk-retro run prend cette demande',
    fichier: '',
    date: d.date,
    sprints: [...d.slugs],
  }));
}

/** Compile le contrat. Même entrée, même sortie : l'ordre suit celui des entrées. */
export function buildNowShow(input: NowShowInput): NowShow {
  const fiches = input.actives.flatMap((f) => ficheAlert(f, input.dates) ?? []);
  const versions = input.lots.filter((l) => l.etat === 'a-clore' && l.etiquette === null).map(versionAlert);
  const closed = input.fermees ?? new Set<string>();
  const retro = retroAlerts(input.captures);
  const published = [
    ...fiches,
    ...retro.alerts,
    ...demandeAlerts(input.demandes ?? []),
    ...sprintAlerts(input),
    ...(input.releveIllisible === undefined ? promesseAlerts(input.promesses ?? [], input.captures) : []),
    ...versions,
    ...coupeAlert(input.coupe),
  ];
  // Une demande de rétro ne se ferme pas : elle sort d'elle-même quand une rétro la joue. La masquer ici
  // laisserait une demande en attente que plus rien ne montre.
  const alertes = published.filter((a) => !isClosable(a.type) || !closed.has(alertKey(a.type, a.id)));
  return {
    schema_version: NOW_SCHEMA_VERSION,
    alertes,
    fermees: { total: published.length - alertes.length },
    non_mesure: [
      ...NON_MESURE,
      ...(retro.olderPending === 0 ? [] : [olderPendingSentence(retro.olderPending)]),
      ...(input.releveIllisible !== undefined
        ? [`Promesses de rétro (\`promesse-ratee\`, \`promesse-a-juger\`) : le relevé ${input.releveIllisible} est illisible, aucune alerte de ces types n’est publiée.`]
        : input.promesses == null
          ? [SANS_RELEVE]
          : []),
      ...(input.fermeesIllisible === undefined
        ? []
        : [`Alertes fermées : le fichier ${input.fermeesIllisible} est illisible, aucune alerte n’est masquée.`]),
      ...(input.capturesIllisibles ?? []).map(
        (file) => `Propositions de rétro (\`proposition-retro\`) : la capture ${file} est illisible, ses propositions ne sont pas publiées.`,
      ),
    ],
    suites: input.suites.map((s) => ({ kind: s.kind, command: s.command, reason: s.reason })),
  };
}
