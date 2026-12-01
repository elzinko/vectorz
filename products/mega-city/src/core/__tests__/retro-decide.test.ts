/**
 * Trancher une proposition de rétro (fiche 20261130184137614) : la décision du PO s'écrit sur la ligne de
 * la proposition, rien d'autre ne bouge. Pur : on compare des textes.
 */
import { describe, expect, it } from 'vitest';
import { parseRetroCapture } from '../retro-capture.js';
import { decideProposal, writtenProblem } from '../retro-decide.js';

const FILE = '2026-11-30-retro-essai.md';
const TODAY = '2026-12-02';

const HEAD = `---
type: retro
date: 2026-11-30
theme: "Un thème"   # un commentaire à garder
scope: "Un périmètre"
participants: [dev, po]
actions:
  - proposition: "Première, déjà tranchée"
    kind: feature
    by: [dev]
    status: ✅
    decision: "Retenue par le PO : fiche créée."
    date: 2026-11-28
  - proposition: "Deuxième, en attente"
    kind: regle
    target: projet
    by: [qualite, architecture]
    status: ⏳
  - proposition: "Troisième, en attente, avec un commentaire"
    kind: action
    status: ⏳   # à voir vite
  - proposition: "Quatrième, écartée"
    kind: spike
    status: ❌
    decision: "Écartée : trop tôt."
    date: 2026-11-29
---

**En clair :** le récit ne bouge pas.

## 1 · Les faits
Texte du récit, avec des \`status: ⏳\` en prose qui ne sont pas l'en-tête.
`;

const lines = (text: string): string[] => text.split('\n');
const changed = (before: string, after: string): number[] => {
  const a = lines(before);
  const b = lines(after);
  return b.flatMap((line, i) => (a[i] !== line ? [i] : []));
};

const ok = (result: ReturnType<typeof decideProposal>) => {
  if (!result.ok) throw new Error(`refus inattendu : ${result.message}`);
  return result;
};

