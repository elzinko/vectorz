/**
 * Capture de rétro (fiche 0080) : l'extracteur du trio gabarit + extracteur + rendu.
 *
 * En clair : chaque rétro laisse une capture dans `docs/captures/`. Son en-tête YAML liste les
 * décisions. Ce test vérifie que le format se lit sans ambiguïté, que les refus nomment le champ
 * fautif, et que les vraies captures du dépôt respectent le format.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  captureNameProblem,
  isRetroCaptureName,
  parseRetroCapture,
  promesseReferenceProblems,
  readabilityProblems,
  renderCaptures,
  type RetroCapture,
} from '../retro-capture.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../../..');
const capturesDir = join(repoRoot, 'docs', 'captures');
const MODEL = '2026-07-18-retro-cinq-sprints.md';

const ACTION_OK = `  - proposition: "Vérifier avant de citer"
    kind: regle
    target: global
    by: [architecture, qualite]
    status: ✅
    decision: "Adoptée, obligatoire"
    date: 2026-10-01`;

function capture(actions: string = ACTION_OK, head: Record<string, string> = {}): string {
  const fields = {
    type: 'retro',
    date: '2026-10-01',
    theme: '"Un thème"',
    scope: '"Un périmètre"',
    ...head,
  };
  const top = Object.entries(fields)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
  return `---\n${top}\nactions:\n${actions}\n---\n\n# Corps\n`;
}

const problemsOf = (md: string): string[] =>
  parseRetroCapture('x-retro.md', md).problems.map((p) => `${p.where} — ${p.message}`);

/** Le champ fautif de la première action, tel que le message le nomme (avec la proposition). */
const A0 = /actions\[0\] \(« Vérifier avant de citer »\)/.source;
const at = (field: string, rest: string): RegExp => new RegExp(`${A0}\\.${field} — ${rest}`);

describe('parseRetroCapture — une capture valide', () => {
  it('lit la méta et les actions', () => {
    const { capture: c, problems } = parseRetroCapture('x-retro.md', capture());
    expect(problems).toEqual([]);
    expect(c).toMatchObject({ date: '2026-10-01', theme: 'Un thème', scope: 'Un périmètre' });
    expect(c?.actions).toEqual([
      {
        proposition: 'Vérifier avant de citer',
        kind: 'regle',
        target: 'global',
        by: ['architecture', 'qualite'],
        status: '✅',
        decision: 'Adoptée, obligatoire',
        date: '2026-10-01',
        mesure: '',
      },
    ]);
  });

  it('publie la mesure d’une proposition quand l’en-tête la porte, vide sinon', () => {
    const withMesure = `${ACTION_OK}\n    mesure: "0 push qui emporte des commits d'autrui sur 5 runs"`;
    const { capture: c, problems } = parseRetroCapture('x-retro.md', capture(withMesure));
    expect(problems).toEqual([]);
    expect(c?.actions[0]?.mesure).toBe("0 push qui emporte des commits d'autrui sur 5 runs");
    expect(parseRetroCapture('x-retro.md', capture()).capture?.actions[0]?.mesure).toBe('');
  });

  it('refuse une mesure qui n’est pas un texte, en nommant le champ', () => {
    const bad = `${ACTION_OK}\n    mesure: [1, 2]`;
    expect(problemsOf(capture(bad))).toEqual([expect.stringMatching(at('mesure', 'texte attendu'))]);
  });

  it('accepte une feature sans cible et une action en attente sans date', () => {
    const actions = `  - proposition: "Une feature"
    kind: feature
    status: ⏳
  - proposition: "Une règle ciblée"
    kind: regle
    target: skill:ezk-dev
    status: ⏳`;
    expect(problemsOf(capture(actions))).toEqual([]);
  });

  it('accepte la cible projet : la règle reste dans le projet de la capture', () => {
    const actions = `  - proposition: "Une règle de ce projet seulement"
    kind: regle
    target: projet
    status: ⏳`;
    expect(problemsOf(capture(actions))).toEqual([]);
  });

  it("accepte les cibles agent:<nom> et skill:<nom>, et un statut suivi du sélecteur U+FE0F", () => {
    const actions = `  - proposition: "Cible agent"
    kind: regle
    target: agent:ezk-reviewer
    status: "❌️"
    decision: "Écartée"
    date: 2026-10-01`;
    expect(problemsOf(capture(actions))).toEqual([]);
  });
});

