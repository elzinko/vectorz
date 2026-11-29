/**
 * Fiche 20261114131616266 — `ezk recipes show <id> --json` : le corps d'une recette en données.
 * On teste le cœur PUR : le découpage en sections, la recette publiée, le refus d'un id inconnu,
 * et la « source résolue » vue depuis le dossier principal puis depuis un worktree.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ScanEntry } from '../recipe-contract.js';
import { RecipesContractSchema } from '../recipe-discovery.js';
import { RecipeShowSchema, recipeSections, recipeShow } from '../recipe-show.js';

const scope = { projectRoot: '/home/t/git/vectorz', methodRoot: '/home/t/git/vectorz', home: '/home/t' };

const secrets: ScanEntry = {
  dir: 'recipes/secrets-trousseau.md',
  recipeMd: [
    '---',
    'id: "20261003164801823"',
    'title: Secrets au trousseau',
    'makes: Un secret lu sans jamais le coller',
    'source: ~/git/vectorz',
    'composes: [dns-ionos-mcp, page-attente]',
    'status: ready',
    'home: central',
    'created: 2026-10-03',
    'updated: 2026-11-01',
    '---',
    '',
    '# Titre de la recette',
    '',
    '## En clair',
    '',
    'Un secret ne se colle jamais.',
    '',
    '## Les étapes (playbook)',
    '',
    '1. Ranger le secret.',
    '2. Le lire.',
    '',
  ].join('\n'),
};
const brouillon: ScanEntry = {
  dir: 'recipes/brouillon.md',
  recipeMd: '---\nid: "2"\ntitle: Brouillon\n---\n\n## En clair\n\nÀ finir.\n',
};
const declaree: ScanEntry = {
  dir: '.vectorz/recipes/mienne',
  recipeMd: '---\nid: "3"\ntitle: Du projet\nmakes: un harnais\nsource: apps/outil\nstatus: ready\n---\n',
};

describe('recipeSections — une entrée par section « ## », dans l’ordre', () => {
  it('rend le titre et le texte Markdown brut de chaque section, sans le front-matter ni le titre H1', () => {
    expect(recipeSections(secrets.recipeMd ?? '')).toEqual([
      { titre: 'En clair', texte: 'Un secret ne se colle jamais.' },
      { titre: 'Les étapes (playbook)', texte: '1. Ranger le secret.\n2. Le lire.' },
    ]);
  });

  it('un « ## » dans un bloc de code ne coupe pas la section', () => {
    const md = '---\nid: "1"\n---\n\n## Le concept\n\n```\n## pas un titre\n```\n\nSuite.\n\n## Statut\n\nOK\n';
    expect(recipeSections(md)).toEqual([
      { titre: 'Le concept', texte: '```\n## pas un titre\n```\n\nSuite.' },
      { titre: 'Statut', texte: 'OK' },
    ]);
  });

  it('une recette sans section rend une liste vide', () => {
    expect(recipeSections('---\nid: "3"\n---\n')).toEqual([]);
  });
});

describe('recipeShow — une recette entière en données', () => {
  const input = { methodEntries: [secrets, brouillon], projectEntries: [declaree] };

  it('publie les champs du front-matter, la source résolue, les sections, selon le schéma', () => {
    const show = recipeShow('20261003164801823', input, scope);
    expect(show).not.toBeNull();
    expect(RecipeShowSchema.parse(show)).toEqual(show);
    expect(show).toMatchObject({
      schema_version: 1,
      id: '20261003164801823',
      title: 'Secrets au trousseau',
      makes: 'Un secret lu sans jamais le coller',
      status: 'ready',
      source: '~/git/vectorz',
      source_resolue: '/home/t/git/vectorz',
      composes: ['dns-ionos-mcp', 'page-attente'],
      home: 'central',
      created: '2026-10-03',
      updated: '2026-11-01',
      dir: 'recipes/secrets-trousseau.md',
      complete: true,
      missing: [],
      ici: true,
    });
    expect(show?.sections.map((s) => s.titre)).toEqual(['En clair', 'Les étapes (playbook)']);
  });

  it('un brouillon : source_resolue null, champs absents vides, champs manquants nommés', () => {
    expect(recipeShow('2', input, scope)).toMatchObject({
      source: '',
      source_resolue: null,
      composes: [],
      home: '',
      created: '',
      updated: '',
      complete: false,
      missing: ['makes', 'source', 'status'],
      ici: false,
    });
  });

  it('une recette que seul le projet déclare se publie aussi, sans section', () => {
    expect(recipeShow('3', input, scope)).toMatchObject({ id: '3', dir: '.vectorz/recipes/mienne', ici: true, sections: [] });
  });

  it('un id inconnu rend null : jamais une recette devinée', () => {
    expect(recipeShow('inconnu', input, scope)).toBeNull();
  });

  it('même source_resolue depuis le dossier principal (ici: true) et depuis un worktree (ici: false)', () => {
    const worktree = { ...scope, projectRoot: '/home/t/git/vectorz/.claude/worktrees/agent-1' };
    const principal = recipeShow('20261003164801823', input, scope);
    const depuisWorktree = recipeShow('20261003164801823', input, worktree);
    expect(principal?.source_resolue).toBe('/home/t/git/vectorz');
    expect(depuisWorktree?.source_resolue).toBe('/home/t/git/vectorz');
    expect([principal?.ici, depuisWorktree?.ici]).toEqual([true, false]);
  });
});

describe('le contrat publié (contracts/recipes/v1)', () => {
  const read = (file: string): unknown =>
    JSON.parse(readFileSync(new URL(`../../../contracts/recipes/v1/${file}`, import.meta.url), 'utf8'));

  it('les exemples rangés suivent leur schéma, en schema_version 1', () => {
    expect(RecipeShowSchema.parse(read('show.example.json')).schema_version).toBe(1);
    expect(RecipesContractSchema.parse(read('example.json')).schema_version).toBe(1);
  });
});
