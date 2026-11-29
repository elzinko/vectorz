/**
 * Le rattachement des lancements et des sprints à une session (fiche 20261128094701695) : par branche
 * quand le journal la porte, sinon par période ; deux sessions qui se chevauchent ne se partagent jamais
 * un moment — dans le doute, il n'est à aucune des deux.
 */
import { describe, expect, it } from 'vitest';
import { attach, branchGroup, branchOfLabel, recitExcerpt, sprintRange, stageCounts } from './sessionsModel.js';
import type { BoardChantier, PilotageSession, SprintSummary } from './types.js';

const session = (over: Partial<PilotageSession>): PilotageSession => ({ date: '2026-11-10', title: 't', file: 'f.md', fiches: [], prs: [], ...over });

const chantier = (key: string, label: string, startedAt: string): BoardChantier => ({
  key,
  name: key,
  state: 'done',
  age: '',
  merged: [],
  sessions: [{ id: `${key}-s`, label, state: 'done', startedAt, lastAt: startedAt, events: [] }],
});

const sprint = (slug: string, jour: string, over: Partial<SprintSummary> = {}): SprintSummary => ({
  slug,
  fichier: `docs/sprints/${slug}.md`,
  jour,
  fin: `${jour}T12:00:00Z`,
  dureeMs: null,
  tokens: null,
  livrees: [],
  blocages: null,
  ...over,
});

describe('attach — deux sessions qui se chevauchent', () => {
  // A et B travaillent le même jour sur deux branches, leurs périodes publiées se recouvrent.
  const sessions = [
    session({ title: 'B', date: '2026-11-10', branche: 'feat/b', debut: '2026-11-09T08:00:00Z', fin: '2026-11-10T20:00:00Z' }),
    session({ title: 'A', date: '2026-11-10', branche: 'feat/a', debut: '2026-11-09T09:00:00Z', fin: '2026-11-10T19:00:00Z' }),
  ];
  const chantiers = [chantier('run-a', 'feat/a', '2026-11-09T10:00:00Z'), chantier('run-b', 'feat/b', '2026-11-09T11:00:00Z')];

  it('une branche que le journal porte range chaque lancement sous SA session', () => {
    expect(attach(sessions, 0, chantiers, []).launches.map((l) => l.chantier.key)).toEqual(['run-b']);
    expect(attach(sessions, 1, chantiers, []).launches.map((l) => l.chantier.key)).toEqual(['run-a']);
  });

  it('un lancement sans branche lisible, dans deux périodes qui se recouvrent, n’est à aucune des deux', () => {
    const anonymous = [chantier('run-x', 'Orchestration · pilote', '2026-11-09T12:00:00Z')];
    expect(attach(sessions, 0, anonymous, []).launches).toEqual([]);
    expect(attach(sessions, 1, anonymous, []).launches).toEqual([]);
  });

  it('un lancement sans branche lisible, dans UNE seule période, se range par la période', () => {
    const anonymous = [chantier('run-x', 'Orchestration · pilote', '2026-11-10T19:30:00Z')];
    expect(attach(sessions, 0, anonymous, []).launches.map((l) => l.chantier.key)).toEqual(['run-x']);
    expect(attach(sessions, 1, anonymous, []).launches).toEqual([]);
  });

  it('une branche d’une autre session ne se range jamais ici, même dans la période', () => {
    const only = [sessions[1] as PilotageSession];
    const other = [chantier('run-b', 'feat/b', '2026-11-09T11:00:00Z')];
    expect(attach(only, 0, other, []).launches).toEqual([]);
  });
});

describe('attach — la période seule, sans en-tête publié', () => {
  const sessions = [session({ date: '2026-11-10' }), session({ date: '2026-11-04' })];

  it('range par la fenêtre entre la session précédente et la date de clôture, fin incluse', () => {
    const chantiers = [chantier('r1', 'feat/x', '2026-11-05T09:00:00Z'), chantier('r2', 'feat/x', '2026-11-10T23:00:00Z'), chantier('r3', 'feat/x', '2026-11-04T23:00:00Z')];
    expect(attach(sessions, 0, chantiers, []).launches.map((l) => l.chantier.key)).toEqual(['r1', 'r2']);
    expect(attach(sessions, 1, chantiers, []).launches.map((l) => l.chantier.key)).toEqual(['r3']);
  });

  it('les lancements sont rendus du plus ancien au plus récent', () => {
    const chantiers = [chantier('late', 'feat/x', '2026-11-09T09:00:00Z'), chantier('early', 'feat/x', '2026-11-06T09:00:00Z')];
    expect(attach(sessions, 0, chantiers, []).launches.map((l) => l.chantier.key)).toEqual(['early', 'late']);
  });
});