describe('parseRetroCapture — les refus nomment le fichier et le champ', () => {
  it("refuse un fichier sans en-tête", () => {
    const { capture: c, problems } = parseRetroCapture('x-retro.md', '# Juste un récit\n');
    expect(c).toBeUndefined();
    expect(problems[0]).toMatchObject({ file: 'x-retro.md', where: 'en-tête' });
  });

  it("refuse un en-tête qui n'est pas du YAML", () => {
    expect(problemsOf('---\nactions: [oups\n---\n')[0]).toMatch(/^en-tête — YAML/);
  });

  it("refuse un type autre que retro, une date impossible et un thème vide", () => {
    const out = problemsOf(capture(ACTION_OK, { type: 'panel', date: '2026-13-40', theme: '""' }));
    expect(out.join('\n')).toMatch(/type — attendu « retro »/);
    expect(out.join('\n')).toMatch(/date — AAAA-MM-JJ/);
    expect(out.join('\n')).toMatch(/theme — texte non vide/);
  });

  it('refuse une rétro sans aucune action', () => {
    const md = '---\ntype: retro\ndate: 2026-10-01\ntheme: t\nscope: s\nactions: []\n---\n';
    expect(problemsOf(md).join('\n')).toMatch(/actions — au moins une/);
  });

  it('refuse un statut inconnu', () => {
    const bad = ACTION_OK.replace('status: ✅', 'status: oui');
    expect(problemsOf(capture(bad)).join('\n')).toMatch(at('status', '✅, ❌ ou ⏳'));
  });

  it('refuse un kind inconnu', () => {
    const bad = ACTION_OK.replace('kind: regle', 'kind: idee');
    expect(problemsOf(capture(bad)).join('\n')).toMatch(at('kind', 'regle, feature, action, spike ou recette'));
  });

  it('refuse une règle sans cible, ou avec une cible mal formée', () => {
    const sans = ACTION_OK.replace('    target: global\n', '');
    expect(problemsOf(capture(sans)).join('\n')).toMatch(at('target', 'une règle porte une cible'));
    for (const mauvaise of ['agent:', 'skill:Ezk Dev', 'tout-le-monde', 'projet:muti', 'Projet']) {
      const bad = ACTION_OK.replace('target: global', `target: "${mauvaise}"`);
      expect(problemsOf(capture(bad)).join('\n'), mauvaise).toMatch(at('target', 'global, projet, agent:<nom> ou skill:<nom>'));
    }
  });

  it('refuse un ✅ ou un ❌ sans décision, ou sans date : la case n’est jamais pré-remplie à moitié', () => {
    const sansDecision = ACTION_OK.replace('    decision: "Adoptée, obligatoire"\n', '');
    expect(problemsOf(capture(sansDecision)).join('\n')).toMatch(at('decision', '.*✅'));
    const sansDate = ACTION_OK.replace('    date: 2026-10-01', '');
    expect(problemsOf(capture(sansDate)).join('\n')).toMatch(at('date', '.*✅'));
  });

  it('refuse un ⏳ qui porte déjà une date : une case en attente reste vide', () => {
    const pre = ACTION_OK.replace('status: ✅', 'status: ⏳');
    expect(problemsOf(capture(pre)).join('\n')).toMatch(at('date', '.*⏳'));
  });

  it('refuse un ⏳ qui porte déjà une décision : la case n’est pas à moitié pré-remplie', () => {
    const pre = `  - proposition: "Vérifier avant de citer"
    kind: regle
    target: global
    status: ⏳
    decision: "Adoptée, obligatoire"`;
    expect(problemsOf(capture(pre)).join('\n')).toMatch(at('decision', '.*⏳'));
  });

  it('numérote les actions pour retrouver la bonne', () => {
    const deux = `${ACTION_OK}\n  - proposition: "Deuxième"\n    kind: spike\n    status: bof`;
    expect(problemsOf(capture(deux)).join('\n')).toMatch(/actions\[1\] \(« Deuxième »\)\.status/);
  });
});

