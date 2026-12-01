/**
 * La config d'un projet vient de la méthode (`ezk config show --json`, ADR-086). Le bug d'origine :
 * mission control ne la lisait pas, et la page affichait « pas encore de .vectorz/config.yml » sur
 * un projet qui en avait un. Les tests injectent un faux runner qui rend l'exemple du contrat.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { EzkConfigSource } from './ezkConfigSource.js';
import { translateConfig } from './ezkConfigTranslator.js';
import { EzkContractError } from './ezkPlanTranslator.js';
import type { EzkRunner } from './ezkSource.js';

const EXAMPLE = readFileSync(
  fileURLToPath(
    new URL('../../../../../../mega-city/contracts/config-show/v2/example.json', import.meta.url),
  ),
  'utf8',
);
const example = (): Record<string, unknown> => JSON.parse(EXAMPLE) as Record<string, unknown>;

describe('translateConfig — traduit le contrat, ne recalcule rien', () => {
  it('l’exemple du contrat : fichier, GitHub à la carte, intégration, gate', () => {
    const c = translateConfig(example(), '/p');
    expect(c.file).toBe('.vectorz/config.yml');
    expect(c.github).toEqual({ pr: true, ci: false, codexReview: false });
    expect(c.integration).toBe('push-ff');
    expect(c.releaseGate).toBe(false);
    expect(c.root).toBe('/p');
  });

  it('le grooming et la revue adverse passent tels que la méthode les publie', () => {
    const c = translateConfig(example(), '/p');
    expect(c.groomingTechniques).toEqual({ mode: 'menu' });
    expect(c.adverseReview).toBe('run');
    const picked = translateConfig(
      {
        ...example(),
        groomingTechniques: { mode: 'selection', ids: ['a', 'b'] },
        adverseReview: 'skip',
      },
      '/p',
    );
    expect(picked.groomingTechniques).toEqual({ mode: 'selection', ids: ['a', 'b'] });
    expect(picked.adverseReview).toBe('skip');
    const bad = translateConfig(
      { ...example(), groomingTechniques: { mode: 'error', error: 'clé illisible' } },
      '/p',
    );
    expect(bad.groomingTechniques).toEqual({ mode: 'error', error: 'clé illisible' });
  });

  it('un grooming ou une revue adverse illisibles sont refusés en les nommant', () => {
    expect(() =>
      translateConfig({ ...example(), groomingTechniques: { mode: 'bizarre' } }, '/p'),
    ).toThrow(/groomingTechniques/);
    expect(() => translateConfig({ ...example(), adverseReview: 'peut-etre' }, '/p')).toThrow(
      /adverseReview/,
    );
  });

  it('chaque agent passe tel que la méthode le résout : tier, modèle, effort, source', () => {
    const c = translateConfig(example(), '/p');
    expect(c.agents).toHaveLength(8);
    expect(c.agents.find((a) => a.agent === 'ezk-qa')).toEqual({
      agent: 'ezk-qa',
      tier: 'middle',
      model: 'haiku',
      effort: 'medium',
      source: 'agent',
    });
    expect(c.agents.find((a) => a.agent === 'ezk-dev')).toMatchObject({
      tier: 'high',
      model: 'claude-opus-4-8',
      source: 'tier-projet',
    });
  });

  it('un agent mal configuré garde la raison de la méthode, jamais un modèle inventé', () => {
    const c = translateConfig(example(), '/p');
    const steward = c.agents.find((a) => a.agent === 'ezk-steward');
    expect(steward).toEqual({ agent: 'ezk-steward', error: expect.stringContaining('enorme') });
  });

  it('un agent sans modèle ni erreur est refusé, jamais affiché à moitié', () => {
    const agents = [{ agent: 'ezk-dev', tier: 'high', effort: 'high', source: 'defaut' }];
    expect(() => translateConfig({ ...example(), agents }, '/p')).toThrow(/ezk-dev/);
  });

  it('pas de fichier : file vaut null (les autres champs sont les défauts de la méthode)', () => {
    expect(translateConfig({ ...example(), file: null }, '/p').file).toBeNull();
  });

  it('GitHub passe en trois booléens, tels que la méthode les publie : aucun texte fabriqué', () => {
    const off = translateConfig(
      { ...example(), github: { pr: false, ci: false, codexReview: false } },
      '/p',
    );
    expect(off.github).toEqual({ pr: false, ci: false, codexReview: false });
    const mixed = translateConfig(
      { ...example(), github: { pr: true, ci: false, codexReview: true } },
      '/p',
    );
    expect(mixed.github).toEqual({ pr: true, ci: false, codexReview: true });
  });

  it('la gate : l’état, les passes avec leur origine, la commande de tests', () => {
    const c = translateConfig(example(), '/p');
    expect(c.releaseGate).toBe(false);
    expect(c.release.tests).toBe('pnpm test');
    expect(c.release.passes.map((p) => [p.id, p.source])).toEqual([
      ['dod-mecanique', 'defaut'],
      ['chasse-aux-bugs', 'defaut'],
      ['tests', 'defaut'],
      ['audit-dependances', 'projet'],
    ]);
    expect(c.release.passes[0]?.title).toContain('Definition of Done');
  });

  it('sans commande de tests la méthode publie null : il passe tel quel, jamais une chaîne inventée', () => {
    const gate = { active: true, passes: [], tests: null };
    expect(translateConfig({ ...example(), releaseGate: gate }, '/p').release).toEqual({
      passes: [],
      tests: null,
    });
  });

  it('une passe sans id, titre ou origine connue est refusée en nommant le champ', () => {
    const bad = (pass: unknown) => ({
      ...example(),
      releaseGate: { active: true, passes: [pass], tests: null },
    });
    expect(() => translateConfig(bad({ id: 'a', title: 'A', source: 'ailleurs' }), '/p')).toThrow(
      /releaseGate\.passes/,
    );
    expect(() => translateConfig(bad({ id: 'a', source: 'projet' }), '/p')).toThrow(
      /releaseGate\.passes/,
    );
  });

  it('les niveaux passent avec leurs libellés français : l’écran n’en écrit aucun', () => {
    const c = translateConfig(example(), '/p');
    expect(c.niveaux).toHaveLength(3);
    expect(c.niveaux.map((n) => n.libelle)).toEqual(['performant', 'standard', 'économe']);
    expect(c.niveaux[0]).toEqual({
      id: 'high',
      libelle: 'performant',
      model: 'claude-opus-4-8',
      effort: 'high',
      effortLibelle: 'élevé',
      source: 'defaut',
    });
    expect(c.niveaux[2]).toMatchObject({ id: 'low', model: 'haiku', source: 'projet' });
  });

  it('un niveau mal réglé garde la raison de la méthode', () => {
    const niveaux = [
      {
        id: 'high',
        libelle: 'performant',
        error: 'Effort inconnu pour le niveau high : « turbo »',
      },
    ];
    expect(translateConfig({ ...example(), niveaux }, '/p').niveaux).toEqual(niveaux);
  });

  it('un niveau sans modèle ni effort en français est refusé, jamais affiché à moitié', () => {
    const niveaux = [
      { id: 'high', libelle: 'performant', model: 'x', effort: 'high', source: 'defaut' },
    ];
    expect(() => translateConfig({ ...example(), niveaux }, '/p')).toThrow(/niveaux/);
  });

  it('un contrat v1 est refusé avec un message clair : la méthode installée est trop ancienne', () => {
    const v1 = { ...example(), schema_version: 1, releaseGate: false };
    expect(() => translateConfig(v1, '/p')).toThrow(EzkContractError);
    expect(() => translateConfig(v1, '/p')).toThrow(
      /schema_version 1.*attendu 2.*mets à jour la méthode/,
    );
  });

  it('un schema_version plus récent est refusé en le nommant : mission control est en retard', () => {
    expect(() => translateConfig({ ...example(), schema_version: 3 }, '/p')).toThrow(
      /schema_version 3.*attendu 2.*mets à jour mission control/,
    );
  });

  it('une forme inattendue est refusée, jamais lue à moitié', () => {
    expect(() => translateConfig({ ...example(), github: 'off' }, '/p')).toThrow(EzkContractError);
    expect(() => translateConfig({ ...example(), agents: {} }, '/p')).toThrow(EzkContractError);
    expect(() => translateConfig({ ...example(), releaseGate: false }, '/p')).toThrow(
      EzkContractError,
    );
    expect(() => translateConfig({ ...example(), niveaux: {} }, '/p')).toThrow(EzkContractError);
  });
});

describe('EzkConfigSource — la config par ezk, sans attente', () => {
  it('appelle `<commande> --root <racine> config show --json` et rend la config traduite', async () => {
    const calls: string[][] = [];
    const run: EzkRunner = async (args) => {
      calls.push(args);
      return EXAMPLE;
    };
    const source = new EzkConfigSource({ command: ['ezk'], run });
    expect(source.get('/p')).toEqual({ state: 'loading', refreshing: true });
    await vi.waitFor(() => expect(source.get('/p').state).toBe('ok'));
    expect(calls).toEqual([['--root', '/p', 'config', 'show', '--json']]);
    const snap = source.get('/p');
    expect(snap.state === 'ok' && snap.config.file).toBe('.vectorz/config.yml');
  });

  it('un YAML malformé côté projet : indisponible, avec la ligne d’erreur d’ezk', async () => {
    const run: EzkRunner = async () => {
      throw Object.assign(new Error('Command failed'), {
        code: 1,
        stderr: 'Config projet illisible (YAML malformé) : /p/.vectorz/config.yml\n',
      });
    };
    const source = new EzkConfigSource({ command: ['ezk'], run });
    source.get('/p');
    await vi.waitFor(() => expect(source.get('/p').state).toBe('unavailable'));
    const snap = source.get('/p');
    expect(snap.state === 'unavailable' && snap.reason).toBe(
      'ezk a échoué (code 1) : Config projet illisible (YAML malformé) : /p/.vectorz/config.yml',
    );
  });
});