describe('attach — les sprints', () => {
  it('les numéros que la session publie font foi, même hors de sa période', () => {
    const sessions = [session({ date: '2026-11-10', sprints: [7, 9] })];
    const sprints = [sprint('un', '2026-11-01', { numero: 7 }), sprint('deux', '2026-11-10', { numero: 8 }), sprint('trois', '2026-11-02', { numero: 9 })];
    expect(attach(sessions, 0, [], sprints).sprints.map((s) => s.slug)).toEqual(['un', 'trois']);
  });

  it('sans numéros, par la période et la branche : un sprint d’une autre branche reste dehors', () => {
    const sessions = [session({ date: '2026-11-10', branche: 'feat/a' })];
    const sprints = [sprint('ici', '2026-11-09', { branche: 'feat/a' }), sprint('ailleurs', '2026-11-09', { branche: 'feat/b' }), sprint('sans', '2026-11-09')];
    expect(attach(sessions, 0, [], sprints).sprints.map((s) => s.slug)).toEqual(['ici', 'sans']);
  });
});

describe('stageCounts — le compte par étape, sur la liste qu’on lui donne', () => {
  it('compte chaque étape, accorde le pluriel et met à part les fiches sans titre publié', () => {
    expect(stageCounts(['done', 'done', 'idea', 'parked', null])).toBe('2 livrées, 1 idée, 1 parkée, 1 sans titre publié');
    expect(stageCounts([])).toBe('');
  });
});

describe('recitExcerpt — le récit sans son rangement, coupé entre deux sections', () => {
  const long = 'x'.repeat(1000);
  it('écarte la ligne fiches: du vieux format, un en-tête YAML et le titre', () => {
    const old = recitExcerpt('fiches: 1,2,3\n# Titre\n\n## En clair\n\nTexte');
    expect(old.text).toBe('## En clair\n\nTexte');
    const yaml = recitExcerpt('---\nbranche: feat/a\nsprints: [1]\n---\n# Titre\n\n## En clair\n\nTexte');
    expect(yaml.text).toBe('## En clair\n\nTexte');
    expect(yaml.cut).toBe(false);
  });

  it('garde au moins deux sections, puis s’arrête avant celle qui dépasse la borne, sans la couper', () => {
    const out = recitExcerpt(`## A\n\n${long}\n\n## B\n\n${long}\n\n## C\n\n${long}\n\n## D\n\nfin`);
    expect(out.cut).toBe(true);
    expect(out.text).toContain('## B');
    expect(out.text).not.toContain('## C');
    expect(out.text.endsWith(long)).toBe(true);
  });
});

describe('petits assistants', () => {
  it('branchOfLabel ne prend pour branche que ce qui en a la forme', () => {
    expect(branchOfLabel('feat/carte · activité', new Set())).toBe('feat/carte');
    expect(branchOfLabel('claude/run-carte', new Set())).toBe('claude/run-carte');
    expect(branchOfLabel('Orchestration · pilote', new Set())).toBeNull();
    expect(branchOfLabel('main · pilote', new Set(['main']))).toBe('main');
  });

  it('branchGroup regroupe sous le préfixe, « main » reste seul', () => {
    expect(branchGroup('feat/0191')).toBe('feat/…');
    expect(branchGroup('main')).toBe('main');
  });

  it('un récit sans section, ou une seule section énorme, s’arrête à la fin d’un paragraphe sous la borne dure', () => {
    const paragraphe = `${'mot '.repeat(200)}fin.`;
    const blob = Array.from({ length: 20 }, () => paragraphe).join('\n\n');
    const sansSection = recitExcerpt(blob);
    expect(sansSection.cut).toBe(true);
    expect(sansSection.text.length).toBeLessThanOrEqual(6000);
    expect(sansSection.text.endsWith('fin.')).toBe(true);
    const uneSection = recitExcerpt(`## En clair\n\n${blob}`);
    expect(uneSection.cut).toBe(true);
    expect(uneSection.text.length).toBeLessThanOrEqual(6000);
  });

  it('sprintRange dit « 7 à 26 », « 7 » ou rien', () => {
    expect(sprintRange([26, 7, 9])).toBe('sprints 7 à 26');
    expect(sprintRange([7])).toBe('sprint 7');
    expect(sprintRange([])).toBeNull();
    expect(sprintRange(undefined)).toBeNull();
  });
});
