/**
 * La seule validation d'identifiant des relais à la demande (fiches 20261129134050107 et
 * 20261129134050138) : liste blanche de caractères, longueur bornée, genre dans une liste fermée.
 */
import { describe, expect, it } from 'vitest';
import { isLawGenre, validateIdentifier } from './ezkIdentifier.js';

describe('validateIdentifier', () => {
  it.each([
    '20261129134050138',
    '0050',
    'agent-ops/pipe-garde-le-code-de-sortie',
    'typescript-2026/strict-config',
    'cop1-target',
    'a.b_c-d',
  ])('accepte %s', (id) => {
    expect(validateIdentifier(id)).toEqual({ ok: true, id });
  });

  it.each([
    ['vide', ''],
    ['absent', null],
    ['un espace', 'a b'],
    ['un point-virgule', 'a;rm'],
    ['un retour à la ligne', 'a\nb'],
    ['une option', '--root'],
    ['un tiret en tête', '-x'],
    ['une remontée', '../x'],
    ['une remontée au milieu', 'a/../b'],
    ['un chemin absolu', '/etc/passwd'],
    ['une double barre', 'a//b'],
    ['une barre finale', 'a/'],
    ['un caractère accentué', 'règle'],
    ['un dollar', '$(id)'],
    ['trop long', 'a'.repeat(121)],
  ])('refuse %s, avec une phrase claire', (_nom, id) => {
    const result = validateIdentifier(id);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/identifiant/i);
  });

  it('accepte la longueur maximale', () => {
    expect(validateIdentifier('a'.repeat(120)).ok).toBe(true);
  });
});

describe('isLawGenre', () => {
  it('connaît trois genres, pas un de plus', () => {
    expect(['regle', 'bundle', 'profile'].every(isLawGenre)).toBe(true);
    expect(['skill', 'agent', '', 'regle ', 'REGLE', null].some(isLawGenre)).toBe(false);
  });
});
