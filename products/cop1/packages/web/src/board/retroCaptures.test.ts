/**
 * La règle unique de la pastille « décisions PO » (fiche 20261129175143477) : elle compte les propositions
 * que le PO doit ENCORE trancher (⏳), pas celles qu'il a déjà tranchées.
 */
import { describe, expect, it } from 'vitest';
import { type RetroAction, decideCommands, decisionsChip, pendingDecisions } from './retroCaptures.js';
import { isPublished } from './testing/methodPublished.js';

const action = (status: RetroAction['status']): RetroAction => ({ proposition: 'p', kind: 'regle', by: [], status, decision: '' });

describe('pendingDecisions', () => {
  it('ne compte que les propositions en attente, jamais les tranchées', () => {
    expect(pendingDecisions([action('✅'), action('❌'), action('⏳'), action('⏳')])).toBe(2);
    expect(pendingDecisions([action('✅'), action('❌')])).toBe(0);
    expect(pendingDecisions([])).toBe(0);
  });
});

describe('decisionsChip', () => {
  it('dit « 1 décision PO » ou « N décisions PO », avec une info-bulle qui dit la règle', () => {
    expect(decisionsChip([action('⏳')])).toEqual({ text: '1 décision PO', title: expect.stringMatching(/encore/) });
    expect(decisionsChip([action('⏳'), action('⏳'), action('✅')])?.text).toBe('2 décisions PO');
  });

  it('est absente quand tout est tranché ou que rien n’est publié', () => {
    expect(decisionsChip([action('✅'), action('❌')])).toBeUndefined();
    expect(decisionsChip([])).toBeUndefined();
  });
});

describe('decideCommands', () => {
  it('porte le chemin de la capture, le rang et la phrase à compléter, pour accepter comme pour écarter', () => {
    expect(decideCommands('docs/captures/2026-11-04-retro-a.md', 2)).toEqual({
      accept: 'ezk retro decide docs/captures/2026-11-04-retro-a.md 2 accept --decision "<ta décision>"',
      reject: 'ezk retro decide docs/captures/2026-11-04-retro-a.md 2 reject --decision "<ta décision>"',
    });
  });

  it('un chemin en kebab reste sans guillemets ; un chemin à espace ou à apostrophe est protégé pour le shell', () => {
    expect(decideCommands('docs/captures/a-b.md', 1).accept).toBe('ezk retro decide docs/captures/a-b.md 1 accept --decision "<ta décision>"');
    expect(decideCommands("docs/captures/l'été 1.md", 3).reject).toBe(`ezk retro decide 'docs/captures/l'\\''été 1.md' 3 reject --decision "<ta décision>"`);
  });

  it('les deux commandes existent côté méthode', () => {
    const { accept, reject } = decideCommands('docs/captures/x.md', 1);
    expect(isPublished(accept)).toBe(true);
    expect(isPublished(reject)).toBe(true);
  });
});
