/**
 * recit-entete — l'en-tête structuré d'un récit de session (fiche 20261114131614243).
 * Lire : tolérant, une donnée absente vaut null ou [], jamais 0 ni une valeur devinée.
 * Extraire : les faits sortent du journal de branche et des comptes rendus de sprint.
 */
import { describe, expect, it } from 'vitest';
import { dureeMs, enteteFacts, parseEntete, renderEntete } from '../recit-entete.js';

const VIDE = { branche: null, debut: null, fin: null, dureeMs: null, sprints: [], comptesRendus: [] };

describe('parseEntete — lire le front-matter', () => {
  it('lit la branche, la période, les sprints et les comptes rendus', () => {
    const text = [
      '---',
      'fiches: 20261114131614243',
      'branche: feat/x',
      'debut: 2026-11-14',
      'fin: 2026-11-16',
      'sprints: [93, 94]',
      'comptesRendus: [docs/sprints/a.md, docs/sprints/b.md]',
      '---',
      '# Titre',
    ].join('\n');
    expect(parseEntete(text)).toEqual({
      branche: 'feat/x',
      debut: '2026-11-14',
      fin: '2026-11-16',
      dureeMs: 2 * 86_400_000,
      sprints: [93, 94],
      comptesRendus: ['docs/sprints/a.md', 'docs/sprints/b.md'],
    });
  });

  it('un récit sans front-matter donne null et [] (mode dégradé)', () => {
    expect(parseEntete('fiches: 1, 2\n\n# Titre\n\nBranche: x\n')).toEqual(VIDE);
  });

  it('un front-matter illisible donne le mode dégradé, sans erreur', () => {
    expect(parseEntete('---\nbranche: [oups\n---\n# T')).toEqual(VIDE);
  });

  it('un champ mal typé est ignoré, pas deviné', () => {
    const text = '---\nbranche: 12\ndebut: demain\nsprints: [1, "a", 0, -3]\ncomptesRendus: oui\n---\n';
    expect(parseEntete(text)).toEqual({ ...VIDE, sprints: [1] });
  });

  it('un champ vide vaut null', () => {
    expect(parseEntete('---\nbranche:\nfin:\n---\n')).toEqual(VIDE);
  });
});

describe('dureeMs', () => {
  it('vient de debut et fin', () => {
    expect(dureeMs('2026-11-14T10:00:00Z', '2026-11-14T10:30:00Z')).toBe(1_800_000);
  });
  it('sans les deux : null', () => {
    expect(dureeMs(null, '2026-11-14')).toBeNull();
    expect(dureeMs('2026-11-14', null)).toBeNull();
  });
  it('jamais 0 : un début égal à la fin, ou après elle, n’est pas une durée mesurée', () => {
    expect(dureeMs('2026-11-14', '2026-11-14')).toBeNull();
    expect(dureeMs('2026-11-15', '2026-11-14')).toBeNull();
  });
  it('une date illisible donne null', () => {
    expect(dureeMs('hier', '2026-11-14')).toBeNull();
  });
});

const sprint = (numero: number, branche: string | null, jour: string, fichier: string) => ({ numero, branche, jour, fichier });

describe('enteteFacts — extraire du journal de branche et des comptes rendus', () => {
  const journal = '# Sprint 2 — but\nStatut: clos   Ouvert: 2026-11-14   Clos: 2026-11-16\nBranche: feat/x\n';

  it('prend la période du journal, et les sprints de cette branche dans cette période', () => {
    const facts = enteteFacts(journal, [
      sprint(95, 'feat/x', '2026-11-16', 'docs/sprints/2026-11-16-sprint-b.md'),
      sprint(94, 'feat/x', '2026-11-14', 'docs/sprints/2026-11-14-sprint-a.md'),
      sprint(93, 'feat/x', '2026-11-10', 'docs/sprints/2026-11-10-sprint-avant.md'),
      sprint(92, 'autre', '2026-11-15', 'docs/sprints/2026-11-15-sprint-autre.md'),
      sprint(91, null, '2026-11-15', 'docs/sprints/2026-11-15-sprint-sans-branche.md'),
    ]);
    expect(facts).toEqual({
      branche: 'feat/x',
      debut: '2026-11-14',
      fin: '2026-11-16',
      sprints: [94, 95],
      comptesRendus: ['docs/sprints/2026-11-14-sprint-a.md', 'docs/sprints/2026-11-16-sprint-b.md'],
    });
  });

  it('un journal sans dates ni branche : null, et aucun sprint deviné', () => {
    expect(enteteFacts('# Sprint 1 — x\n', [sprint(1, 'feat/x', '2026-11-14', 'f.md')])).toEqual({
      branche: null,
      debut: null,
      fin: null,
      sprints: [],
      comptesRendus: [],
    });
  });

  it('un journal encore ouvert (sans Clos) : fin null, sprints depuis l’ouverture', () => {
    const ouvert = '# Sprint 1 — x\nStatut: en cours   Ouvert: 2026-11-14\nBranche: feat/x\n';
    const facts = enteteFacts(ouvert, [sprint(7, 'feat/x', '2026-11-20', 'f.md')]);
    expect(facts).toMatchObject({ fin: null, sprints: [7] });
  });
});

describe('renderEntete', () => {
  it('écrit un front-matter que parseEntete relit à l’identique', () => {
    const facts = {
      branche: 'feat/x',
      debut: '2026-11-14',
      fin: '2026-11-16',
      sprints: [94, 95],
      comptesRendus: ['docs/sprints/a.md', 'docs/sprints/b.md'],
    };
    const text = renderEntete(['20261114131614243', '20261114131614424'], facts);
    expect(text.startsWith('---\nfiches: 20261114131614243, 20261114131614424\n')).toBe(true);
    expect(parseEntete(text)).toEqual({ ...facts, dureeMs: 2 * 86_400_000 });
  });

  it('une donnée absente reste visible mais vide : jamais inventée', () => {
    const text = renderEntete([], { branche: null, debut: null, fin: null, sprints: [], comptesRendus: [] });
    expect(text).toContain('branche:\n');
    expect(parseEntete(text)).toEqual(VIDE);
  });
});
