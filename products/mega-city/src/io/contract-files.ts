/**
 * contract-files — les schémas et les exemples rangés pour les consommateurs des contrats JSON de la
 * méthode (ADR-086) : `ezk board show --json` (fiche 20261029112813308), `ezk backlog show --json`
 * (fiche 20261031160441267) et `ezk config show --json`.
 *
 * Tous GÉNÉRÉS, jamais écrits à la main (`pnpm board:contract --write`) :
 *   contracts/board-show/v1/schema.json, example.json
 *   contracts/backlog-show/v1/schema.json, example.json            ← la liste, sans id
 *   contracts/backlog-show/v1/fiche.schema.json, fiche.example.json ← une fiche, avec son id
 *   contracts/config-show/v2/schema.json, example.json             ← la config résolue du projet
 *   contracts/board-process/v1/schema.json, example.json           ← chaque fiche sur son étape
 *   contracts/board-maps/v1/schema.json, example.json              ← les documents de la méthode
 *   contracts/process-show/v1/schema.json, example.json            ← les étapes fines de chaque skill
 *   contracts/graph-check/v1/schema.json, example.json             ← le graphe de la méthode, briques et liens
 *   contracts/now-show/v1/schema.json, example.json                ← les alertes de la cloche (`ezk now --json`)
 *   contracts/glossaire/v1/schema.json, example.json               ← le glossaire de la méthode (`ezk glossaire show --json`)
 *   contracts/dor-show/v1/schema.json, example.json                ← la « prête » : socle, ajouts du projet, seuil (`ezk dor show --json`)
 *   contracts/sprint-show/v1/schema.json, example.json             ← un compte rendu de sprint en champs (`ezk sprint show <slug> --json`)
 *   contracts/mesure-show/v1/schema.json, example.json             ← le dernier relevé des promesses de rétro (`ezk mesure show --json`)
 * Chaque schéma est tiré du schéma zod ; chaque exemple est la sortie de la commande sur la fixture.
 * L'exemple de `ezk process show --json` porte les VRAIES étapes de `method/etapes.yml` (la fixture ne
 * donne que les réglages) : une étape ajoutée au fichier demande de régénérer l'exemple.
 *
 * La fixture est un faux projet : une fiche par cas que mission control lisait mal (enquête du
 * 2026-10-30), plus une parkée, une fiche sans version, un gel de version, deux pouces de revue, et
 * des corps de fiche qui exercent le découpage en sections (bloc de code, « en clair » en ligne, CRLF).
 * Un consommateur teste son affichage sur les exemples, sans lancer `ezk`.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { BOARD_SCHEMA_VERSION, BoardContractSchema } from '../core/board-contract.js';
import { CONFIG_SCHEMA_VERSION, ConfigShowSchema } from '../core/config-contract.js';
import { MAPS_SCHEMA_VERSION, MapsContractSchema } from '../core/maps-contract.js';
import { PROCESS_SCHEMA_VERSION, ProcessContractSchema } from '../core/process-contract.js';
import { PROCESS_SHOW_SCHEMA_VERSION, ProcessShowSchema } from '../core/process-show.js';
import { GRAPH_CHECK_SCHEMA_VERSION, GraphCheckSchema } from '../core/graph-check.js';
import { DOR_SHOW_SCHEMA_VERSION, DorShowSchema } from '../core/dor-show.js';
import { GLOSSAIRE_SCHEMA_VERSION, GlossaireShowSchema, buildGlossaireShow, validateGlossaire } from '../core/glossaire.js';
import { MESURE_SHOW_SCHEMA_VERSION, MesureShowSchema, type Releve } from '../core/mesure-contract.js';
import { NOW_SCHEMA_VERSION, NowShowSchema } from '../core/now-contract.js';
import { SPRINT_SHOW_SCHEMA_VERSION, SprintShowSchema } from '../core/sprint-show-contract.js';
import { BACKLOG_SCHEMA_VERSION, BacklogShowFicheSchema, BacklogShowListeSchema } from '../core/fiche-detail.js';
import { REVIEWS_DIR } from '../core/revue.js';
import { CONTRACT_URI, type ReviewPack } from '../review/contract.js';
import { render } from '../review/render.js';
import { RECIPES_SCHEMA_VERSION, RecipesContractSchema, discover, recipesContract } from '../core/recipe-discovery.js';
import { RecipeShowSchema, recipeShow } from '../core/recipe-show.js';
import { backlogShowFiche, backlogShowListe } from './backlog-show.js';
import { boardProcessData } from './board-process.js';
import { boardShowData } from './board-show.js';
import { configShowData } from './config-show.js';
import { dorShowData } from './dor-command.js';
import { graphCheckExample } from './graph-check.js';
import { MESURES_DIR, mesureShowData, texteDeReleve } from './mesure-releves.js';
import { methodMapsData } from './method-maps.js';
import { nowShowData } from './now-show.js';
import { processShowData } from './process-show.js';
import { sprintShowData } from './sprint-show.js';

/** Les fichiers rangés, chemins relatifs à `products/mega-city`. */
const BOARD_DIR = `contracts/board-show/v${BOARD_SCHEMA_VERSION}`;
export const BOARD_SCHEMA_FILE = `${BOARD_DIR}/schema.json`;
export const BOARD_EXAMPLE_FILE = `${BOARD_DIR}/example.json`;
const BACKLOG_DIR = `contracts/backlog-show/v${BACKLOG_SCHEMA_VERSION}`;
export const BACKLOG_SCHEMA_FILE = `${BACKLOG_DIR}/schema.json`;
export const BACKLOG_EXAMPLE_FILE = `${BACKLOG_DIR}/example.json`;
export const BACKLOG_FICHE_SCHEMA_FILE = `${BACKLOG_DIR}/fiche.schema.json`;
export const BACKLOG_FICHE_EXAMPLE_FILE = `${BACKLOG_DIR}/fiche.example.json`;
const CONFIG_DIR = `contracts/config-show/v${CONFIG_SCHEMA_VERSION}`;
export const CONFIG_SCHEMA_FILE = `${CONFIG_DIR}/schema.json`;
export const CONFIG_EXAMPLE_FILE = `${CONFIG_DIR}/example.json`;
const PROCESS_DIR = `contracts/board-process/v${PROCESS_SCHEMA_VERSION}`;
export const PROCESS_SCHEMA_FILE = `${PROCESS_DIR}/schema.json`;
export const PROCESS_EXAMPLE_FILE = `${PROCESS_DIR}/example.json`;
const MAPS_DIR = `contracts/board-maps/v${MAPS_SCHEMA_VERSION}`;
export const MAPS_SCHEMA_FILE = `${MAPS_DIR}/schema.json`;
export const MAPS_EXAMPLE_FILE = `${MAPS_DIR}/example.json`;
const RECIPES_DIR = `contracts/recipes/v${RECIPES_SCHEMA_VERSION}`;
export const RECIPES_SCHEMA_FILE = `${RECIPES_DIR}/schema.json`;
export const RECIPES_EXAMPLE_FILE = `${RECIPES_DIR}/example.json`;
export const RECIPE_SHOW_SCHEMA_FILE = `${RECIPES_DIR}/show.schema.json`;
export const RECIPE_SHOW_EXAMPLE_FILE = `${RECIPES_DIR}/show.example.json`;
const PROCESS_SHOW_DIR = `contracts/process-show/v${PROCESS_SHOW_SCHEMA_VERSION}`;
export const PROCESS_SHOW_SCHEMA_FILE = `${PROCESS_SHOW_DIR}/schema.json`;
export const PROCESS_SHOW_EXAMPLE_FILE = `${PROCESS_SHOW_DIR}/example.json`;
const GRAPH_CHECK_DIR = `contracts/graph-check/v${GRAPH_CHECK_SCHEMA_VERSION}`;
export const GRAPH_CHECK_SCHEMA_FILE = `${GRAPH_CHECK_DIR}/schema.json`;
export const GRAPH_CHECK_EXAMPLE_FILE = `${GRAPH_CHECK_DIR}/example.json`;
const NOW_DIR = `contracts/now-show/v${NOW_SCHEMA_VERSION}`;
export const NOW_SCHEMA_FILE = `${NOW_DIR}/schema.json`;
export const NOW_EXAMPLE_FILE = `${NOW_DIR}/example.json`;
const GLOSSAIRE_DIR = `contracts/glossaire/v${GLOSSAIRE_SCHEMA_VERSION}`;
export const GLOSSAIRE_SCHEMA_FILE = `${GLOSSAIRE_DIR}/schema.json`;
export const GLOSSAIRE_EXAMPLE_FILE = `${GLOSSAIRE_DIR}/example.json`;
const DOR_SHOW_DIR = `contracts/dor-show/v${DOR_SHOW_SCHEMA_VERSION}`;
export const DOR_SHOW_SCHEMA_FILE = `${DOR_SHOW_DIR}/schema.json`;
export const DOR_SHOW_EXAMPLE_FILE = `${DOR_SHOW_DIR}/example.json`;
const SPRINT_SHOW_DIR =`contracts/sprint-show/v${SPRINT_SHOW_SCHEMA_VERSION}`;
export const SPRINT_SHOW_SCHEMA_FILE = `${SPRINT_SHOW_DIR}/schema.json`;
export const SPRINT_SHOW_EXAMPLE_FILE = `${SPRINT_SHOW_DIR}/example.json`;
const MESURE_SHOW_DIR = `contracts/mesure-show/v${MESURE_SHOW_SCHEMA_VERSION}`;
export const MESURE_SHOW_SCHEMA_FILE = `${MESURE_SHOW_DIR}/schema.json`;
export const MESURE_SHOW_EXAMPLE_FILE = `${MESURE_SHOW_DIR}/example.json`;
/** Le sprint de la fixture qui sert d'exemple à `ezk sprint show <slug> --json` : daté, avec son JSON rangé. */
export const FIXTURE_SPRINT = 'second';

