/**
 * Le plugin GitHub et les gestes de réglage (fiche 20261128093846682).
 *
 * Mission control n'exécute rien (ADR-086) : un geste porte la commande de la méthode, que l'écran
 * MONTRE avec `CommandHint`. Un réglage que la méthode ne sait pas écrire n'a pas de geste : il
 * nomme le fichier et la clé où le changer à la main. Une commande montrée est une forme de
 * l'usage que `ezk config --help` publie ; `pluginModel.test.ts` le relit dans le source.
 */
import type { Tier } from './configModel.js';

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

/** Le plugin GitHub, en mots : activé (tout branché), coupé (100 % local) ou partiel. */
export function githubState(github: string): { tag: string; cls: string; detail?: string } {
  if (github.startsWith('coupé')) return { tag: 'coupé', cls: 'idea' };
  if (github.startsWith('branché')) return { tag: 'activé', cls: 'ok' };
  return { tag: 'partiel', cls: 'warn', detail: github };
}

const ALL = (on: boolean): GithubCaps => ({ pr: on, ci: on, 'codex-review': on });

/**
 * Les trois capacités, lues dans le texte que le serveur local tire de `ezk config show --json`
 * (`github.pr`, `github.ci`, `github.codexReview`). Un texte inconnu ne donne rien : jamais une valeur devinée.
 */
export function githubCaps(github: string): GithubCaps | undefined {
  if (github.startsWith('coupé')) return ALL(false);
  if (github.startsWith('branché')) return ALL(true);
  const m = /^PR (on|off) · CI (on|off) · revue Codex (on|off)$/.exec(github);
  if (!m) return undefined;
  return { pr: m[1] === 'on', ci: m[2] === 'on', 'codex-review': m[3] === 'on' };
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
export function githubSettingCount(config: { github: string; integration?: string }): number {
  return (githubCaps(config.github) ? GITHUB_CAPS.length : 0) + (config.integration === undefined ? 0 : 1);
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

/** Où se change à la main un réglage que la méthode n'écrit par aucune commande. */
export interface FileSetting {
  file: string;
  key: string;
  values: string;
}

const CONFIG_FILE = '.vectorz/config.yml';

export const FILE_SETTINGS = {
  integration: { file: CONFIG_FILE, key: 'integration', values: 'local-squash · push-ff' },
  adverseReview: { file: CONFIG_FILE, key: 'review.adverse', values: 'run · skip' },
  releaseGate: { file: CONFIG_FILE, key: 'release.gate', values: 'on · off' },
  grooming: { file: CONFIG_FILE, key: 'grooming.techniques', values: 'all · none · une table par technique' },
} satisfies Record<string, FileSetting>;

/** La phrase du « i » : aucune commande n'existe, le réglage s'écrit dans le fichier. */
export function fileSettingText(s: FileSetting): string {
  return `Aucune commande de la méthode ne change ce réglage : il s'écrit dans ${s.file}, clé ${s.key} (${s.values}).`;
}
