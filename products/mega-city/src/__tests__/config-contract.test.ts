/**
 * `ezk config show --json` — le contrat de la config projet (ADR-086).
 *
 * Le bug : mission control affichait « Ce projet n'a pas encore de .vectorz/config.yml » sur un
 * projet qui en a un. Mission control ne lisait pas la config ; la page concluait qu'elle manquait.
 * La méthode publie donc la config qu'elle résout, et dit si le fichier existe.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { CONFIG_SCHEMA_VERSION, ConfigShowSchema, buildConfigShow } from '../core/config-contract.js';
import { ROLES } from '../core/model-config.js';
import { configShowData } from '../io/config-show.js';
import { CONFIG_EXAMPLE_FILE, CONFIG_SCHEMA_FILE } from '../io/contract-files.js';
import { z } from 'zod';

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

const roots: string[] = [];
function project(configYaml?: string, name = 'config.yml'): string {
  const root = mkdtempSync(join(tmpdir(), 'config-contract-'));
  roots.push(root);
  if (configYaml !== undefined) {
    mkdirSync(join(root, '.vectorz'), { recursive: true });
    writeFileSync(join(root, '.vectorz', name), configYaml);
  }
  return root;
}
afterEach(() => {
  for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true });
});

describe('config show --json — le contrat', () => {
  it('un projet avec config.yml : le fichier est nommé, ses réglages sortent', () => {
    const data = configShowData(project('github: false\nintegration: push-ff\nrelease:\n  gate: off\n'));
    expect(ConfigShowSchema.parse(data)).toEqual(data);
    expect(data.schema_version).toBe(CONFIG_SCHEMA_VERSION);
    expect(data.file).toBe('.vectorz/config.yml');
    expect(data.github).toEqual({ pr: false, ci: false, codexReview: false });
    expect(data.integration).toBe('push-ff');
    expect(data.releaseGate.active).toBe(false);
  });

  it('un projet sans config : file vaut null, et les défauts de la méthode sortent', () => {
    const data = configShowData(project());
    expect(data.file).toBeNull();
    expect(data.github).toEqual({ pr: true, ci: true, codexReview: true });
    expect(data.integration).toBe('local-squash');
    expect(data.releaseGate.active).toBe(true);
  });

  it('config.yaml est trouvé aussi', () => {
    expect(configShowData(project('github: true\n', 'config.yaml')).file).toBe('.vectorz/config.yaml');
  });

  it('chaque agent sort résolu, avec la source de la valeur', () => {
    const data = configShowData(project('roles:\n  ezk-dev: high\nagents:\n  ezk-qa:\n    model: haiku\n'));
    expect(data.agents.map((a) => a.agent)).toEqual(ROLES);
    expect(data.agents.find((a) => a.agent === 'ezk-dev')).toEqual({
      agent: 'ezk-dev',
      tier: 'high',
      model: 'claude-opus-4-8',
      effort: 'high',
      source: 'tier-projet',
    });
    expect(data.agents.find((a) => a.agent === 'ezk-qa')).toMatchObject({ model: 'haiku', source: 'agent' });
    expect(data.agents.find((a) => a.agent === 'ezk-architect')).toMatchObject({ source: 'defaut' });
  });

  it('un tier mal saisi : l’agent sort avec son erreur, les autres restent lisibles', () => {
    const data = buildConfigShow({
      file: '.vectorz/config.yml',
      github: { pr: true, ci: true, codexReview: true },
      integration: 'local-squash',
      release: { gate: true, tests: null },
      passes: [],
      adverseReview: 'run',
      groomingTechniques: { mode: 'menu' },
      models: { roles: { 'ezk-dev': 'enorme' as never } },
    });
    expect(ConfigShowSchema.parse(data)).toEqual(data);
    const dev = data.agents.find((a) => a.agent === 'ezk-dev');
    expect(dev).toEqual({ agent: 'ezk-dev', error: expect.stringContaining('enorme') });
    expect(data.agents.find((a) => a.agent === 'ezk-pm')).toMatchObject({ source: 'defaut' });
  });

  it('la revue adverse : run par défaut, skip seulement si la config le pose (fiche 20260830110131158)', () => {
    expect(configShowData(project()).adverseReview).toBe('run');
    expect(configShowData(project('review:\n  adverse: skip\n')).adverseReview).toBe('skip');
    expect(configShowData(project('review:\n  adverse: oui\n')).adverseReview).toBe('run');
  });

  it('le menu de groom : menu par défaut, all, une sélection, ou l’erreur qui nomme la clé (fiche 20261009104401282)', () => {
    expect(configShowData(project()).groomingTechniques).toEqual({ mode: 'menu' });
    expect(configShowData(project('grooming:\n  techniques: none\n')).groomingTechniques).toEqual({ mode: 'none', ids: [] });
    expect(configShowData(project('grooming:\n  techniques:\n    avis-architecte: true\n    criteres-testables: false\n')).groomingTechniques)
      .toEqual({ mode: 'selection', ids: ['avis-architecte'] });
    const err = configShowData(project('grooming:\n  techniques:\n    archi: true\n')).groomingTechniques;
    expect(err).toMatchObject({ mode: 'error' });
    expect(JSON.stringify(err)).toContain('« archi »');
  });

  it('un YAML malformé lève une erreur qui nomme le fichier, jamais les défauts en silence', () => {
    expect(() => configShowData(project('github: [\n'))).toThrow(/config\.yml/);
  });

  it('la gate publie ses passes avec leur origine : le socle sans fichier projet, le projet avec', () => {
    const socle = configShowData(project());
    expect(socle.releaseGate.passes.map((p) => [p.id, p.source])).toEqual([
      ['dod-mecanique', 'defaut'],
      ['chasse-aux-bugs', 'defaut'],
    ]);
    expect(socle.releaseGate.passes[0]?.title).toContain('Definition of Done');
    const withFile = project();
    mkdirSync(join(withFile, '.vectorz'), { recursive: true });
    writeFileSync(join(withFile, '.vectorz', 'release-passes.yml'), 'passes:\n  - id: audit\n    title: Audit des dépendances\n    command: pnpm audit\n');
    const merged = configShowData(withFile).releaseGate.passes;
    expect(merged.map((p) => [p.id, p.source])).toEqual([
      ['dod-mecanique', 'defaut'],
      ['chasse-aux-bugs', 'defaut'],
      ['audit', 'projet'],
    ]);
  });

  it('avec `replace: true`, seules les passes du projet sortent, toutes de source projet', () => {
    const root = project('release:\n  tests: pnpm test\n');
    writeFileSync(join(root, '.vectorz', 'release-passes.yml'), 'replace: true\npasses:\n  - id: seul\n    title: Seul\n    command: echo ok\n');
    const gate = configShowData(root).releaseGate;
    expect(gate.passes).toEqual([{ id: 'seul', title: 'Seul', source: 'projet' }]);
    expect(gate.tests).toBeNull();
  });

  it('la commande de tests : null sans `release.tests`, la commande effective avec, et la passe tests apparaît alors', () => {
    expect(configShowData(project()).releaseGate.tests).toBeNull();
    const gate = configShowData(project('release:\n  tests: pnpm test\n')).releaseGate;
    expect(gate.tests).toBe('pnpm test');
    expect(gate.passes.map((p) => p.id)).toEqual(['dod-mecanique', 'chasse-aux-bugs', 'tests']);
  });

  it('les trois niveaux sortent en français, avec le modèle, l’effort et leur source', () => {
    const niveaux = configShowData(project('modeles:\n  middle:\n    model: haiku\n')).niveaux;
    expect(niveaux).toEqual([
      { id: 'high', libelle: 'performant', model: 'claude-opus-4-8', effort: 'high', effortLibelle: 'élevé', source: 'defaut' },
      { id: 'middle', libelle: 'standard', model: 'haiku', effort: 'medium', effortLibelle: 'moyen', source: 'projet' },
      { id: 'low', libelle: 'économe', model: 'sonnet', effort: 'low', effortLibelle: 'faible', source: 'defaut' },
    ]);
  });

  it('un niveau mal réglé sort avec son erreur ; les autres restent lisibles', () => {
    const niveaux = configShowData(project('modeles:\n  high:\n    effort: turbo\n')).niveaux;
    expect(niveaux[0]).toEqual({ id: 'high', libelle: 'performant', error: expect.stringContaining('turbo') });
    expect(niveaux[1]).toMatchObject({ id: 'middle', model: 'sonnet' });
  });

  it('un fichier de passes illisible fait échouer la lecture, jamais des défauts en silence', () => {
    const root = project();
    mkdirSync(join(root, '.vectorz'), { recursive: true });
    writeFileSync(join(root, '.vectorz', 'release-passes.yml'), 'passes: [\n');
    expect(() => configShowData(root)).toThrow(/release-passes/);
  });

  it('le schéma JSON rangé et le zod disent la même chose, et la version est la 2', () => {
    expect(CONFIG_SCHEMA_VERSION).toBe(2);
    const stored = JSON.parse(readFileSync(join(megaCity, CONFIG_SCHEMA_FILE), 'utf8'));
    const fresh = z.toJSONSchema(ConfigShowSchema) as { properties: Record<string, unknown>; required: string[] };
    expect(Object.keys(stored.properties).sort()).toEqual(Object.keys(fresh.properties).sort());
    expect([...stored.required].sort()).toEqual([...fresh.required].sort());
    expect(stored.properties.schema_version.const).toBe(2);
    expect(stored.properties.releaseGate.required.sort()).toEqual(['active', 'passes', 'tests']);
    expect(stored.properties.releaseGate.properties.passes.items.properties.source.enum).toEqual(['defaut', 'projet']);
    expect(JSON.stringify(stored.properties.niveaux)).toContain('effortLibelle');
  });

  it('l’exemple rangé respecte le schéma strict : le producteur décrit chaque champ qu’il sort', () => {
    const example = JSON.parse(readFileSync(join(megaCity, CONFIG_EXAMPLE_FILE), 'utf8'));
    expect(ConfigShowSchema.parse(example)).toEqual(example);
  });
});