describe('isRetroCaptureName', () => {
  it('reconnaît une capture de rétro par son nom, pas les autres captures', () => {
    expect(isRetroCaptureName('2026-07-18-retro-cinq-sprints.md')).toBe(true);
    expect(isRetroCaptureName('2026-07-13-contrat-methode-et-versions.md')).toBe(false);
    expect(isRetroCaptureName('README.md')).toBe(false);
  });
});

describe('captureNameProblem — une capture au mauvais nom resterait invisible', () => {
  it('accepte le nom attendu, depuis n’importe quel dossier', () => {
    expect(captureNameProblem('docs/captures/2026-07-18-retro-cinq-sprints.md')).toBeUndefined();
    expect(captureNameProblem('/tmp/x/2026-10-01-retro-un-test.md')).toBeUndefined();
  });

  it('refuse un autre nom et dit le nom attendu', () => {
    const p = captureNameProblem('docs/captures/retro.md');
    expect(p).toMatchObject({ file: 'docs/captures/retro.md', where: 'nom du fichier' });
    expect(p?.message).toMatch(/AAAA-MM-JJ-retro-<slug>\.md/);
    expect(captureNameProblem('2026-10-01-panel-adverse.md')).toBeDefined();
  });
});

describe('renderCaptures', () => {
  it('liste chaque décision avec son statut, sa nature, sa cible et sa date', () => {
    const { capture: c } = parseRetroCapture('x-retro.md', capture());
    const out = renderCaptures([c as RetroCapture]);
    expect(out).toContain('2026-10-01 — Un thème');
    expect(out).toContain('✅ regle [global] Vérifier avant de citer');
    expect(out).toContain('Adoptée, obligatoire');
  });
});

describe('les vraies captures du dépôt', () => {
  const names = existsSync(capturesDir) ? readdirSync(capturesDir).filter(isRetroCaptureName) : [];

  it('la première rétro (18 juillet) est le modèle du format cible', () => {
    expect(names).toContain(MODEL);
    const { capture: c, problems } = parseRetroCapture(MODEL, readFileSync(join(capturesDir, MODEL), 'utf8'));
    expect(problems).toEqual([]);
    expect(c?.date).toBe('2026-07-18');
    // 5 propositions + les 2 fiches demandées par le PO (0079, 0080) ; la 5e proposition est rejetée.
    expect(c?.actions).toHaveLength(7);
    expect(c?.actions.filter((a) => a.status === '✅')).toHaveLength(6);
    expect(c?.actions.filter((a) => a.status === '❌').map((a) => a.proposition)).toEqual([
      expect.stringMatching(/frigo vide/i),
    ]);
    expect(c?.actions.some((a) => a.kind === 'feature')).toBe(true);
  });

  it.each(names)('%s respecte le format', (name) => {
    const { problems } = parseRetroCapture(name, readFileSync(join(capturesDir, name), 'utf8'));
    expect(problems).toEqual([]);
  });
});