/**
 * L'exemple de `ezk glossaire show --json` part de trois termes écrits ici, pas de `method/glossaire.yml` :
 * un exemple ne doit pas changer à chaque mot ajouté. Un mot avec son équivalent Scrum et des renvois, un
 * mot à traduire avec son conseil, un mot sans équivalent.
 */
const GLOSSAIRE_FIXTURE = {
  termes: [
    {
      terme: 'Sprint',
      en_clair: "Une période de travail courte où l'équipe construit un lot de fiches, puis le scelle.",
      ou_il_joue: 'écran Sprint',
      verdict: 'garder',
      scrum: 'Sprint',
      renvois: ['Lot'],
    },
    {
      terme: 'Lot',
      en_clair: "L'ensemble des fiches qu'un sprint s'engage à livrer.",
      ou_il_joue: 'écran Sprint',
      verdict: 'garder',
      scrum: 'Sprint Backlog',
      renvois: ['Sprint'],
    },
    {
      terme: 'Gate',
      en_clair: 'Un point de contrôle bloquant, comme les tests avant une fusion.',
      ou_il_joue: 'écran Process',
      verdict: 'traduire',
      conseil: 'dire « point de contrôle » ou « jalon » face au PO.',
    },
  ],
};

/**
 * Les exemples de `ezk recipes --json` et `ezk recipes show --json` partent d'entrées écrites ici, pas de
 * `recipes/` : un exemple ne doit pas changer à chaque recette ajoutée. Une recette complète avec son
 * corps, un brouillon, une recette de projet ; les chemins sont ceux d'un poste imaginaire.
 */