describe('decideProposal — écrire la décision', () => {
  it('accepte une proposition en attente : status, decision et date, et rien d’autre', () => {
    const done = ok(decideProposal({ markdown: HEAD, rank: 2, verdict: 'accept', decision: 'Retenue : fiche à créer.', today: TODAY, force: false }));
    expect(done.status).toBe('✅');
    const after = done.markdown;
    expect(parseRetroCapture(FILE, after).problems).toEqual([]);
    const action = parseRetroCapture(FILE, after).capture?.actions[1];
    expect(action).toMatchObject({ status: '✅', decision: 'Retenue : fiche à créer.', date: TODAY });
    // Hors de ces trois lignes, le fichier est identique à l'octet près.
    const expected = HEAD.replace(
      '    kind: regle\n    target: projet\n    by: [qualite, architecture]\n    status: ⏳\n',
      `    kind: regle\n    target: projet\n    by: [qualite, architecture]\n    status: ✅\n    decision: "Retenue : fiche à créer."\n    date: ${TODAY}\n`,
    );
    expect(after).toBe(expected);
  });

  it('écarte une proposition : ❌, avec la phrase du PO', () => {
    const done = ok(decideProposal({ markdown: HEAD, rank: 2, verdict: 'reject', decision: 'Écartée : déjà couverte.', today: TODAY, force: false }));
    expect(done.status).toBe('❌');
    expect(parseRetroCapture(FILE, done.markdown).capture?.actions[1]).toMatchObject({ status: '❌', decision: 'Écartée : déjà couverte.', date: TODAY });
  });

  it('garde le commentaire de fin de ligne du status et tout le reste à l’octet près', () => {
    const done = ok(decideProposal({ markdown: HEAD, rank: 3, verdict: 'accept', decision: 'Oui.', today: TODAY, force: false }));
    expect(done.markdown).toContain('    status: ✅   # à voir vite\n    decision: "Oui."\n    date: 2026-12-02\n');
    expect(done.markdown).toContain('theme: "Un thème"   # un commentaire à garder');
    expect(done.markdown.endsWith(HEAD.slice(HEAD.indexOf('---\n\n**En clair')))).toBe(true);
  });

  it('ne touche pas aux autres propositions (même celles qui portent déjà une décision)', () => {
    const done = ok(decideProposal({ markdown: HEAD, rank: 3, verdict: 'reject', decision: 'Non.', today: TODAY, force: false }));
    const [first, second, , fourth] = parseRetroCapture(FILE, done.markdown).capture?.actions ?? [];
    const [firstBefore, secondBefore, , fourthBefore] = parseRetroCapture(FILE, HEAD).capture?.actions ?? [];
    expect([first, second, fourth]).toEqual([firstBefore, secondBefore, fourthBefore]);
    expect(changed(HEAD, done.markdown).length).toBeGreaterThan(0);
  });

  it('écrit une phrase à guillemets, à accents et à deux-points sans casser l’en-tête', () => {
    const phrase = 'Retenue par le PO : « fiche » "créée" \\ à voir # plus tard';
    const done = ok(decideProposal({ markdown: HEAD, rank: 2, verdict: 'accept', decision: phrase, today: TODAY, force: false }));
    expect(parseRetroCapture(FILE, done.markdown).capture?.actions[1]?.decision).toBe(phrase);
  });

  it('garde les fins de ligne d’un fichier CRLF', () => {
    const crlf = HEAD.replace(/\n/g, '\r\n');
    const done = ok(decideProposal({ markdown: crlf, rank: 2, verdict: 'accept', decision: 'Oui.', today: TODAY, force: false }));
    expect(done.markdown.replace(/\r\n/g, '')).not.toContain('\n');
    expect(parseRetroCapture(FILE, done.markdown).problems).toEqual([]);
  });

  it('une proposition à la fin de la liste : la décision s’insère avant la fin de l’en-tête', () => {
    const last = HEAD.replace(/  - proposition: "Quatrième[\s\S]*?date: 2026-11-29\n/, '  - proposition: "Quatrième, en attente"\n    kind: spike\n    status: ⏳\n');
    const done = ok(decideProposal({ markdown: last, rank: 4, verdict: 'accept', decision: 'Oui.', today: TODAY, force: false }));
    expect(parseRetroCapture(FILE, done.markdown).capture?.actions[3]).toMatchObject({ status: '✅', decision: 'Oui.', date: TODAY });
    expect(done.markdown).toContain(`    date: ${TODAY}\n---\n`);
  });
});

describe('decideProposal — les refus', () => {
  const base = { markdown: HEAD, rank: 2, verdict: 'accept' as const, decision: 'Oui.', today: TODAY, force: false };

  it('un rang hors de la liste (0, trop grand)', () => {
    for (const rank of [0, 5, -1, 1.5]) {
      const r = decideProposal({ ...base, rank });
      expect(r.ok, String(rank)).toBe(false);
      if (!r.ok) expect(r.message).toMatch(/rang/);
    }
  });

  it('une proposition déjà tranchée, ✅ comme ❌, sauf --force', () => {
    for (const rank of [1, 4]) {
      const r = decideProposal({ ...base, rank });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).toMatch(/déjà tranchée/);
    }
  });

  it('--force réécrit une proposition déjà tranchée : les trois valeurs changent, rien d’autre', () => {
    const done = ok(decideProposal({ ...base, rank: 1, verdict: 'reject', decision: 'Finalement non.', force: true }));
    const action = parseRetroCapture(FILE, done.markdown).capture?.actions[0];
    expect(action).toMatchObject({ status: '❌', decision: 'Finalement non.', date: TODAY });
    expect(lines(HEAD).filter((l) => !lines(done.markdown).includes(l))).toEqual(['    status: ✅', '    decision: "Retenue par le PO : fiche créée."', '    date: 2026-11-28']);
  });

  it('une décision vide ou faite d’espaces', () => {
    for (const decision of ['', '   ', '\n']) {
      const r = decideProposal({ ...base, decision });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).toMatch(/--decision/);
    }
  });

  it('une capture dont l’en-tête est illisible : refus, la capture est nommée', () => {
    const r = decideProposal({ ...base, markdown: 'pas d’en-tête' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/en-tête/);
  });
});