describe('readabilityProblems — la lentille de lisibilité du récit (fiche 20261010213353647)', () => {
  const fm = '---\ntype: retro\ndate: 2026-10-17\n---\n\n';

  it('un récit qui ouvre par « En clair » en langage courant ne pose aucun problème', () => {
    const md = `${fm}## Le récit\n\n**En clair :** la sortie partait sur le mauvais canal ; on la remet au bon endroit.\n\n## 1 · Les faits\n\ndétail avec la fiche 20261013013553044 et ADR-0070 ici, c'est permis hors ouverture.\n`;
    expect(readabilityProblems('c.md', md)).toEqual([]);
  });

  it('un récit sans ouverture « En clair » est signalé', () => {
    const md = `${fm}## Le récit\n\nOn attaque direct les faits, sans résumer d'abord.\n`;
    const problems = readabilityProblems('c.md', md);
    expect(problems).toHaveLength(1);
    expect(problems[0]?.where).toBe('récit');
    expect(problems[0]?.message).toMatch(/En clair/);
  });

  it('un code interne nu DANS l’ouverture « En clair » est signalé, en le nommant', () => {
    const md = `${fm}**En clair :** le bug 20261013013553044 vu dans archive-commit.sh, tranché par ADR-0070 et la PR #42.\n\n## suite\n`;
    const problems = readabilityProblems('c.md', md);
    expect(problems).toHaveLength(1);
    expect(problems[0]?.where).toBe('ouverture « En clair »');
    expect(problems[0]?.message).toContain('20261013013553044');
    expect(problems[0]?.message).toContain('ADR-0070');
    expect(problems[0]?.message).toContain('archive-commit.sh');
  });
})

