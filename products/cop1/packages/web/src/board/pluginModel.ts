/**
 * Le plugin GitHub et les gestes de réglage (fiche 20261128093846682).
 *
 * Mission control n'exécute rien (ADR-086) : un geste porte la commande de la méthode, que l'écran
 * MONTRE avec `CommandHint`. Un réglage que la méthode ne sait pas écrire n'a pas de geste : il
 * nomme le fichier et la clé où le changer à la main. Une commande montrée est une forme de
 * l'usage que `ezk config --help` publie ; `pluginModel.test.ts` le relit dans le source.
 */
import type { GithubFlags, Tier } from './configModel.js';

export interface ConfigGeste {
  label: string;
  command: string;
}

/** Les trois capacités du plugin GitHub, sous leur nom de commande (`ezk config github <cap> on|off`). */
export const GITHUB_CAPS = ['pr', 'ci', 'codex-review'] as const;
export type GithubCap = (typeof GITHUB_CAPS)[number];
export type GithubCaps = Record<GithubCap, boolean>;

/** Les mots de chaque capacité sur la page du plugin : le nom du réglage, et ce qu'il change. */
export const CAP_WORDS: Record<GithubCap, { lab: string; info: string }> = {
  pr: { lab: 'Pull requests', info: 'Ouvrir une pull request pour chaque fiche livrée. « non » : tout se passe sur ta machine.' },
  ci: { lab: 'Tests GitHub', info: 'Attendre les tests de GitHub Actions avant de fusionner. « non » : la gate locale est la seule validation.' },
  'codex-review': { lab: 'Revue Codex', info: 'Demander la revue du reviewer Codex sur la pull request. « non » : la revue adverse locale suffit.' },
};

/**
 * Les trois capacités, telles que la méthode les publie (`github.pr`, `github.ci`, `github.codexReview`
 * de `ezk config show --json`). Rien de publié, rien de deviné.
 */
export function githubCaps(github: GithubFlags | undefined): GithubCaps | undefined {
  if (!github) return undefined;
  return { pr: github.pr, ci: github.ci, 'codex-review': github.codexReview };
}

/** Le plugin GitHub, en mots : activé (tout branché), coupé (100 % local), partiel, ou non publié. */
export function githubState(github: GithubFlags | undefined): { tag: string; cls: string; detail?: string } {
  const caps = githubCaps(github);
  if (!caps) return { tag: 'non publié', cls: 'idea' };
  const values = GITHUB_CAPS.map((cap) => caps[cap]);
  if (values.every((v) => !v)) return { tag: 'coupé', cls: 'idea' };
  if (values.every((v) => v)) return { tag: 'activé', cls: 'ok' };
  const flag = (on: boolean): string => (on ? 'on' : 'off');
  return { tag: 'partiel', cls: 'warn', detail: `PR ${flag(caps.pr)} · CI ${flag(caps.ci)} · revue Codex ${flag(caps['codex-review'])}` };
}

const onOff = (on: boolean): 'on' | 'off' => (on ? 'on' : 'off');

/** Le geste d'une capacité : le bouton dit la valeur à poser (« non » sur une capacité allumée, « oui » sur une coupée). */
export function githubCapGeste(cap: GithubCap, current: boolean): ConfigGeste {
  return { label: current ? 'non' : 'oui', command: `ezk config github ${cap} ${onOff(!current)}` };
}

/** Les gestes du plugin entier : « Activer » s'il manque une capacité, « Désactiver » s'il en reste une. */
export function githubAllGestes(caps: GithubCaps): ConfigGeste[] {
  const values = GITHUB_CAPS.map((cap) => caps[cap]);
  const gestes: ConfigGeste[] = [];
  if (values.some((v) => !v)) gestes.push({ label: 'Activer', command: 'ezk config github on' });
  if (values.some((v) => v)) gestes.push({ label: 'Désactiver', command: 'ezk config github off' });
  return gestes;
}

