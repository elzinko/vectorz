/**
 * Les gestes de réglage (fiche 20261128093846682) : chaque commande montrée existe côté méthode.
 * La référence n'est pas un extrait écrit à la main : c'est l'usage que `ezk config --help` imprime,
 * lu dans le source de la commande (`products/mega-city/bin/ezk-config.ts`), et les listes fermées
 * (capacités GitHub, niveaux) lues dans leurs sources.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ADVERSE_REVIEW_VALUES,
  GITHUB_CAPS,
  GROOMING_VALUES,
  githubAllGestes,
  githubCapGeste,
  githubCaps,
  githubSettingCount,
  githubState,
  INTEGRATION_STRATEGIES,
  integrationGeste,
  LEVEL_EFFORTS,
  levelGeste,
  PROCESS_GESTES,
  RELEASE_GATE_VALUES,
  type ConfigGeste,
} from './pluginModel.js';
import { TIERS } from './configModel.js';
import { isPublished as isCommandPublished } from './testing/methodPublished.js';

// `__dirname` plutôt que `import.meta.url` : sous jsdom, cette URL n'est pas un chemin `file:`.
const METHOD = join(__dirname, '..', '..', '..', '..', '..', 'mega-city');
const read = (relative: string): string => readFileSync(join(METHOD, relative), 'utf8');

/**
 * Les formes de commande que la méthode publie : les lignes d'usage de `ezk config --help` (celles qui
 * ne finissent pas par « … »), et la ligne `<portée> set …` que le commentaire de `handleModels` décrit.
 */
