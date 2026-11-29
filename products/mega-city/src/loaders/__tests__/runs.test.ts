/**
 * Le chargeur des récits de session lit l'en-tête structuré (fiche 20261114131614243).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadRuns } from '../runs.js';

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'runs-'));
  mkdirSync(join(root, 'docs', 'sessions'), { recursive: true });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const write = (name: string, text: string): void => writeFileSync(join(root, 'docs', 'sessions', name), text);

describe('loadRuns — en-tête structuré', () => {
  it('un récit avec en-tête publie branche, période, durée, sprints et comptes rendus', () => {
    write(
      '2026-11-16-neuf.md',
      '---\nfiches: 1, 2\nbranche: feat/x\ndebut: 2026-11-14\nfin: 2026-11-16\nsprints: [94, 95]\ncomptesRendus: [docs/sprints/a.md]\n---\n# Récit neuf\n',
    );
    expect(loadRuns(root)[0]).toMatchObject({
      title: 'Récit neuf',
      fiches: ['1', '2'],
      branche: 'feat/x',
      debut: '2026-11-14',
      fin: '2026-11-16',
      dureeMs: 172_800_000,
      sprints: [94, 95],
      comptesRendus: ['docs/sprints/a.md'],
    });
  });

  it('un récit ancien (ligne fiches: seule) reste lu, en mode dégradé', () => {
    write('2026-10-01-ancien.md', 'fiches: 7\n\n# Ancien\n\nBranche: x\n');
    expect(loadRuns(root)[0]).toMatchObject({
      fiches: ['7'],
      branche: null,
      debut: null,
      fin: null,
      dureeMs: null,
      sprints: [],
      comptesRendus: [],
    });
  });

  it('un en-tête sans durée mesurable ne publie jamais 0', () => {
    write('2026-11-16-meme-jour.md', '---\ndebut: 2026-11-16\nfin: 2026-11-16\n---\n# Même jour\n');
    expect(loadRuns(root)[0].dureeMs).toBeNull();
  });
});