// ─── Le champ `promesse:` (fiche 20261212140709207) ─────────────────────────────────────────────
describe('parseRetroCapture — le champ promesse', () => {
  const MESURE = `${ACTION_OK}\n    mesure: "Sur les 5 prochaines clôtures, 0 lint rouge."`;
  const PROMESSE_OK = [
    '    promesse:',
    '      metrique: formatage-json-compte-rendu',
    '      seuil: { max: 0 }',
    '      fenetre: { n: 5, horloge: clotures }',
    '      depart: { livraison: "20261209213344236" }',
    '      juge: sonde',
  ];
  /** Une action avec sa mesure et sa promesse, dont on retire ou remplace des lignes. */
  const avec = (change: (lignes: string[]) => string[] = (l) => l, base: string = MESURE): string =>
    `${base}\n${change([...PROMESSE_OK]).join('\n')}`;
  const sans = (cle: string) => (l: string[]) => l.filter((x) => !x.trimStart().startsWith(`${cle}:`));
  const remplace = (cle: string, ligne: string) => (l: string[]) => l.map((x) => (x.trimStart().startsWith(`${cle}:`) ? ligne : x));

  it('lit une promesse complète à côté de la mesure', () => {
    const { capture: c, problems } = parseRetroCapture('x-retro.md', capture(avec()));
    expect(problems).toEqual([]);
    expect(c?.actions[0]?.promesse).toEqual({
      metrique: 'formatage-json-compte-rendu',
      seuil: { max: 0 },
      fenetre: { n: 5, horloge: 'clotures' },
      depart: { livraison: '20261209213344236' },
      juge: 'sonde',
    });
  });

  it('une action sans promesse n’en publie pas', () => {
    expect(parseRetroCapture('x-retro.md', capture(MESURE)).capture?.actions[0]).not.toHaveProperty('promesse');
  });

  it('le départ « decision » et un seuil « min » sont acceptés', () => {
    const md = capture(avec((l) => remplace('depart', '      depart: decision')(remplace('seuil', '      seuil: { min: 2 }')(l))));
    const p = parseRetroCapture('x-retro.md', md).capture?.actions[0]?.promesse;
    expect(p).toMatchObject({ depart: 'decision', seuil: { min: 2 } });
  });

  it('un juge agent ou po porte sa raison, et n’a besoin ni de métrique ni de seuil', () => {
    const l = (j: string) => ['    promesse:', `      fenetre: { n: 30, horloge: jours }`, '      depart: decision', `      juge: ${j}`, '      raison_juge: "Seul le PO voit la clarté."'];
    const md = capture(`${MESURE}\n${l('po').join('\n')}`);
    const { capture: c, problems } = parseRetroCapture('x-retro.md', md);
    expect(problems).toEqual([]);
    expect(c?.actions[0]?.promesse).toEqual({
      fenetre: { n: 30, horloge: 'jours' },
      depart: 'decision',
      juge: 'po',
      raison_juge: 'Seul le PO voit la clarté.',
    });
  });

  it('sans juge écrit, le juge est la sonde', () => {
    const p = parseRetroCapture('x-retro.md', capture(avec(sans('juge')))).capture?.actions[0]?.promesse;
    expect(p?.juge).toBe('sonde');
  });

  describe('chaque forme interdite est refusée en nommant l’action et le champ', () => {
    it('une promesse sans phrase mesure', () => {
      expect(problemsOf(capture(avec((l) => l, ACTION_OK)))).toEqual([expect.stringMatching(at('promesse', 'une promesse accompagne une phrase « mesure »'))]);
    });
    it('un juge sonde sans métrique', () => {
      expect(problemsOf(capture(avec(sans('metrique'))))).toEqual([expect.stringMatching(at('promesse.metrique', 'obligatoire'))]);
    });
    it('une métrique qui n’a pas la forme d’un id', () => {
      expect(problemsOf(capture(avec(remplace('metrique', '      metrique: "Pas un Id"'))))).toEqual([expect.stringMatching(at('promesse.metrique', 'id de métrique attendu'))]);
    });
    it('un juge sonde sans seuil', () => {
      expect(problemsOf(capture(avec(sans('seuil'))))).toEqual([expect.stringMatching(at('promesse.seuil', 'obligatoire'))]);
    });
    it.each([
      ['{ max: -1 }', 'entier positif ou nul'],
      ['{ max: 1.5 }', 'entier positif ou nul'],
      ['{ max: "zéro" }', 'entier positif ou nul'],
      ['{ max: 0, min: 0 }', 'exactement une clé'],
      ['{ moyenne: 3 }', 'max ou min'],
      ['0', 'max ou min'],
    ])('un seuil %s', (seuil, raison) => {
      expect(problemsOf(capture(avec(remplace('seuil', `      seuil: ${seuil}`))))).toEqual([expect.stringMatching(at('promesse.seuil', raison))]);
    });
    it('une fenêtre absente', () => {
      expect(problemsOf(capture(avec(sans('fenetre'))))).toEqual([expect.stringMatching(at('promesse.fenetre', 'obligatoire'))]);
    });
    it.each([
      ['{ n: 0, horloge: clotures }', 'promesse.fenetre.n', 'entier positif'],
      ['{ n: 2.5, horloge: jours }', 'promesse.fenetre.n', 'entier positif'],
      ['{ n: 5, horloge: semaines }', 'promesse.fenetre.horloge', 'clotures ou jours'],
      ['{ n: 5 }', 'promesse.fenetre.horloge', 'clotures ou jours'],
    ])('une fenêtre %s', (fenetre, champ, raison) => {
      expect(problemsOf(capture(avec(remplace('fenetre', `      fenetre: ${fenetre}`))))).toEqual([expect.stringMatching(at(champ.replace('.', '\\.'), raison))]);
    });
    it('un départ absent', () => {
      expect(problemsOf(capture(avec(sans('depart'))))).toEqual([expect.stringMatching(at('promesse.depart', 'obligatoire'))]);
    });
    it.each([
      ['demain', 'decision ou'],
      ['{ livraison: 20261209213344236 }', 'entre guillemets'],
      ['{ livraison: "" }', 'chaîne vide'],
      ['{ fiche: "1" }', 'decision ou'],
    ])('un départ %s', (depart, raison) => {
      expect(problemsOf(capture(avec(remplace('depart', `      depart: ${depart}`))))).toEqual([expect.stringMatching(at('promesse\\.depart', raison))]);
    });
    it('un juge inconnu', () => {
      expect(problemsOf(capture(avec(remplace('juge', '      juge: oracle'))))).toEqual([expect.stringMatching(at('promesse.juge', 'sonde, agent ou po'))]);
    });
    it('un juge agent sans raison', () => {
      expect(problemsOf(capture(avec(remplace('juge', '      juge: agent'))))).toEqual([expect.stringMatching(at('promesse.raison_juge', 'obligatoire'))]);
    });
    it('une promesse qui n’est pas un bloc', () => {
      expect(problemsOf(capture(`${MESURE}\n    promesse: bientôt`))).toEqual([expect.stringMatching(at('promesse', 'un bloc YAML'))]);
    });
    it('une clé inconnue', () => {
      expect(problemsOf(capture(avec((l) => [...l, '      couleur: rouge'])))).toEqual([expect.stringMatching(at('promesse.couleur', 'champ inconnu'))]);
    });
  });
});