function usageCommands(): string[] {
  const source = read('bin/ezk-config.ts');
  const body = source.slice(source.indexOf('function usage()'), source.indexOf('function printStatus'));
  const usage = [...body.matchAll(/'\s{2}(ezk config [^']*?)\s{2,}[^']*'/g)].map((m) => m[1] as string).filter((u) => !u.endsWith('…'));
  const scoped = [...source.matchAll(/`(modeles set [^`]*)`/g)].map((m) => `ezk config ${m[1] as string}`);
  return [...usage, ...scoped];
}

/** Les mots d'une liste fermée du source : `['pr', 'ci', 'codex-review']` → pr, ci, codex-review. */
function closedList(relative: string, name: string): string[] {
  const match = new RegExp(`${name}[^=]*=\\s*\\[([^\\]]*)\\]`).exec(read(relative));
  if (!match) throw new Error(`liste ${name} introuvable dans ${relative}`);
  return [...(match[1] as string).matchAll(/'([^']+)'/g)].map((m) => m[1] as string);
}

const isPlaceholder = (word: string): boolean => /^<[^>]*>$/.test(word);

/** Les valeurs qu'un joker de l'usage accepte ; un joker non listé accepte un mot à choisir (`<modèle>`). */
function jokerValues(): Record<string, string[]> {
  return { '<cap>': closedList('bin/ezk-config.ts', 'CAP_KEYS'), '<tier>': closedList('src/core/model-config.ts', 'TIERS') };
}

/** Les choix qu'un mot montré propose : `<run|skip>` → run, skip (les chevrons disent « à choisir »). */
const choicesOf = (word: string): string[] => word.replace(/[<>]/g, '').split('|');

/** Un mot de l'usage accepte le mot montré : choix `a|b` (montré seul ou entre chevrons), joker `<x>`, ou le mot lui-même. */
function wordMatches(pattern: string, word: string): boolean {
  if (pattern.startsWith('[')) return true;
  if (isPlaceholder(pattern)) {
    const allowed = jokerValues()[pattern];
    return allowed ? allowed.includes(word) : true;
  }
  const allowed = pattern.split('|');
  return choicesOf(word).every((choice) => allowed.includes(choice));
}

/** La commande montrée est une forme de l'usage publié (un mot entre `[ ]` est un joker facultatif, en queue). */
function isPublished(command: string): boolean {
  const words = command.split(' ');
  return usageCommands().some((usage) => {
    const patterns = usage.split(' ');
    const required = patterns.filter((p) => !p.startsWith('['));
    if (words.length < required.length || words.length > patterns.length) return false;
    return words.every((w, i) => wordMatches(patterns[i] as string, w));
  });
}

const allGestes = (): ConfigGeste[] => [
  ...githubAllGestes({ pr: true, ci: true, 'codex-review': true }),
  ...githubAllGestes({ pr: false, ci: false, 'codex-review': false }),
  ...GITHUB_CAPS.flatMap((cap) => [githubCapGeste(cap, true), githubCapGeste(cap, false)]),
  ...TIERS.map(levelGeste),
  ...INTEGRATION_STRATEGIES.flatMap((current) => integrationGeste(current) ?? []),
  PROCESS_GESTES.adverseReview,
  PROCESS_GESTES.releaseGate,
  PROCESS_GESTES.grooming,
];

describe('les sources de référence sont lues', () => {
  it('l’usage de la méthode publie les commandes de réglage', () => {
    expect(usageCommands()).toContain('ezk config github on|off');
    expect(usageCommands()).toContain('ezk config github <cap> on|off');
  });

  it('les capacités et les niveaux de l’écran sont ceux de la méthode', () => {
    expect([...GITHUB_CAPS]).toEqual(closedList('bin/ezk-config.ts', 'CAP_KEYS'));
    expect([...TIERS]).toEqual(closedList('src/core/model-config.ts', 'TIERS'));
    expect([...INTEGRATION_STRATEGIES]).toEqual(closedList('src/core/project-config.ts', 'INTEGRATION_STRATEGIES'));
  });

  it('les valeurs des réglages du process sont celles de la méthode', () => {
    expect([...ADVERSE_REVIEW_VALUES]).toEqual(closedList('bin/ezk-config.ts', 'ADVERSE_VALUES'));
    expect([...RELEASE_GATE_VALUES]).toEqual(closedList('bin/ezk-config.ts', 'ON_OFF'));
    expect([...GROOMING_VALUES]).toEqual(closedList('bin/ezk-config.ts', 'GROOMING_VALUES'));
  });
});

describe('chaque commande montrée existe côté méthode', () => {
  it('toutes les commandes proposées sont des formes de l’usage publié', () => {
    for (const g of allGestes()) expect(isPublished(g.command), g.command).toBe(true);
  });

  it('le contrôle détecte une commande que la méthode ne publie pas', () => {
    expect(isPublished('ezk config integration rebase')).toBe(false);
    expect(isPublished('ezk config github cd on')).toBe(false);
    expect(isPublished('ezk config github pr maybe')).toBe(false);
    expect(isPublished('ezk config review adverse <run|skip|maybe>')).toBe(false);
    expect(isPublished('ezk config release gate <on|off|auto>')).toBe(false);
    expect(isPublished('ezk config grooming <all|some>')).toBe(false);
  });
});

describe('githubCaps — ce que la méthode publie', () => {
  it('les trois booléens du contrat deviennent les trois capacités, sans texte intermédiaire', () => {
    expect(githubCaps({ pr: false, ci: false, codexReview: false })).toEqual({ pr: false, ci: false, 'codex-review': false });
    expect(githubCaps({ pr: true, ci: false, codexReview: true })).toEqual({ pr: true, ci: false, 'codex-review': true });
  });

  it('rien de publié n’invente rien', () => {
    expect(githubCaps(undefined)).toBeUndefined();
  });
});

describe('githubState — l’état du plugin en mots', () => {
  it('coupé, activé, partiel (avec le détail), ou non publié', () => {
    expect(githubState({ pr: false, ci: false, codexReview: false })).toEqual({ tag: 'coupé', cls: 'idea' });
    expect(githubState({ pr: true, ci: true, codexReview: true })).toEqual({ tag: 'activé', cls: 'ok' });
    expect(githubState({ pr: true, ci: false, codexReview: true })).toEqual({ tag: 'partiel', cls: 'warn', detail: 'PR on · CI off · revue Codex on' });
    expect(githubState(undefined)).toEqual({ tag: 'non publié', cls: 'idea' });
  });
});

describe('githubSettingCount — compté sur la liste de la page du plugin', () => {
  it('trois capacités et l’intégration : 4 ; sans intégration : 3 ; rien de publié : 0', () => {
    expect(githubSettingCount({ github: { pr: false, ci: false, codexReview: false }, integration: 'local-squash' })).toBe(4);
    expect(githubSettingCount({ github: { pr: true, ci: false, codexReview: true } })).toBe(3);
    expect(githubSettingCount({})).toBe(0);
  });
});

describe('les gestes de GitHub', () => {
  it('une capacité allumée propose « non », une capacité coupée « oui » : la valeur à poser', () => {
    expect(githubCapGeste('pr', true)).toEqual({ label: 'non', command: 'ezk config github pr off' });
    expect(githubCapGeste('codex-review', false)).toEqual({ label: 'oui', command: 'ezk config github codex-review on' });
  });

  it('le plugin entier : Désactiver s’il reste une capacité, Activer s’il en manque une', () => {
    const tout = { pr: true, ci: true, 'codex-review': true };
    expect(githubAllGestes(tout)).toEqual([{ label: 'Désactiver', command: 'ezk config github off' }]);
    expect(githubAllGestes({ pr: false, ci: false, 'codex-review': false })).toEqual([
      { label: 'Activer', command: 'ezk config github on' },
    ]);
    expect(githubAllGestes({ ...tout, ci: false }).map((g) => g.label)).toEqual(['Activer', 'Désactiver']);
  });
});

describe('l’intégration sans PR', () => {
  it('le geste mène à l’AUTRE stratégie ; une valeur inconnue ou absente n’en offre aucun', () => {
    expect(integrationGeste('local-squash')).toEqual({ label: 'Passer en push · avance rapide', command: 'ezk config integration push-ff' });
    expect(integrationGeste('push-ff')).toEqual({ label: 'Passer en local · squash', command: 'ezk config integration local-squash' });
    expect(integrationGeste('rebase')).toBeUndefined();
    expect(integrationGeste(undefined)).toBeUndefined();
  });
});

describe('les niveaux', () => {
  it('un niveau se règle par `modeles set`, avec le nom que la méthode accepte', () => {
    expect(levelGeste('high')).toEqual({ label: 'Modifier', command: 'ezk config modeles set high <modèle> <high|medium|low>' });
  });

  it('les efforts montrés entre chevrons sont ceux que la méthode accepte', () => {
    expect([...LEVEL_EFFORTS]).toEqual(closedList('src/core/model-config.ts', 'EFFORTS'));
  });
});

describe('les réglages du process (fiche 20261130184136504)', () => {
  it('chacun se change par « Modifier » : la commande exacte, avec ses valeurs entre chevrons', () => {
    expect(PROCESS_GESTES.adverseReview).toEqual({ label: 'Modifier', command: 'ezk config review adverse <run|skip>' });
    expect(PROCESS_GESTES.releaseGate).toEqual({ label: 'Modifier', command: 'ezk config release gate <on|off>' });
    expect(PROCESS_GESTES.grooming).toEqual({ label: 'Modifier', command: 'ezk config grooming <all|none>' });
    expect(PROCESS_GESTES.dorThreshold).toEqual({ label: 'Modifier', command: 'ezk dor threshold <n|none>' });
  });

  it('le seuil de lot : la commande montrée est celle que `ezk dor` publie dans son usage', () => {
    const published = /ezk dor threshold (\S+)/.exec(read('bin/ezk-dor.ts'))?.[1];
    expect(published).toBe('<n>|none');
    const shown = PROCESS_GESTES.dorThreshold.command.replace('ezk dor threshold ', '');
    expect(choicesOf(shown)).toEqual(choicesOf(published as string));
    expect(isCommandPublished(PROCESS_GESTES.dorThreshold.command)).toBe(true);
  });
});