const RECIPES_FIXTURE = {
  methodEntries: [
    {
      dir: 'recipes/lanceur-dev-universel.md',
      recipeMd: [
        '---',
        'id: "20261001004228784"',
        "title: Lancer l'app de n'importe quelle branche",
        "makes: Une commande unique qui lance l'app de la branche voulue",
        'source: tools/launcher',
        'composes: [dns-ionos-mcp]',
        'status: draft',
        'home: central',
        'created: 2026-10-01',
        'updated: 2026-10-02',
        '---',
        '',
        '## En clair',
        '',
        'Une seule commande lance la branche voulue.',
        '',
        '## Les étapes (playbook)',
        '',
        '1. Choisir la branche.',
        '2. Lancer la commande.',
        '',
      ].join('\n'),
    },
    {
      dir: 'recipes/page-attente.md',
      recipeMd: '---\nid: "20260830104013705"\ntitle: Mailing list sur une page d\'attente\nmakes: Une page d\'attente qui collecte des emails\n---\n',
    },
  ],
  projectEntries: [
    {
      dir: 'apps/outil',
      recipeMd:
        '---\nid: "20261018110931402"\ntitle: Harnais de validation\nmakes: Une procédure de validation rejouable\nsource: apps/outil\nstatus: ready\n---\n',
    },
  ],
};
const RECIPES_FIXTURE_SCOPE = { projectRoot: '/home/exemple/projet', methodRoot: '/home/exemple/methode', home: '/home/exemple' };

const recipesExample = () =>
  recipesContract(
    {
      methodRecipes: discover(RECIPES_FIXTURE.methodEntries),
      projectRecipes: discover(RECIPES_FIXTURE.projectEntries),
    },
    RECIPES_FIXTURE_SCOPE,
  );

const recipeShowExample = () => {
  const show = recipeShow('20261001004228784', RECIPES_FIXTURE, RECIPES_FIXTURE_SCOPE);
  if (show === null) throw new Error("L'exemple de `recipes show` : la recette de la fixture a disparu.");
  return show;
};

/**
 * La config de la fixture : chaque portée réglée au moins une fois (GitHub granulaire, intégration,
 * gate coupée, tier de projet, repli d'agent), plus un tier mal saisi qui sort en erreur.
 */
const FIXTURE_CONFIG = [
  'github:',
  '  pr: true',
  '  ci: false',
  '  codex-review: false',
  'integration: push-ff',
  'release:',
  '  gate: off',
  '  tests: pnpm test',
  'modeles:',
  '  low:',
  '    model: haiku',
  'roles:',
  '  ezk-dev: high',
  '  ezk-steward: enorme',
  'agents:',
  '  ezk-qa:',
  '    model: haiku',
  '',
].join('\n');

/** Le fichier de passes de la fixture : une passe du projet, qui s'ajoute au socle. */
const FIXTURE_RELEASE_PASSES = [
  'passes:',
  '  - id: audit-dependances',
  '    title: Audit des dépendances — aucune faille connue',
  '    command: pnpm audit --prod',
  '',
].join('\n');

/** Le manifeste de « prête » de la fixture : un critère ajouté, avec sa liste à balayer, et un seuil de lot. */
const FIXTURE_DOR = [
  'slots:',
  '  - id: surfaces',
  '    heading: Surfaces impactées',
  '    ask: "Pour chaque surface : cette fiche la touche-t-elle ? oui, non, ou comment."',
  '    items: [doc, site, README]',
  'health:',
  '  min-ready: 2',
  '',
].join('\n');