/**
 * Le nombre de réglages que la page du plugin affiche avec une valeur publiée : les trois capacités
 * (quand le texte de la méthode est lisible) et l'intégration sans PR. 0 = rien de publié.
 */
export function githubSettingCount(config: { github?: GithubFlags; integration?: string }): number {
  return (githubCaps(config.github) ? GITHUB_CAPS.length : 0) + (config.integration === undefined ? 0 : 1);
}

/** Les deux stratégies sans PR que la méthode accepte (`ezk config integration <stratégie>`). */
export const INTEGRATION_STRATEGIES = ['local-squash', 'push-ff'] as const;
export type IntegrationStrategy = (typeof INTEGRATION_STRATEGIES)[number];

/** Les mots de chaque stratégie, pour la pastille et pour le bouton qui y mène. */
export const INTEGRATION_WORDS: Record<IntegrationStrategy, string[]> = {
  'local-squash': ['local', 'squash'],
  'push-ff': ['push', 'avance rapide'],
};

function isStrategy(value: string): value is IntegrationStrategy {
  return (INTEGRATION_STRATEGIES as readonly string[]).includes(value);
}

/**
 * Le geste de l'intégration sans PR : passer à l'AUTRE stratégie. La méthode écrit la clé dans toutes les
 * configs (fichier absent, clé absente, clé déjà posée) ; une valeur que la méthode ne connaît pas n'offre
 * aucun geste, plutôt qu'un choix que l'écran devrait deviner.
 */
export function integrationGeste(current: string | undefined): ConfigGeste | undefined {
  if (current === undefined || !isStrategy(current)) return undefined;
  const target = INTEGRATION_STRATEGIES.find((s) => s !== current) as IntegrationStrategy;
  return { label: `Passer en ${INTEGRATION_WORDS[target].join(' · ')}`, command: `ezk config integration ${target}` };
}

/** Les efforts que la méthode accepte pour un niveau (liste fermée `EFFORTS` de la méthode). */
export const LEVEL_EFFORTS = ['high', 'medium', 'low'] as const;

/**
 * Le geste d'un niveau : `modeles set` règle le modèle et l'effort de ce niveau pour le projet. Le modèle
 * et l'effort sont à choisir : la commande les montre entre chevrons, l'effort avec ses valeurs permises.
 */
export function levelGeste(tier: Tier): ConfigGeste {
  return { label: 'Modifier', command: `ezk config modeles set ${tier} <modèle> <${LEVEL_EFFORTS.join('|')}>` };
}

/** Les valeurs que la méthode accepte pour chaque réglage du process (listes de `bin/ezk-config.ts`). */
export const ADVERSE_REVIEW_VALUES = ['run', 'skip'] as const;
export const RELEASE_GATE_VALUES = ['on', 'off'] as const;
export const GROOMING_VALUES = ['all', 'none'] as const;

/** Une commande qui prend UNE valeur d'une liste : la liste est montrée entre chevrons, à choisir. */
function choiceGeste(command: string, values: readonly string[]): ConfigGeste {
  return { label: 'Modifier', command: `${command} <${values.join('|')}>` };
}

/**
 * Les gestes des réglages du process (fiche 20261130184136504) : la commande de la méthode qui écrit la clé
 * de `.vectorz/config.yml` (ou le seuil de `.vectorz/dor.yml`), avec ses valeurs. L'écran la montre, il ne la lance pas.
 * `skip` et `off` affaiblissent un contrôle : ce sont des réglages du PO, la phrase du « i » le dit.
 */
export const PROCESS_GESTES = {
  adverseReview: choiceGeste('ezk config review adverse', ADVERSE_REVIEW_VALUES),
  releaseGate: choiceGeste('ezk config release gate', RELEASE_GATE_VALUES),
  grooming: choiceGeste('ezk config grooming', GROOMING_VALUES),
  dorThreshold: { label: 'Modifier', command: 'ezk dor threshold <n|none>' },
} satisfies Record<string, ConfigGeste>;
