/**
 * Le verdict structuré du pack de revue, `method-review@0.2` (fiche 20261114131615719) :
 * contrat, rendu de l'en-tête, entrées sans écrasement.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CONTRACT_URI, type ReviewPack, validateReviewPack } from '../contract.js';
import { createMarkdownFileEmitter } from '../emitters/markdown-file.js';
import { render } from '../render.js';

type Judged = 'approved' | 'changes-requested';

function pack(status: Judged | 'ready-for-review', relecteur?: string): ReviewPack {
  const verdict = status === 'approved' ? 'GO' : status === 'changes-requested' ? 'NO-GO' : null;
  return {
    frontMatter: {
      schema: CONTRACT_URI,
      fiche: '0183',
      branch: 'feat/0183-pack-review-markdown-first',
      product: 'mega-city',
      method: { name: 'ezk-sprint', version: '0.1.0' },
      status,
      verdict,
      relecteur,
      date: '2026-11-29',
      criteres: verdict === null ? [] : [{ n: 1, prouve: true, preuve: 'test vert' }],
      created: '2026-11-29',
    },
    sections: {
      resume: 'Résumé.',
      rendus: [],
      matriceValidation: 'CI ✅',
      aTester: 'pnpm test',
      provisioning: 'pnpm test',
    },
  };
}

describe('contrat method-review@0.2', () => {
  it('porte la version 0.2', () => {
    expect(CONTRACT_URI).toBe('method-review@0.2');
  });

  it('accepte approved + GO et changes-requested + NO-GO', () => {
    expect(() => validateReviewPack(pack('approved', 'ezk-reviewer'))).not.toThrow();
    expect(() => validateReviewPack(pack('changes-requested', 'ezk-reviewer'))).not.toThrow();
    expect(() => validateReviewPack(pack('ready-for-review'))).not.toThrow();
  });

  it('refuse approved avec NO-GO, changes-requested avec GO, et un verdict sur un statut non jugé', () => {
    const wrongNoGo = pack('approved', 'ezk-reviewer');
    wrongNoGo.frontMatter.verdict = 'NO-GO';
    expect(() => validateReviewPack(wrongNoGo)).toThrow(/approved.*GO/);

    const wrongGo = pack('changes-requested', 'ezk-reviewer');
    wrongGo.frontMatter.verdict = 'GO';
    expect(() => validateReviewPack(wrongGo)).toThrow(/changes-requested.*NO-GO/);

    const waiting = pack('ready-for-review', 'ezk-reviewer');
    waiting.frontMatter.verdict = 'GO';
    expect(() => validateReviewPack(waiting)).toThrow(/ready-for-review.*nul/);
  });

  it('refuse un statut jugé sans verdict', () => {
    const none = pack('approved', 'ezk-reviewer');
    none.frontMatter.verdict = null;
    expect(() => validateReviewPack(none)).toThrow(/verdict/);
  });

  it("exige un relecteur avec un verdict, et un nom sans chemin", () => {
    expect(() => validateReviewPack(pack('approved'))).toThrow(/relecteur/);
    expect(() => validateReviewPack(pack('approved', '../evil'))).toThrow(/relecteur/);
  });

  it('refuse une date mal formée et un critère mal formé', () => {
    const badDate = pack('approved', 'ezk-reviewer');
    badDate.frontMatter.date = 'hier';
    expect(() => validateReviewPack(badDate)).toThrow(/date/);

    const badCritere = pack('approved', 'ezk-reviewer');
    // @ts-expect-error critère délibérément incomplet
    badCritere.frontMatter.criteres = [{ n: 1 }];
    expect(() => validateReviewPack(badCritere)).toThrow(/critère/);
  });
});

describe('render — en-tête du verdict', () => {
  it('écrit verdict, relecteur, date et critères', () => {
    const judged = pack('approved', 'ezk-reviewer');
    judged.frontMatter.criteres = [
      { n: 1, prouve: true, preuve: 'test "vert"' },
      { n: 2, prouve: false, preuve: 'manque la gate' },
    ];
    expect(render(judged)).toContain(
      'verdict: GO\nrelecteur: "ezk-reviewer"\ndate: "2026-11-29"\ncriteres:\n  - n: 1\n    prouve: true\n    preuve: "test \\"vert\\""\n  - n: 2\n    prouve: false',
    );
  });

  it("écrit un verdict nul, sans relecteur, tant que personne n'a jugé", () => {
    const text = render(pack('ready-for-review'));
    expect(text).toContain('verdict: null\ndate: "2026-11-29"\ncriteres: []');
    expect(text).not.toContain('relecteur');
  });
});

describe('émetteur markdown — sans écrasement', () => {
  let reviewsRoot: string;
  beforeEach(() => {
    reviewsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'review-entries-'));
  });
  afterEach(() => {
    fs.rmSync(reviewsRoot, { recursive: true, force: true });
  });

  const dir = () => path.join(reviewsRoot, '0183-pack-review-markdown-first');
  const at = (iso: string) => () => new Date(iso);
  const read = (name: string) => fs.readFileSync(path.join(dir(), name), 'utf-8');

  it('écrit une entrée par relecteur et par lancement ; REVIEW.md reste la dernière', () => {
    createMarkdownFileEmitter({ reviewsRoot, now: at('2026-11-29T10:00:00Z') }).emit(pack('changes-requested', 'ezk-reviewer'));
    createMarkdownFileEmitter({ reviewsRoot, now: at('2026-11-29T11:30:05Z') }).emit(pack('approved', 'ezk-reviewer'));
    createMarkdownFileEmitter({ reviewsRoot, now: at('2026-11-29T11:30:05Z') }).emit(pack('approved', 'codex'));

    expect(fs.readdirSync(dir()).sort()).toEqual([
      'REVIEW-codex-20261129-113005.md',
      'REVIEW-ezk-reviewer-20261129-100000.md',
      'REVIEW-ezk-reviewer-20261129-113005.md',
      'REVIEW.md',
      'assets',
    ]);
    expect(read('REVIEW-ezk-reviewer-20261129-100000.md')).toContain('verdict: NO-GO');
    expect(read('REVIEW.md')).toContain('relecteur: "codex"');
  });

  it('départage deux lancements du même relecteur dans la même seconde, sans rien écraser', () => {
    const emitter = createMarkdownFileEmitter({ reviewsRoot, now: at('2026-11-29T10:00:00Z') });
    emitter.emit(pack('changes-requested', 'ezk-reviewer'));
    emitter.emit(pack('approved', 'ezk-reviewer'));

    expect(read('REVIEW-ezk-reviewer-20261129-100000.md')).toContain('verdict: NO-GO');
    expect(read('REVIEW-ezk-reviewer-20261129-100000-2.md')).toContain('verdict: GO');
  });

  it('un NO-GO écrit un pack comme un GO, et retourne le chemin de son entrée', () => {
    const written = createMarkdownFileEmitter({ reviewsRoot, now: at('2026-11-29T10:00:00Z') }).emit(
      pack('changes-requested', 'ezk-reviewer'),
    );
    expect(written).toBe(path.join(dir(), 'REVIEW-ezk-reviewer-20261129-100000.md'));
    expect(read('REVIEW.md')).toContain('status: changes-requested');
  });

  it("un pack en attente de relecteur n'écrit que REVIEW.md", () => {
    createMarkdownFileEmitter({ reviewsRoot }).emit(pack('ready-for-review'));
    expect(fs.readdirSync(dir()).sort()).toEqual(['REVIEW.md', 'assets']);
  });
});