/** La fiche de la fixture qui a une branche de travail ouverte. */
export const FIXTURE_EN_COURS = '20990101000000001';
/** La fiche de la fixture au corps complet, qui sert d'exemple à `ezk backlog show <id> --json`. */
export const FIXTURE_DETAIL = '20990101000000002';
/** La fiche de la fixture écrite avec des fins de ligne CRLF. */
export const FIXTURE_CRLF = '20990101000000008';

const DEFAULT_BODY = '## En clair\n\nFiche de fixture.\n';

/** Un corps qui exerce le découpage en sections : bloc de code, critère sur deux lignes. */
const DETAIL_BODY = [
  '## En clair',
  '',
  'Le tour guidé suit les clics.',
  '',
  '## Contexte / Problème',
  '',
  'Avant le bloc.',
  '',
  '```sh',
  '## installe',
  'echo hi',
  '```',
  '',
  'Après le bloc.',
  '',
  '## Critères d’acceptation',
  '',
  '- [x] Le premier critère est fait',
  '- [ ] Le second critère tient',
  '      sur deux lignes',
  '',
  '## Comment vérifier',
  '',
  '```bash',
  'pnpm test',
  '```',
  '',
].join('\n');

interface FixtureFiche {
  file: string;
  frontMatter: string;
  /** Le corps ; `DEFAULT_BODY` si absent. */
  body?: string;
  /** Écrire la fiche avec des fins de ligne CRLF. */
  crlf?: boolean;
}

/** La date du commit étiqueté `v0.9.0` : fixe, pour que l'exemple rangé ne bouge pas d'un jour à l'autre. */
const FIXTURE_TAG_DATE = '2026-10-01T10:00:00+02:00';

/** Le dernier verdict de `ezk release` de la fixture : un NO-GO, avec une passe sautée. */
const FIXTURE_RELEASE_VERDICT = {
  version: 'v0.9.0',
  verdict: 'NO-GO',
  passes: [
    { id: 'dod-mecanique', title: 'DoD mécanique', command: 'true', go: true },
    { id: 'chasse-aux-bugs', title: 'Chasse aux bugs', command: 'false', go: false, detail: 'aucun verdict posé' },
    { id: 'tests', title: 'Tests du projet', command: '', go: true, skipped: true },
  ],
  at: '2026-11-16T10:00:00.000Z',
};

/** Le pack de revue de la fiche au corps complet : un NO-GO jugé par `ezk-reviewer`. */
const FIXTURE_REVIEW_PACK: ReviewPack = {
  frontMatter: {
    schema: CONTRACT_URI,
    fiche: FIXTURE_DETAIL,
    branch: `feat/${FIXTURE_DETAIL}-deux-points`,
    product: 'fixture',
    method: { name: 'ezk-sprint', version: 'fixture' },
    status: 'changes-requested',
    verdict: 'NO-GO',
    relecteur: 'ezk-reviewer',
    date: '2026-11-20',
    criteres: [
      { n: 1, prouve: true, preuve: 'le premier critère est rejoué' },
      { n: 2, prouve: false, preuve: 'le second critère ne tient pas sur deux lignes' },
    ],
    created: '2026-11-20',
  },
  sections: {
    resume: 'Fixture.',
    rendus: [],
    matriceValidation: 'N.A.',
    aTester: 'N.A.',
    provisioning: 'N.A.',
  },
};

/** Un pack d'avant le verdict structuré (`method-review@0.1`) : un `status`, aucun verdict. */
const FIXTURE_REVIEW_PACK_V01 = [
  '---',
  'schema: method-review@0.1',
  `fiche: "${FIXTURE_EN_COURS}"`,
  'status: approved',
  'created: "2026-10-01"',
  '---',
  '# Review — fixture',
  '',
].join('\n');

const FIXTURE_FICHES: readonly FixtureFiche[] = [
  { file: 'features/20990101000000001_en-cours.md', frontMatter: 'id: "20990101000000001"\ntitle: En cours\npriority: P1\nstatus: ready\nversion: v1.0.0' },
  { file: 'features/20990101000000002_deux-points.md', frontMatter: 'id: "20990101000000002"\ntitle: Tour Driver.js : tracking\npriority: P2\nstatus: idea\nversion: v2.0.0', body: DETAIL_BODY },
  { file: 'features/20990101000000003_bloquee.md', frontMatter: 'id: "20990101000000003"\ntitle: Bloquée\npriority: P1\nstatus: ready\nblocked: panel\nversion: v1.0.0\ncreated: 2026-11-01' },
  { file: 'features/done/20990101000000004_remplacee.md', frontMatter: 'id: "20990101000000004"\ntitle: Remplacée\npriority: P2\nstatus: superseded\nversion: v1.0.0' },
  { file: 'features/20990101000000005_version-mal-ecrite.md', frontMatter: 'id: "20990101000000005"\ntitle: Version mal écrite\npriority: P3\nstatus: idea\nversion: V1.1', body: '**En clair.** La version est mal écrite.\n\n## Notes\n\nRien.\n' },
  { file: 'features/done/20990101000000006_livree.md', frontMatter: 'id: "20990101000000006"\ntitle: Livrée\npriority: P2\nstatus: shipped\nversion: v1.0.0\nmilestone: board' },
  { file: 'features/done/20990101000000009_lot-a-clore.md', frontMatter: 'id: "20990101000000009"\ntitle: Lot à clore\npriority: P2\nstatus: shipped\nversion: v1.5.0' },
  { file: 'features/20990101000000007_parkee.md', frontMatter: 'id: "20990101000000007"\ntitle: Parkée\npriority: P3\nstatus: idea\nmilestone: parked' },
  { file: 'features/20990101000000008_sans-version.md', frontMatter: 'id: "20990101000000008"\ntitle: Sans version\npriority: P2\nstatus: idea\nmilestone: board\nlabels: [contrat]', crlf: true },
];