// Revue adverse : une `decision` écrite sur plusieurs lignes doit se remplacer proprement (`--force`).
describe('decideProposal — --force sur une décision multi-ligne', () => {
  const entry = (decisionBlock: string, tail = '    date: 2026-11-28\n'): string => `---
type: retro
date: 2026-11-30
theme: "Un thème"
scope: "Un périmètre"
actions:
  - proposition: "Première"
    kind: feature
    status: ✅
${decisionBlock}${tail}  - proposition: "Seconde"
    kind: action
    status: ⏳
---

Récit.
`;
  const BLOCKS: Record<string, string> = {
    'bloc |': '    decision: |\n      Retenue par le PO,\n      fiche créée.\n',
    'bloc >': '    decision: >\n      Retenue par le PO,\n      fiche créée.\n',
    'bloc |- (sans retour final)': '    decision: |-\n      Une\n      deux\n',
    'guillemets sur deux lignes': '    decision: "Retenue par le PO,\n      fiche créée."\n',
    'scalaire nu replié': '    decision: Retenue par le PO,\n      fiche créée\n',
  };
  const force = (markdown: string) => decideProposal({ markdown, rank: 1, verdict: 'reject', decision: 'Finalement écartée.', today: TODAY, force: true });
  const second = (text: string): string => text.slice(text.indexOf('  - proposition: "Seconde"'));

  for (const [name, block] of Object.entries(BLOCKS)) {
    it(`${name} : la capture se relit, seule l'entrée visée change`, () => {
      const before = entry(block);
      expect(parseRetroCapture(FILE, before).problems).toEqual([]);
      const done = ok(force(before));
      const parsed = parseRetroCapture(FILE, done.markdown);
      expect(parsed.problems).toEqual([]);
      expect(parsed.capture?.actions[0]).toMatchObject({ status: '❌', decision: 'Finalement écartée.', date: TODAY });
      expect(parsed.capture?.actions[1]).toMatchObject({ status: '⏳' });
      expect(second(done.markdown)).toBe(second(before));
    });
  }

  it('decision est la dernière clé de l’entrée ET de l’en-tête : la capture se relit', () => {
    const before = `---
type: retro
date: 2026-11-30
theme: "T"
scope: "S"
actions:
  - proposition: "Seule"
    kind: feature
    status: ✅
    date: 2026-11-28
    decision: |
      Retenue,
      sur deux lignes.
---

Récit.
`;
    expect(parseRetroCapture(FILE, before).problems).toEqual([]);
    const done = ok(force(before));
    expect(parseRetroCapture(FILE, done.markdown).capture?.actions[0]).toMatchObject({ status: '❌', decision: 'Finalement écartée.', date: TODAY });
    expect(done.markdown.endsWith('---\n\nRécit.\n')).toBe(true);
  });

});

describe('writtenProblem — le filet : on relit ce qu’on a écrit', () => {
  const done = (): string => ok(decideProposal({ markdown: HEAD, rank: 2, verdict: 'accept', decision: 'Oui.', today: TODAY, force: false })).markdown;
  const expected = { rank: 2, status: '✅' as const, decision: 'Oui.', date: TODAY };

  it('ne dit rien d’un résultat conforme', () => {
    expect(writtenProblem(HEAD, done(), expected)).toBeUndefined();
  });

  it('refuse un résultat qui ne se lit plus', () => {
    expect(writtenProblem(HEAD, done().replace('    decision: "Oui."\n', '    decision: "Oui."    date: x\n'), expected)).toMatch(/ne se relit pas/);
  });

  it('refuse une entrée visée qui ne porte pas statut, décision et date attendus', () => {
    expect(writtenProblem(HEAD, done().replace('    decision: "Oui."', '    decision: "Autre"'), expected)).toMatch(/proposition 2/);
  });

  it('refuse un résultat où une AUTRE entrée a changé', () => {
    expect(writtenProblem(HEAD, done().replace('Retenue par le PO : fiche créée.', 'Changée'), expected)).toMatch(/proposition 1/);
  });
});
