/**
 * sprint-reports-since — ce que la méthode a mené dans un projet (fiche 20261102104443762) : le compte des
 * comptes rendus de sprint et des captures de rétro. Ce qu'une rétro relit se teste dans `retro-sprints.test.ts`
 * (fiche 20261114131614801). Cœur PUR : noms injectés.
 */
import { describe, expect, it } from 'vitest';
import { countHistory } from '../core/sprint-reports-since.js';

const R = (d: string, slug: string) => `${d}-sprint-${slug}.md`;
const C = (d: string, slug: string) => `${d}-retro-${slug}.md`;

describe('countHistory — ce que la méthode a mené (fiche 20261102104443762)', () => {
  it('compte les comptes rendus de sprint et les captures de rétro, au bon format seulement', () => {
    const reports = [R('2026-10-08', 'a'), R('2026-10-09', 'b'), 'README.md', '2026-10-08-retro-x.md'];
    const captures = [C('2026-10-09', 'r'), '2026-10-09-panel-x.md', 'notes.md'];
    expect(countHistory(captures, reports)).toEqual({ sprints: 2, retros: 1 });
  });

  it('un projet sans compte rendu ni rétro compte un vrai zéro', () => {
    expect(countHistory([], [])).toEqual({ sprints: 0, retros: 0 });
  });
});