/**
 * Le relevé de la fixture (fiche 20261212140709207) : une promesse par verdict, pour que l'exemple de
 * `ezk mesure show --json` les montre tous les six. Écrit tel quel dans `docs/mesures/`.
 */
const FIXTURE_CAPTURE = 'docs/captures/2026-12-09-retro-exemple.md';
const FIXTURE_PROMESSE_BASE = {
  capture: FIXTURE_CAPTURE,
  proposition: 'Le compte rendu sort formaté',
  mesure: 'Sur les 5 prochaines clôtures, 0 lint rouge.',
  metrique: 'formatage-json-compte-rendu',
  seuil: { max: 0 },
  fenetre: { n: 5, horloge: 'clotures' as const, ecoule: 2 },
  depart: { livraison: '20261209213344236' },
  depart_date: '2026-12-10',
  juge: 'sonde' as const,
  raison_juge: null,
  verdict: 'en-cours' as const,
  valeur: 0,
  preuves: [] as string[],
  sans_donnee: null,
  tombe_le: null,
};
export const FIXTURE_RELEVE: Releve = {
  schema_version: MESURE_SHOW_SCHEMA_VERSION,
  releve: { date: '2026-12-12T15:04:05+01:00', contexte: 'cloture' },
  promesses: [
    { ...FIXTURE_PROMESSE_BASE, id: `${FIXTURE_CAPTURE}#1`, rang: 1, verdict: 'pas-commencee', fenetre: { n: 5, horloge: 'clotures', ecoule: null }, depart_date: null, valeur: null },
    { ...FIXTURE_PROMESSE_BASE, id: `${FIXTURE_CAPTURE}#2`, rang: 2, proposition: 'Les revues se rangent sous leur numéro', metrique: 'revue-dans-mauvais-dossier', verdict: 'en-cours' },
    { ...FIXTURE_PROMESSE_BASE, id: `${FIXTURE_CAPTURE}#3`, rang: 3, proposition: 'Le portier retient le passage outre', depart: 'decision', depart_date: '2026-12-10', fenetre: { n: 5, horloge: 'jours', ecoule: 5 }, verdict: 'tenue', tombe_le: '2026-12-15' },
    { ...FIXTURE_PROMESSE_BASE, id: `${FIXTURE_CAPTURE}#4`, rang: 4, proposition: 'Plus de faux échec au rangement', verdict: 'ratee', valeur: 2, preuves: ['1ba78c14', '7b3ea961'], tombe_le: '2026-12-12' },
    { ...FIXTURE_PROMESSE_BASE, id: `${FIXTURE_CAPTURE}#5`, rang: 5, proposition: 'Une métrique qui manque', metrique: 'metrique-retiree', verdict: 'sans-donnee', valeur: null, sans_donnee: 'la métrique « metrique-retiree » manque au catalogue' },
    {
      ...FIXTURE_PROMESSE_BASE,
      id: `${FIXTURE_CAPTURE}#6`,
      rang: 6,
      proposition: 'La page se lit sans aide',
      metrique: null,
      seuil: null,
      depart: 'decision',
      depart_date: '2026-12-10',
      fenetre: { n: 30, horloge: 'jours', ecoule: 30 },
      juge: 'po',
      raison_juge: 'Seul le PO voit si la page est claire.',
      verdict: 'a-juger',
      valeur: null,
      tombe_le: '2026-12-12',
    },
  ],
  metriques: [
    {
      id: 'formatage-json-compte-rendu',
      en_clair: 'Les commits qui reformatent un compte rendu de sprint JSON après coup.',
      sonde: 'git',
      couche: 'methode',
      fichier: 'products/mega-city/metrics/formatage-json-compte-rendu.yml',
      promesses: [`${FIXTURE_CAPTURE}#1`, `${FIXTURE_CAPTURE}#4`],
      fenetre: { depuis: '2026-12-10', jusqu_a: '2026-12-12' },
      valeur: 2,
      preuves: ['1ba78c14', '7b3ea961'],
      sans_donnee: null,
    },
    {
      id: 'revue-dans-mauvais-dossier',
      en_clair: 'Les revues rangées sous un chemin au lieu du numéro de leur fiche.',
      sonde: 'fichiers',
      couche: 'methode',
      fichier: 'products/mega-city/metrics/revue-dans-mauvais-dossier.yml',
      promesses: [`${FIXTURE_CAPTURE}#2`],
      fenetre: { depuis: null, jusqu_a: '2026-12-12' },
      valeur: null,
      preuves: [],
      sans_donnee: 'pas un dépôt git',
    },
  ],
  a_outiller: [{ id: `${FIXTURE_CAPTURE}#7`, capture: FIXTURE_CAPTURE, rang: 7, proposition: 'Une branche de session gardée', mesure: 'Sur les 5 prochains runs, 0 branche recréée à la main.' }],
  captures_illisibles: [{ capture: 'docs/captures/2026-11-01-retro-cassee.md', raison: 'l’en-tête de la capture ne respecte pas le format : lance `ezk retro captures --check` pour le détail' }],
};

