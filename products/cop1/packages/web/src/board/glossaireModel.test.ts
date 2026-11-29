/**
 * glossaireModel — le glossaire publié par la méthode (fiche 20261129144920465) : la recherche, les mots
 * des verdicts, l'adresse d'un terme. Aucun texte de définition n'est écrit ici.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GLOSSAIRE_READING, type GlossaireTerm, VERDICT_WORD, filterTermes, termAnchor } from './glossaireModel.js';

const term = (over: Partial<GlossaireTerm> = {}): GlossaireTerm => ({
  terme: 'Sprint',
  enClair: 'Une période de travail courte.',
  ouIlJoue: 'écran Sprint',
  verdict: 'garder',
  scrum: '',
  conseil: '',
  renvois: [],
  ...over,
});

describe('GLOSSAIRE_READING — ce que le serveur local doit rendre', () => {
  it('lit /api/glossaire et accepte une liste de termes bien formés', () => {
    expect(GLOSSAIRE_READING.path).toBe('glossaire');
    expect(GLOSSAIRE_READING.field).toBe('glossaire');
    expect(GLOSSAIRE_READING.isUsable({ termes: [term()] })).toBe(true);
  });

  it('refuse une réponse sans liste, ou dont un terme est mal formé', () => {
    expect(GLOSSAIRE_READING.isUsable(null)).toBe(false);
    expect(GLOSSAIRE_READING.isUsable({})).toBe(false);
    expect(GLOSSAIRE_READING.isUsable({ termes: [] })).toBe(false);
    expect(GLOSSAIRE_READING.isUsable({ termes: [{ terme: 'Sprint' }] })).toBe(false);
    expect(GLOSSAIRE_READING.isUsable({ termes: [term({ verdict: 'jeter' as unknown as 'garder' })] })).toBe(false);
    expect(GLOSSAIRE_READING.isUsable({ termes: [term({ renvois: 'Lot' as unknown as string[] })] })).toBe(false);
  });
});

describe('filterTermes — la recherche porte sur le terme et la définition', () => {
  const liste = [term(), term({ terme: 'Lot', enClair: "L'ensemble des fiches d'un sprint." }), term({ terme: 'Gate', enClair: 'Un point de contrôle bloquant.' })];

  it('une requête vide garde tout, dans l’ordre publié', () => {
    expect(filterTermes(liste, '').map((t) => t.terme)).toEqual(['Sprint', 'Lot', 'Gate']);
    expect(filterTermes(liste, '   ').map((t) => t.terme)).toEqual(['Sprint', 'Lot', 'Gate']);
  });

  it('trouve par le terme, par la définition, sans tenir compte de la casse ni des accents', () => {
    expect(filterTermes(liste, 'gate').map((t) => t.terme)).toEqual(['Gate']);
    expect(filterTermes(liste, 'CONTROLE').map((t) => t.terme)).toEqual(['Gate']);
    expect(filterTermes(liste, 'sprint').map((t) => t.terme)).toEqual(['Sprint', 'Lot']);
  });

  it('ne cherche ni dans le conseil ni dans le lieu : la recherche dit « terme et définition »', () => {
    const l = [term({ terme: 'Gate', conseil: 'dire jalon', ouIlJoue: 'écran Process' })];
    expect(filterTermes(l, 'jalon')).toEqual([]);
    expect(filterTermes(l, 'process')).toEqual([]);
  });
});

describe('VERDICT_WORD — les mots des verdicts que le contrat publie', () => {
  it('« garder » n’a pas de pastille ; les autres verdicts ont un mot en français', () => {
    expect(VERDICT_WORD.garder).toBeNull();
    expect(VERDICT_WORD.traduire).toBe('à dire autrement');
    expect(VERDICT_WORD.supprimer).toBe('à éviter');
  });

  it('couvre exactement les verdicts du schéma de la méthode', () => {
    // `__dirname` plutôt que `import.meta.url` : sous jsdom, cette URL n'est pas un chemin `file:`.
    const schema = JSON.parse(readFileSync(join(__dirname, '..', '..', '..', '..', '..', 'mega-city', 'contracts', 'glossaire', 'v1', 'schema.json'), 'utf8'));
    const verdicts: string[] = schema.properties.termes.items.properties.verdict.enum;
    expect(Object.keys(VERDICT_WORD).sort()).toEqual([...verdicts].sort());
  });
});

describe('termAnchor — l’adresse d’un terme, pour que « Renvois » y fasse défiler', () => {
  it('est stable, sans espace, et distingue deux termes', () => {
    expect(termAnchor('Prête (ready)')).toBe(termAnchor('Prête (ready)'));
    expect(termAnchor('Prête (ready)')).not.toMatch(/\s/);
    expect(termAnchor('Lot')).not.toBe(termAnchor('Sprint'));
  });
});
