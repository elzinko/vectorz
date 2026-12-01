import { describe, expect, it } from 'vitest';
import {
  type ProvenanceEntry,
  findDuplicateIds,
  findInvalidProvenanceIds,
  findProvenanceMismatches,
  validateAcceptanceCriteria,
  validateFicheFrontMatter,
} from '../fiche-validator.js';

const fm = (fields: Record<string, string>) =>
  `---\n${Object.entries(fields)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')}\n---\nCorps de la fiche.\n`;

const VALID_FIELDS = {
  id: '20260826140000000',
  title: 'Une fiche valide',
  type: 'feature',
  priority: 'P1',
  status: 'idea',
};

describe('validateFicheFrontMatter (ADR-0040 D2 — mode warning, non bloquant)', () => {
  it('fiche valide → aucune anomalie', () => {
    const text = fm(VALID_FIELDS);
    expect(validateFicheFrontMatter('features/x.md', text, { monorepo: false })).toEqual([]);
  });

  it('blocked: raison typée connue → aucune anomalie blocked (fiche 20261013131632484)', () => {
    const text = fm({ ...VALID_FIELDS, blocked: '"deferred — contexte libre pour l’humain"' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies.filter((a) => a.field === 'blocked')).toEqual([]);
  });

  it('blocked: raison hors liste fermée → anomalie nommant la valeur (fiche 20261013131632484)', () => {
    const text = fm({ ...VALID_FIELDS, blocked: '"inconnu-xyz — un texte libre"' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    const blocked = anomalies.find((a) => a.field === 'blocked');
    expect(blocked).toBeDefined();
    expect(blocked?.message).toContain('inconnu-xyz');
  });

  it('status hors-enum → listé (n-importe-quoi)', () => {
    const text = fm({ ...VALID_FIELDS, status: 'n-importe-quoi' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies).toContainEqual(
      expect.objectContaining({ file: 'features/x.md', field: 'status' }),
    );
  });

  it('status: in-progress (état CALCULÉ, ADR-0077) → anomalie « calculé », pas « inconnu »', () => {
    const text = fm({ ...VALID_FIELDS, status: 'in-progress' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    const status = anomalies.find((a) => a.field === 'status');
    expect(status).toBeDefined();
    expect(status?.message).toContain('CALCULÉ');
    expect(status?.message).not.toContain('inconnu');
  });

  it('champ requis absent (title) → listé', () => {
    const { title: _title, ...rest } = VALID_FIELDS;
    const text = fm(rest);
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies).toContainEqual(
      expect.objectContaining({ file: 'features/x.md', field: 'title' }),
    );
  });

  it('product absent en backlog mono-produit (monorepo: false) → PAS une anomalie', () => {
    const text = fm(VALID_FIELDS); // pas de product:
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies.find((a) => a.field === 'product')).toBeUndefined();
  });

  it('product absent en monorepo (monorepo: true) → listé', () => {
    const text = fm(VALID_FIELDS); // pas de product:
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: true });
    expect(anomalies).toContainEqual(
      expect.objectContaining({ file: 'features/x.md', field: 'product' }),
    );
  });

  it('product présent en monorepo → aucune anomalie sur product', () => {
    const text = fm({ ...VALID_FIELDS, product: 'mega-city' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: true });
    expect(anomalies.find((a) => a.field === 'product')).toBeUndefined();
  });

  it('type hors-enum → listé', () => {
    const text = fm({ ...VALID_FIELDS, type: 'gadget' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies).toContainEqual(expect.objectContaining({ field: 'type' }));
  });

  it('evidence: before-after → aucune anomalie (champ optionnel, valeur valide)', () => {
    const text = fm({ ...VALID_FIELDS, evidence: 'before-after' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies.find((a) => a.field === 'evidence')).toBeUndefined();
  });

  it("evidence: none avec commentaire de raison → aucune anomalie (readField strippe le commentaire)", () => {
    const text = fm({ ...VALID_FIELDS, evidence: "none # pas d'écran" });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies.find((a) => a.field === 'evidence')).toBeUndefined();
  });

  it('evidence hors-enum → une anomalie nommant la valeur et les trois valeurs admises', () => {
    const text = fm({ ...VALID_FIELDS, evidence: 'peut-etre' });
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    const anomaly = anomalies.find((a) => a.field === 'evidence');
    expect(anomaly?.message).toContain('peut-etre');
    expect(anomaly?.message).toContain('before-after');
    expect(anomaly?.message).toContain('auto');
    expect(anomaly?.message).toContain('none');
  });

  it('evidence absent → aucune anomalie (champ optionnel)', () => {
    const text = fm(VALID_FIELDS); // pas de evidence:
    const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
    expect(anomalies.find((a) => a.field === 'evidence')).toBeUndefined();
  });

  // Champ RETIRÉ (migration 005, fiche 20260823121712652) : `ready` est une colonne (`status: ready`),
  // plus un champ date. Sa réapparition — gabarit périmé, fiche copiée d'un vieux repo — est signalée.
  describe('champ retiré `ready:` (migration 005)', () => {
    it('`ready: 2026-08-21` en front-matter → anomalie « champ retiré » qui dit quoi faire', () => {
      const text = fm({ ...VALID_FIELDS, ready: '2026-08-21' });
      const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
      const a = anomalies.find((x) => x.field === 'ready');
      expect(a).toBeDefined();
      expect(a?.message).toContain('champ retiré');
      expect(a?.message).toContain('status: ready');
    });

    it('`ready:` VIDE en front-matter est aussi une anomalie (le champ lui-même est retiré)', () => {
      const text = fm({ ...VALID_FIELDS, ready: '' });
      const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
      expect(anomalies.find((x) => x.field === 'ready')).toBeDefined();
    });

    it('`ready:` cité dans le CORPS (bloc de code) n’est PAS une anomalie', () => {
      const text = `${fm(VALID_FIELDS)}\n\`\`\`yaml\nready: 2026-01-01\n\`\`\`\n`;
      const anomalies = validateFicheFrontMatter('features/x.md', text, { monorepo: false });
      expect(anomalies.find((x) => x.field === 'ready')).toBeUndefined();
    });

    it('`status: ready` (la colonne) reste valide', () => {
      const text = fm({ ...VALID_FIELDS, status: 'ready' });
      expect(validateFicheFrontMatter('features/x.md', text, { monorepo: false })).toEqual([]);
    });
  });
});

describe('findDuplicateIds (contrôle inter-fichiers — fléau des ids en double)', () => {
  it('ids uniques → aucune anomalie', () => {
    expect(
      findDuplicateIds([
        { file: 'a.md', id: '1' },
        { file: 'b.md', id: '2' },
      ]),
    ).toEqual([]);
  });

  it('id dupliqué → une anomalie par fiche concernée (champ id)', () => {
    const anomalies = findDuplicateIds([
      { file: 'b.md', id: '1' },
      { file: 'a.md', id: '1' },
      { file: 'c.md', id: '2' },
    ]);
    expect(anomalies).toHaveLength(2);
    expect(anomalies.every((a) => a.field === 'id')).toBe(true);
    expect(anomalies.map((a) => a.file).sort()).toEqual(['a.md', 'b.md']);
  });

  it('id vide ignoré (déjà signalé « champ requis absent »)', () => {
    expect(
      findDuplicateIds([
        { file: 'a.md', id: '' },
        { file: 'b.md', id: '' },
      ]),
    ).toEqual([]);
  });
});

describe('findInvalidProvenanceIds (ADR-0040 D5 — pas d’id fantôme pour merged_into/split_into)', () => {
  const knownIds = new Set(['1', '2', '3']);

  it('merged_into pointant vers un id existant → aucune anomalie', () => {
    const anomalies = findInvalidProvenanceIds(
      [{ file: 'a.md', mergedInto: '2', splitInto: [] }],
      knownIds,
    );
    expect(anomalies).toEqual([]);
  });

  it('merged_into pointant vers un id inexistant → une anomalie (id fantôme)', () => {
    const anomalies = findInvalidProvenanceIds(
      [{ file: 'a.md', mergedInto: '999', splitInto: [] }],
      knownIds,
    );
    expect(anomalies).toContainEqual(
      expect.objectContaining({ file: 'a.md', field: 'merged_into' }),
    );
  });

  it('split_into : tous les ids existants → aucune anomalie', () => {
    const anomalies = findInvalidProvenanceIds(
      [{ file: 'a.md', mergedInto: '', splitInto: ['2', '3'] }],
      knownIds,
    );
    expect(anomalies).toEqual([]);
  });

  it('split_into : un id inexistant parmi d’autres valides → une anomalie ciblant cet id', () => {
    const anomalies = findInvalidProvenanceIds(
      [{ file: 'a.md', mergedInto: '', splitInto: ['2', '999'] }],
      knownIds,
    );
    expect(anomalies).toHaveLength(1);
    expect(anomalies[0]).toMatchObject({ file: 'a.md', field: 'split_into' });
    expect(anomalies[0]?.message).toContain('999');
  });

  it('champs absents (fiche sans provenance) → aucune anomalie', () => {
    expect(
      findInvalidProvenanceIds([{ file: 'a.md', mergedInto: '', splitInto: [] }], knownIds),
    ).toEqual([]);
  });
});

describe('provenance dans les deux sens (fiche 20260910231201744 — merged_from / split_from)', () => {
  const E = (id: string, over: Partial<ProvenanceEntry> = {}): ProvenanceEntry => ({
    file: `${id}.md`,
    id,
    mergedInto: '',
    mergedFrom: [],
    splitInto: [],
    splitFrom: '',
    ...over,
  });

  it('merged_from / split_from vers un id inexistant → id fantôme', () => {
    const known = new Set(['1', '2']);
    const anomalies = findInvalidProvenanceIds(
      [
        { file: 'a.md', mergedInto: '', splitInto: [], mergedFrom: ['2', '999'] },
        { file: 'b.md', mergedInto: '', splitInto: [], splitFrom: '888' },
      ],
      known,
    );
    expect(anomalies).toHaveLength(2);
    expect(anomalies[0]).toMatchObject({ file: 'a.md', field: 'merged_from' });
    expect(anomalies[0]?.message).toContain('999');
    expect(anomalies[1]).toMatchObject({ file: 'b.md', field: 'split_from' });
  });

  it('une fusion réciproque ne produit aucune anomalie', () => {
    expect(
      findProvenanceMismatches([E('1', { mergedFrom: ['2', '3'] }), E('2', { mergedInto: '1' }), E('3', { mergedInto: '1' })]),
    ).toEqual([]);
  });

  it('un découpage réciproque ne produit aucune anomalie', () => {
    expect(
      findProvenanceMismatches([E('1', { splitInto: ['2', '3'] }), E('2', { splitFrom: '1' }), E('3', { splitFrom: '1' })]),
    ).toEqual([]);
  });

  it('merged_into sans merged_from en face → anomalie sur la source', () => {
    const a = findProvenanceMismatches([E('1'), E('2', { mergedInto: '1' })]);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ file: '2.md', field: 'merged_into' });
    expect(a[0]?.message).toContain('non réciproque');
  });

  it('merged_from sans merged_into en face, ou vers une autre résultante → anomalie sur la résultante', () => {
    const none = findProvenanceMismatches([E('1', { mergedFrom: ['2'] }), E('2')]);
    expect(none).toEqual([expect.objectContaining({ file: '1.md', field: 'merged_from' })]);
    const other = findProvenanceMismatches([E('1', { mergedFrom: ['2'] }), E('2', { mergedInto: '3' }), E('3', { mergedFrom: ['2'] })]);
    expect(other.map((x) => x.file)).toEqual(['1.md']);
  });

  it('split_into sans split_from en face, et split_from sans split_into en face → anomalies', () => {
    const a = findProvenanceMismatches([E('1', { splitInto: ['2'] }), E('2')]);
    expect(a).toEqual([expect.objectContaining({ file: '1.md', field: 'split_into' })]);
    const b = findProvenanceMismatches([E('1'), E('2', { splitFrom: '1' })]);
    expect(b).toEqual([expect.objectContaining({ file: '2.md', field: 'split_from' })]);
  });

  it('une fiche sans id ne fabrique pas de fausses anomalies sur les autres', () => {
    expect(findProvenanceMismatches([E('', { file: 'sans-id.md' }), E('1'), E('2', { mergedFrom: [] })])).toEqual([]);
  });

  it('un id absent des fiches est ignoré ici (c’est un id fantôme, signalé ailleurs)', () => {
    expect(findProvenanceMismatches([E('1', { mergedFrom: ['999'], mergedInto: '888', splitFrom: '777' })])).toEqual([]);
  });
});

describe('validateAcceptanceCriteria — une fiche livrée garde sa section « Critères d’acceptation » (fiche 20261128120000201)', () => {
  const SECTION = "## Critères d'acceptation\n\n- [x] Le comportement est prouvé.\n";
  const shipped = (body: string) => fm({ ...VALID_FIELDS, status: 'shipped' }) + body;

  it('fiche livrée sans la section → anomalie qui nomme le fichier', () => {
    const anomalies = validateAcceptanceCriteria('features/done/x.md', shipped('## Contexte\n\nrien\n'));
    expect(anomalies).toEqual([expect.objectContaining({ file: 'features/done/x.md', field: 'critères' })]);
  });

  it('fiche livrée avec la section et une case cochée ou non → aucune anomalie', () => {
    expect(validateAcceptanceCriteria('x.md', shipped(SECTION))).toEqual([]);
    expect(validateAcceptanceCriteria('x.md', shipped("## Critères d'acceptation\n\n- [ ] à prouver\n"))).toEqual([]);
  });

  it('apostrophe typographique et titre suivi d’une précision acceptés', () => {
    expect(validateAcceptanceCriteria('x.md', shipped('## Critères d’acceptation (révisés)\n- [x] ok\n'))).toEqual([]);
  });

  it('titre présent mais aucune case dans sa section → anomalie', () => {
    const body = "## Critères d'acceptation\n\nDu texte, pas de case.\n\n## Suite\n\n- [x] case hors section\n";
    expect(validateAcceptanceCriteria('x.md', shipped(body))).toHaveLength(1);
  });

  it('fiche idea sans la section → aucune anomalie', () => {
    expect(validateAcceptanceCriteria('x.md', fm({ ...VALID_FIELDS, status: 'idea' }))).toEqual([]);
  });

  it.each(['superseded', 'merged', 'split', 'ready', 'parked'])('statut %s sans la section → aucune anomalie', (status) => {
    expect(validateAcceptanceCriteria('x.md', fm({ ...VALID_FIELDS, status }))).toEqual([]);
  });

  it('corps de PR local (sans front-matter) : exigé même sans statut', () => {
    expect(validateAcceptanceCriteria('features/pr-local/x.md', '# Titre\n\ntexte\n', { prLocal: true })).toHaveLength(1);
    expect(validateAcceptanceCriteria('features/pr-local/x.md', `# Titre\n\n${SECTION}`, { prLocal: true })).toEqual([]);
  });
});