/**
 * Construit la fixture dans un dossier jetable : fiches, pouces de revue, un dépôt git, une branche
 * de travail pour la fiche « en cours » (ADR-0077) et un gel `freeze/v2.0.0`. Rend son chemin ; à
 * effacer par l'appelant (`rmSync(root, { recursive: true, force: true })`).
 */
export function makeContractFixture(): string {
  const root = mkdtempSync(join(tmpdir(), 'contract-fixture-'));
  const write = (file: string, text: string): void => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  for (const f of FIXTURE_FICHES) {
    const text = `---\n${f.frontMatter}\n---\n\n${f.body ?? DEFAULT_BODY}`;
    write(f.file, f.crlf ? text.replace(/\n/g, '\r\n') : text);
  }
  write('features/reviews/verdicts/20990101000000002.json', '{\n  "verdict": "up",\n  "date": "2026-11-01"\n}\n');
  write('features/reviews/verdicts/20990101000000003.json', '{ illisible\n');
  write(`${MESURES_DIR}/2026-12-12-150405-cloture.json`, texteDeReleve(FIXTURE_RELEVE));
  write('.vectorz/config.yml', FIXTURE_CONFIG);
  write('.vectorz/release-passes.yml', FIXTURE_RELEASE_PASSES);
  write('.vectorz/dor.yml', FIXTURE_DOR);
  // La revue adverse (fiche 20261114131615719) : un NO-GO au contrat 0.2 pour la fiche au corps complet,
  // un pack 0.1 (sans verdict) pour la fiche « en cours » ; les autres fiches n'ont pas de revue.
  write(`${REVIEWS_DIR}/${FIXTURE_DETAIL}-deux-points/REVIEW.md`, render(FIXTURE_REVIEW_PACK));
  write(`${REVIEWS_DIR}/${FIXTURE_EN_COURS}-en-cours/REVIEW.md`, FIXTURE_REVIEW_PACK_V01);
  // Ce que la méthode a mené (fiche 20261102104443762) : 2 comptes rendus, 1 rétro, et un intrus par dossier.
  // La déclaration d'un objectif (ADR-0088 §7) : son nom en clair. `parked` n'en a pas.
  write('features/milestones/board.md', '---\nmilestone: board\nnom: Le board dit vrai\ncreated: 2026-11-17\n---\n');
  // La déclaration d'une version (ADR-0088 §7) et le dernier verdict de la gate (fiche 20261114131612759).
  write('features/versions/v1.0.0.md', '---\nversion: v1.0.0\nnom: Le socle\n---\n');
  write('.vectorz/release/v0.9.0.json', `${JSON.stringify(FIXTURE_RELEASE_VERDICT, null, 2)}\n`);
  // La fiche livrée 20990101000000006 est citée par les deux lots scellés : le plus récent fait foi.
  write(
    'docs/sprints/2026-10-30-sprint-premier.md',
    '# Rapport de sprint — premier\n\n## Lot scellé\n\n- `20990101000000006` — Livrée — **livrée**\n',
  );
  write(
    'docs/sprints/2026-10-31-sprint-second.md',
    [
      '# Rapport de sprint — second',
      '',
      '## En-tête',
      '',
      '- **Numéro** : 2',
      '- **But** : Publier le second sprint avec son numéro continu',
      '- **Branche** : main',
      '',
      '## Lot scellé',
      '',
      '- `20990101000000001` — Une fiche livrée (PR local (abc1234)) — **livrée**',
      '- `20990101000000006` — Livrée — **livrée**',
      '- `20990101000000002` — Une fiche reportée — **reportée**',
      '',
      '## Détail',
      '',
      '- **Fenêtre** : 2026-10-31T09:00:00.000Z → 2026-10-31T09:42:00.000Z',
      '- **Durée** : 2520000 ms',
      '- **Tokens** : entrée 10 / sortie 20 / cache lu 30 / cache créé 40 / total 100 (grain `sprint`)',
      '- **Fiches livrées** (2) : 20990101000000001, 20990101000000006',
      '- **Blocages** (0)',
      '',
    ].join('\n'),
  );
  // Son JSON, rangé à côté par `close` : la même source pour `board show` et `sprint show`.
  write(
    'docs/sprints/2026-10-31-sprint-second.json',
    `${JSON.stringify(
      {
        schema: 'sprint-report@0.1',
        sprint: { slug: 'second', numero: 2, but: 'Publier le second sprint avec son numéro continu', branche: 'main' },
        generatedAt: '2026-10-31T09:45:00.000Z',
        window: { startTs: '2026-10-31T09:00:00.000Z', endTs: '2026-10-31T09:42:00.000Z' },
        duration: { ms: 2520000, grain: 'sprint' },
        tokens: { grain: 'sprint', inputTokens: 10, outputTokens: 20, cacheRead: 30, cacheCreation: 40, totalTokens: 100 },
        kpi: { blockages: { count: 0 } },
        lot: {
          entries: [
            { id: '20990101000000001', result: 'shipped', title: 'Une fiche livrée' },
            { id: '20990101000000006', result: 'shipped', title: 'Livrée' },
            { id: '20990101000000002', result: 'reported', title: 'Une fiche reportée' },
          ],
        },
      },
      null,
      2,
    )}\n`,
  );
  write('docs/sprints/notes.md', '# Notes libres, pas un compte rendu\n');
  // Une rétro lisible : une proposition décidée, une en attente (la cloche ne publie que celle-ci).
  write(
    'docs/captures/2026-10-31-retro-premiere.md',
    [
      '---',
      'type: retro',
      'date: 2026-10-31',
      'theme: Le premier sprint',
      'scope: Le premier sprint',
      'sprints: [premier]',
      'actions:',
      '  - proposition: Relire les sorties avant de livrer',
      '    kind: action',
      '    status: ✅',
      '    decision: Adopté',
      '    date: 2026-11-01',
      '  - proposition: Nommer chaque lancement',
      '    kind: action',
      '    status: ⏳',
      '---',
      '',
      '# Rétro',
      '',
    ].join('\n'),
  );
  write('docs/captures/2026-10-31-panel-board.md', '# Panel, pas une rétro\n');
  // Les sessions closes (fiche 20261102123552182) : 2 récits, et le README du dossier, qui n'en est pas un.
  write('docs/sessions/README.md', '# Les récits de session\n');
  write('docs/sessions/2026-10-30-premiere-session.md', 'fiches: 20990101000000001\n\n# Première session\n\nLivré en PR #12.\n');
  // La seconde porte l'en-tête structuré (fiche 20261114131614243) ; la première, ancienne, reste en mode dégradé.
  write(
    'docs/sessions/2026-10-31-seconde-session.md',
    [
      '---',
      'fiches:',
      'branche: feat/seconde',
      'debut: 2026-10-30',
      'fin: 2026-10-31',
      'sprints: [2]',
      'comptesRendus: [docs/sprints/2026-10-31-sprint-second.md]',
      '---',
      '# Seconde session',
      '',
      'Rien de livré.',
      '',
    ].join('\n'),
  );
  // Les documents de la méthode (fiche 20261102123552184) : une page à données, un schéma SVG et un
  // dossier sans document (ignoré).
  write('diagrams/methode-mega-city/carte-interactive.html', '<script src="carte-interactive.data.js"></script>\n');
  write('diagrams/methode-mega-city/meta.yaml', 'title: "La méthode en une carte"\n');
  write('diagrams/qualite-composants/diagram.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>\n');
  write('diagrams/qualite-composants/meta.yaml', 'titre: Qualité — composants\n');
  write('diagrams/notes/README.md', '# Pas un document\n');
  const git = (...args: string[]): void => {
    execFileSync('git', ['-C', root, '-c', 'user.email=f@x', '-c', 'user.name=fixture', ...args], { stdio: 'ignore' });
  };
  git('init', '-q', '-b', 'main');
  // Une rétro demandée (fiche 20261114131617010) : le carnet vit dans le dossier git, hors des fichiers suivis.
  write(
    '.git/ezk/retro-notes/20261105100000000-retro-demandee-second.md',
    '---\ndate: 2026-11-05\nsession: "main / fixture"\ntype: demande\n---\n\n# Rétro demandée : second\n\nsecond\n',
  );
  // L'étiquette `v0.9.0` sur un premier commit daté : tout ce qui suit attend la prochaine coupe.
  execFileSync('git', ['-C', root, '-c', 'user.email=f@x', '-c', 'user.name=fixture', 'commit', '-q', '--allow-empty', '-m', 'socle'], {
    stdio: 'ignore',
    env: { ...process.env, GIT_AUTHOR_DATE: FIXTURE_TAG_DATE, GIT_COMMITTER_DATE: FIXTURE_TAG_DATE },
  });
  git('tag', 'v0.9.0');
  git('add', '-A');
  git('commit', '-qm', 'fixture');
  git('tag', 'freeze/v2.0.0');
  // Une branche avec un commit que main n'a pas : la fiche est « en cours » (ADR-0077).
  git('checkout', '-qb', `feat/${FIXTURE_EN_COURS}-en-cours`);
  write('travail.txt', 'en cours\n');
  git('add', '-A');
  git('commit', '-qm', 'travail');
  git('checkout', '-q', 'main');
  return root;
}

