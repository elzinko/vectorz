/**
 * `ezk backlog show --json` publie la revue adverse de chaque fiche (fiche 20261114131615719) :
 * le verdict du relecteur, distinct du pouce du PO, sans rien inventer pour un pack 0.1.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { revueOf } from '../core/revue.js';
import { backlogShowFiche, backlogShowListe } from '../io/backlog-show.js';

const pack = (header: string) => `---\n${header}\n---\n\n# Review\n\n## Résumé\n\nPartie en prose : un GO écrit ici ne compte pas.\n`;

const V02_GO = pack(
  [
    'schema: method-review@0.2',
    'status: approved',
    'verdict: GO',
    'relecteur: "ezk-reviewer"',
    'date: "2026-11-29"',
    'criteres: []',
  ].join('\n'),
);

describe('revueOf — l’en-tête du pack, rien de plus', () => {
  it('un pack 0.2 donne verdict, relecteur, date et statut', () => {
    expect(revueOf(V02_GO, 'features/reviews/1/REVIEW.md')).toEqual({
      verdict: 'GO',
      verdictSource: 'verdict',
      status: 'approved',
      date: '2026-11-29',
      relecteur: 'ezk-reviewer',
      fichier: 'features/reviews/1/REVIEW.md',
    });
  });

  it('un pack 0.1 approuvé reçoit GO, déduit du statut ; relecteur et date restent nuls ; sa prose ne compte pas', () => {
    const v01 = pack('schema: method-review@0.1\nstatus: approved\ncreated: "2026-10-01"');
    expect(revueOf(`${v01}\nNO-GO\n`, 'f')).toEqual({
      verdict: 'GO',
      verdictSource: 'status',
      status: 'approved',
      date: null,
      relecteur: null,
      fichier: 'f',
    });
  });

  it('un pack 0.1 à corriger reçoit NO-GO, déduit du statut', () => {
    expect(revueOf(pack('schema: method-review@0.1\nstatus: changes-requested'), 'f')).toMatchObject({
      verdict: 'NO-GO',
      verdictSource: 'status',
    });
  });

  it('un pack 0.1 en attente de revue ne reçoit aucun verdict', () => {
    expect(revueOf(pack('schema: method-review@0.1\nstatus: ready-for-review'), 'f')).toMatchObject({
      verdict: null,
      verdictSource: null,
      status: 'ready-for-review',
    });
  });

  it('un pack sans statut ni en-tête lisible reste publié, tout nul', () => {
    const empty = { verdict: null, verdictSource: null, status: null, date: null, relecteur: null, fichier: 'f' };
    expect(revueOf(pack('schema: method-review@0.1'), 'f')).toEqual(empty);
    expect(revueOf('# pas de front-matter\n', 'f')).toEqual(empty);
    expect(revueOf('---\n: : [illisible\n---\n', 'f')).toEqual(empty);
  });

  it('un verdict 0.2 inconnu ne se déduit pas du statut ; un verdict écrit dans un en-tête 0.1 est ignoré au profit du statut', () => {
    expect(revueOf(pack('schema: method-review@0.2\nstatus: approved\nverdict: OK\ndate: "2026-11-29"'), 'f')).toMatchObject({
      verdict: null,
      verdictSource: null,
    });
    expect(revueOf(pack('schema: method-review@0.1\nstatus: changes-requested\nverdict: GO'), 'f')).toMatchObject({
      verdict: 'NO-GO',
      verdictSource: 'status',
    });
  });

  it('un pack 0.2 en attente (verdict nul) ne publie ni relecteur ni date inventés', () => {
    const waiting = pack('schema: method-review@0.2\nstatus: ready-for-review\nverdict: null\ndate: "2026-11-29"\nrelecteur: "x"');
    expect(revueOf(waiting, 'f')).toMatchObject({ verdict: null, verdictSource: null, status: 'ready-for-review', date: null, relecteur: null });
  });
});

describe('backlog show — le champ revue par fiche', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'backlog-revue-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const fiche = (id: string) => `---\nid: "${id}"\ntitle: "Fiche ${id}"\ntype: feature\npriority: P2\nstatus: ready\n---\n\n## En clair\n\nx\n`;

  it('publie le pack de la fiche, pas celui du voisin ni les pouces du PO', () => {
    write('features/0183_une.md', fiche('0183'));
    write('features/01830_voisine.md', fiche('01830'));
    write('features/20990101000000099_sans.md', fiche('20990101000000099'));
    write('features/done/0099_livree.md', fiche('0099').replace('ready', 'shipped'));
    write('features/reviews/0183-une/REVIEW.md', V02_GO);
    write('features/reviews/01830-voisine/REVIEW.md', pack('schema: method-review@0.1\nstatus: approved'));
    write('features/reviews/0099/REVIEW.md', V02_GO);
    write('features/reviews/verdicts/20990101000000099.json', '{\n  "verdict": "up",\n  "date": "2026-11-01"\n}\n');

    const liste = backlogShowListe(root);
    const revue = (id: string) => liste.fiches.find((f) => f.id === id)?.revue;
    expect(revue('0183')).toMatchObject({ verdict: 'GO', relecteur: 'ezk-reviewer', fichier: 'features/reviews/0183-une/REVIEW.md' });
    expect(revue('01830')).toMatchObject({ verdict: 'GO', verdictSource: 'status', status: 'approved', fichier: 'features/reviews/01830-voisine/REVIEW.md' });
    expect(revue('20990101000000099')).toBeNull(); // le pouce du PO n'est pas une revue
    expect(backlogShowFiche(root, '0099')?.revue?.fichier).toBe('features/reviews/0099/REVIEW.md');
  });

  it('un projet sans dossier de revues publie revue nulle pour toutes les fiches', () => {
    write('features/0183_une.md', fiche('0183'));
    expect(backlogShowListe(root).fiches.map((f) => f.revue)).toEqual([null]);
  });
});