describe('promesseReferenceProblems — les références d’une promesse, vérifiées au bord par --check', () => {
  const ACTION = `${ACTION_OK}
    mesure: "Sur 5 clôtures, 0."
    promesse:
      metrique: formatage-json-compte-rendu
      seuil: { max: 0 }
      fenetre: { n: 5, horloge: clotures }
      depart: { livraison: "20261209213344236" }
      juge: sonde`;
  const lue = (actions: string = ACTION) => parseRetroCapture('x-retro.md', capture(actions)).capture as RetroCapture;
  const connu = { metriques: new Set(['formatage-json-compte-rendu']), fiches: new Set(['20261209213344236']) };

  it('une promesse dont la métrique et la fiche existent ne pose aucun problème', () => {
    expect(promesseReferenceProblems(lue(), connu)).toEqual([]);
  });

  it('une métrique absente du catalogue est refusée, en nommant l’action, le champ et le catalogue', () => {
    const p = promesseReferenceProblems(lue(), { ...connu, metriques: new Set(['autre-metrique']) });
    expect(p).toHaveLength(1);
    expect(p[0]?.where).toContain('actions[0] (« Vérifier avant de citer »).promesse.metrique');
    expect(p[0]?.message).toContain('formatage-json-compte-rendu');
    expect(p[0]?.message).toContain('autre-metrique');
  });

  it('une fiche de départ inconnue est refusée, en nommant l’action et le champ', () => {
    const p = promesseReferenceProblems(lue(), { ...connu, fiches: new Set(['0001']) });
    expect(p).toHaveLength(1);
    expect(p[0]?.where).toContain('actions[0] (« Vérifier avant de citer »).promesse.depart.livraison');
    expect(p[0]?.message).toContain('20261209213344236');
  });

  it('un départ « decision » n’a pas de fiche à vérifier, et une action sans promesse rien', () => {
    const decision = ACTION.replace('depart: { livraison: "20261209213344236" }', 'depart: decision');
    expect(promesseReferenceProblems(lue(decision), { ...connu, fiches: new Set() })).toEqual([]);
    expect(promesseReferenceProblems(lue(ACTION_OK), connu)).toEqual([]);
  });
});

describe('les deux premières promesses du dépôt (fiche 20261212140709207)', () => {
  const nom = '2026-12-09-retro-run-process-et-regles.md';
  const { capture: c, problems } = parseRetroCapture(nom, readFileSync(join(capturesDir, nom), 'utf8'));

  it('la capture du 2026-12-09 reste lisible', () => {
    expect(problems).toEqual([]);
  });

  it.each([
    [0, 'formatage-json-compte-rendu', '20261209213344236'],
    [1, 'revue-dans-mauvais-dossier', '20261209213344327'],
  ])('l’action %i porte sa promesse : 5 clôtures, au plus 0, départ à la livraison de sa fiche', (index, metrique, fiche) => {
    expect(c?.actions[index]?.promesse).toEqual({
      metrique,
      seuil: { max: 0 },
      fenetre: { n: 5, horloge: 'clotures' },
      depart: { livraison: fiche },
      juge: 'sonde',
    });
  });

  it('les trois autres actions n’ont pas de promesse : leur mesure reste à outiller', () => {
    expect(c?.actions.slice(2).every((a) => a.promesse === undefined && a.mesure !== '')).toBe(true);
  });
});
