/**
 * La règle unique de la pastille « décisions PO » (fiche 20261129175143477) : elle compte les propositions
 * que le PO doit ENCORE trancher (⏳), pas celles qu'il a déjà tranchées.
 */
import { describe, expect, it } from 'vitest';
import { type RetroAction, decisionsChip, pendingDecisions } from './retroCaptures.js';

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
