/**
 * retro-sprints — le lien rétro → sprints (fiche 20261114131614801). Cœur PUR : noms et captures injectés.
 *
 * Une capture nomme les sprints qu'elle a relus (`sprints: [<slug>…]`) ; la méthode en tire ce qu'il
 * reste à relire, refuse un sprint déjà relu, et publie pour chaque sprint la capture qui l'a relu.
 */
import { describe, expect, it } from 'vitest';
import { parseRetroCapture } from '../core/retro-capture.js';
import { citationsOf, reportsToReread, resolveScope, unknownSprints } from '../core/retro-sprints.js';

const R = (d: string, slug: string) => `${d}-sprint-${slug}.md`;
const cap = (file: string, date: string, sprints: string[], relectures: string[] = []) => ({ file, date, sprints, relectures });

const head = (extra: string): string => `---
type: retro
date: 2026-11-04
theme: "t"
scope: "s"
${extra}
actions:
  - proposition: "p"
    kind: action
    status: ⏳
---
corps`;

describe('parseRetroCapture — l’en-tête sprints', () => {
  it('lit sprints et relectures ; sans le champ, la capture reste valide et « non tracée »', () => {
    const traced = parseRetroCapture('c.md', head('sprints: [a, b]\nrelectures: [b]'));
    expect(traced.problems).toEqual([]);
    expect(traced.capture?.sprints).toEqual(['a', 'b']);
    expect(traced.capture?.relectures).toEqual(['b']);
    const old = parseRetroCapture('c.md', head(''));
    expect(old.problems).toEqual([]);
    expect(old.capture?.sprints).toEqual([]);
  });

  it('refuse une liste mal formée, un doublon, une relecture hors sprints', () => {
    expect(parseRetroCapture('c.md', head('sprints: a')).problems[0]?.where).toBe('sprints');
    expect(parseRetroCapture('c.md', head('sprints: [a, a]')).problems[0]?.where).toBe('sprints');
    expect(parseRetroCapture('c.md', head('sprints: [a]\nrelectures: [z]')).problems[0]?.where).toBe('relectures');
  });
});

describe('unknownSprints', () => {
  it('nomme les slugs sans compte rendu dans docs/sprints/', () => {
    const reports = [R('2026-11-04', 'a'), R('2026-11-05', 'b')];
    expect(unknownSprints(['a', 'zzz'], reports)).toEqual(['zzz']);
  });
});

describe('citationsOf', () => {
  it('rend, par sprint, la plus ancienne capture qui le cite', () => {
    const m = citationsOf([cap('2.md', '2026-11-05', ['a']), cap('1.md', '2026-11-04', ['a', 'b'])]);
    expect(m.get('a')).toBe('1.md');
    expect(m.get('b')).toBe('1.md');
  });
});

describe('reportsToReread', () => {
  const reports = [R('2026-11-04', 'a'), R('2026-11-04', 'b'), R('2026-11-05', 'c')];

  it('écarte un compte rendu cité, même le jour d’une capture (plus de compromis « même jour »)', () => {
    expect(reportsToReread([cap('x.md', '2026-11-04', ['a'])], reports)).toEqual([R('2026-11-04', 'b'), R('2026-11-05', 'c')]);
  });

  it('une capture non tracée garde la borne de date : ce qui la précède est supposé relu', () => {
    const old = R('2026-10-01', 'vieux');
    expect(reportsToReread([cap('x.md', '2026-11-04', [])], [old, ...reports])).toEqual(reports);
  });

  it('une capture tracée ne borne rien : un sprint plus ancien jamais cité reste à relire', () => {
    const old = R('2026-10-01', 'vieux');
    expect(reportsToReread([cap('x.md', '2026-11-04', ['a'])], [old, ...reports])).toEqual([old, R('2026-11-04', 'b'), R('2026-11-05', 'c')]);
  });

  it('sans capture : tous les comptes rendus, triés ; ignore les noms hors format', () => {
    expect(reportsToReread([], ['README.md', R('2026-11-05', 'c'), R('2026-11-04', 'a')])).toEqual([R('2026-11-04', 'a'), R('2026-11-05', 'c')]);
  });
});

describe('resolveScope', () => {
  const reports = [R('2026-11-04', 'a'), R('2026-11-04', 'b'), R('2026-11-05', 'c')];
  const captures = [cap('docs/captures/2026-11-04-retro-x.md', '2026-11-04', ['a'])];

  it('relit exactement les sprints nommés, qu’ils se suivent ou non', () => {
    const r = resolveScope(captures, reports, ['c', 'b'], false);
    expect(r.reports).toEqual([R('2026-11-04', 'b'), R('2026-11-05', 'c')]);
    expect(r.refused).toEqual([]);
    expect(r.unknown).toEqual([]);
  });

  it('refuse un sprint déjà relu en nommant la capture', () => {
    const r = resolveScope(captures, reports, ['a', 'b'], false);
    expect(r.refused).toEqual([{ slug: 'a', capture: 'docs/captures/2026-11-04-retro-x.md' }]);
    expect(r.reports).toEqual([]);
  });

  it('une relecture volontaire passe et se note', () => {
    const r = resolveScope(captures, reports, ['a'], true);
    expect(r.refused).toEqual([]);
    expect(r.reports).toEqual([R('2026-11-04', 'a')]);
    expect(r.relectures).toEqual(['a']);
  });

  it('nomme un slug sans compte rendu', () => {
    expect(resolveScope(captures, reports, ['nope'], false).unknown).toEqual(['nope']);
  });
});