/**
 * Retire les `additionalProperties: false` que zod pose sur ses objets stricts. Le schéma publié
 * tolère ainsi un champ ajouté (règle du README) ; les `additionalProperties` qui typent un
 * dictionnaire (`counts`, `verdicts`) restent.
 */
export function tolerant(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(tolerant);
  if (typeof node !== 'object' || node === null) return node;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === 'additionalProperties' && value === false) continue;
    out[key] = tolerant(value);
  }
  return out;
}

/** Le texte d'un `schema.json` : le schéma JSON tiré du schéma zod, tolérant aux champs ajoutés. */
const schemaText = (schema: z.ZodType): string => `${JSON.stringify(tolerant(z.toJSONSchema(schema)), null, 2)}\n`;

/** Le texte d'un exemple : au format de la commande (`JSON.stringify(…, null, 1)`). */
const exampleText = (data: unknown): string => `${JSON.stringify(data, null, 1)}\n`;

/**
 * Les fichiers des contrats, chemin relatif à `products/mega-city` → texte attendu. `fixtureRoot`
 * réutilise une fixture déjà construite ; sans lui, une fixture jetable est créée puis effacée.
 */
export function renderContractFiles(fixtureRoot?: string): Record<string, string> {
  const root = fixtureRoot ?? makeContractFixture();
  try {
    return {
      [BOARD_SCHEMA_FILE]: schemaText(BoardContractSchema),
      [BOARD_EXAMPLE_FILE]: exampleText(boardShowData(root)),
      [BACKLOG_SCHEMA_FILE]: schemaText(BacklogShowListeSchema),
      [BACKLOG_EXAMPLE_FILE]: exampleText(backlogShowListe(root)),
      [BACKLOG_FICHE_SCHEMA_FILE]: schemaText(BacklogShowFicheSchema),
      [BACKLOG_FICHE_EXAMPLE_FILE]: exampleText(backlogShowFiche(root, FIXTURE_DETAIL)),
      [CONFIG_SCHEMA_FILE]: schemaText(ConfigShowSchema),
      [CONFIG_EXAMPLE_FILE]: exampleText(configShowData(root)),
      [PROCESS_SCHEMA_FILE]: schemaText(ProcessContractSchema),
      // GitHub non lu : l'exemple ne dépend ni du réseau ni d'un compte (« en revue » y est inconnue).
      [PROCESS_EXAMPLE_FILE]: exampleText(boardProcessData(root, { github: false })),
      [MAPS_SCHEMA_FILE]: schemaText(MapsContractSchema),
      [MAPS_EXAMPLE_FILE]: exampleText(methodMapsData(join(root, 'diagrams'))),
      [RECIPES_SCHEMA_FILE]: schemaText(RecipesContractSchema),
      [RECIPES_EXAMPLE_FILE]: exampleText(recipesExample()),
      [RECIPE_SHOW_SCHEMA_FILE]: schemaText(RecipeShowSchema),
      [RECIPE_SHOW_EXAMPLE_FILE]: exampleText(recipeShowExample()),
      [PROCESS_SHOW_SCHEMA_FILE]: schemaText(ProcessShowSchema),
      [PROCESS_SHOW_EXAMPLE_FILE]: exampleText(processShowData(root)),
      [GRAPH_CHECK_SCHEMA_FILE]: schemaText(GraphCheckSchema),
      // Un petit graphe écrit à la main : l'exemple ne bouge pas quand la méthode gagne une brique.
      [GRAPH_CHECK_EXAMPLE_FILE]: exampleText(graphCheckExample()),
      [NOW_SCHEMA_FILE]: schemaText(NowShowSchema),
      [NOW_EXAMPLE_FILE]: exampleText(nowShowData(root)),
      [GLOSSAIRE_SCHEMA_FILE]: schemaText(GlossaireShowSchema),
      [GLOSSAIRE_EXAMPLE_FILE]: exampleText(buildGlossaireShow(validateGlossaire(GLOSSAIRE_FIXTURE))),
      [DOR_SHOW_SCHEMA_FILE]: schemaText(DorShowSchema),
      [DOR_SHOW_EXAMPLE_FILE]: exampleText(dorShowData(root)),
      [SPRINT_SHOW_SCHEMA_FILE]: schemaText(SprintShowSchema),
      [SPRINT_SHOW_EXAMPLE_FILE]: exampleText(sprintShowData(root, FIXTURE_SPRINT)),
      [MESURE_SHOW_SCHEMA_FILE]: schemaText(MesureShowSchema),
      [MESURE_SHOW_EXAMPLE_FILE]: exampleText(mesureShowData(root)),
    };
  } finally {
    if (fixtureRoot === undefined) rmSync(root, { recursive: true, force: true });
  }
}
