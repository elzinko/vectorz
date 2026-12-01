/**
 * La source d'UNE recette (fiche 20261114131616451) : `ezk recipes show <id> --json`. Le JSON est vérifié,
 * un format inconnu est refusé net ; l'identifiant passé à la commande ne contient que des lettres, des
 * chiffres, « - » et « _ », et la commande part sans shell.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { EzkRecipeShowSource, isRecipeId, translateRecipeShow } from './ezkRecipeShowSource.js';

const EXAMPLE = fileURLToPath(
  new URL('../../../../../../mega-city/contracts/recipes/v1/show.example.json', import.meta.url),
);
const example = (): Record<string, unknown> => JSON.parse(readFileSync(EXAMPLE, 'utf8'));

describe('translateRecipeShow', () => {
  it('lit l’exemple rangé du contrat : en-tête, recettes composées et sections dans l’ordre', () => {
    const recipe = translateRecipeShow(example());
    expect(recipe).toMatchObject({
      id: '20261001004228784',
      title: "Lancer l'app de n'importe quelle branche",
      status: 'draft',
      source_resolue: '/home/exemple/methode/tools/launcher',
      dir: 'recipes/lanceur-dev-universel.md',
      complete: true,
      composes: ['dns-ionos-mcp'],
      home: 'central',
      created: '2026-10-01',
      updated: '2026-10-02',
    });
    expect(recipe.sections.map((s) => s.titre)).toEqual(['En clair', 'Les étapes (playbook)']);
    expect(recipe.sections[1]?.texte).toContain('2. Lancer la commande.');
  });

  it('garde null pour une source non résolue, et le texte vide pour une date absente', () => {
    const recipe = translateRecipeShow({ ...example(), source_resolue: null, created: '' });
    expect(recipe.source_resolue).toBeNull();
    expect(recipe.created).toBe('');
  });

  it('refuse un schema_version inconnu ou une réponse mal formée', () => {
    expect(() => translateRecipeShow({ ...example(), schema_version: 2 })).toThrow(
      /schema_version 2 inconnu/,
    );
    expect(() => translateRecipeShow({ ...example(), sections: [{ titre: 'x' }] })).toThrow(
      /recipes show/,
    );
    expect(() => translateRecipeShow({ ...example(), composes: 'x' })).toThrow(/composes/);
    expect(() => translateRecipeShow('texte')).toThrow(/réponse mal formée/);
  });
});

describe('isRecipeId', () => {
  it('accepte un identifiant de recette et refuse tout ce qui pourrait être lu comme une option ou un chemin', () => {
    expect(isRecipeId('20261003164801823')).toBe(true);
    expect(isRecipeId('secrets-trousseau_2')).toBe(true);
    for (const bad of [
      '',
      '../x',
      'a/b',
      '--root',
      '-x',
      'a b',
      'a;b',
      '$(id)',
      'a\nb',
      'é',
      'x'.repeat(81),
    ])
      expect(isRecipeId(bad)).toBe(false);
  });
});

describe('EzkRecipeShowSource', () => {
  it('lance la commande avec la racine et l’identifiant, sans rien d’autre, une fois par recette', async () => {
    const run = vi.fn(async () => JSON.stringify(example()));
    const source = new EzkRecipeShowSource({ command: ['ezk'], run });
    source.get('/p', '20261001004228784');
    await vi.waitFor(() => expect(source.get('/p', '20261001004228784').state).toBe('ok'));
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith([
      '--root',
      '/p',
      'recipes',
      'show',
      '20261001004228784',
      '--json',
    ]);
  });

  it('refuse un identifiant hors liste blanche sans lancer la moindre commande', () => {
    const run = vi.fn(async () => '{}');
    const source = new EzkRecipeShowSource({ command: ['ezk'], run });
    expect(source.get('/p', '--root')).toEqual({
      state: 'unavailable',
      reason: expect.stringContaining('identifiant de recette refusé'),
    });
    expect(run).not.toHaveBeenCalled();
  });

  it('dit pourquoi quand la méthode échoue', async () => {
    const source = new EzkRecipeShowSource({
      command: ['ezk'],
      run: async () => {
        throw Object.assign(new Error('boom'), { code: 2, stderr: 'recette inconnue\n' });
      },
    });
    source.get('/p', 'abc');
    await vi.waitFor(() => expect(source.get('/p', 'abc').state).toBe('unavailable'));
    expect(source.get('/p', 'abc')).toMatchObject({
      reason: expect.stringContaining('recette inconnue'),
    });
  });
});
