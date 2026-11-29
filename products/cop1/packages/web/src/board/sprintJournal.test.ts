/**
 * Ce que la page d'un sprint tire du journal et des captures (fiche 20261128094701643) : les moments du
 * lancement dans la fenêtre du sprint, et sa rétro. Hors de ce que la méthode publie, la réponse est
 * « non publié », jamais une liste vide qui laisserait croire à un journal muet.
 */
import { describe, expect, it } from 'vitest';
import type { RetroCapture } from './retroCaptures.js';
import { journalOf, retroOf } from './sprintJournal.js';
import type { BoardChantier, SprintSummary, TimelineEvent } from './types.js';

const sprint = (extra: Partial<SprintSummary> = {}): SprintSummary => ({
  slug: 'le-sprint',
  fichier: 'docs/sprints/2026-11-04-sprint-le-sprint.md',
  jour: '2026-11-04',
  fin: '2026-11-04T11:44:30.000Z',
  dureeMs: 210_000,
  tokens: null,
  livrees: [],
  blocages: 0,
  ...extra,
});

const event = (at: string | undefined, title: string, kind: TimelineEvent['kind'] = 'gate'): TimelineEvent => ({
  when: 'il y a 1 j',
  kind,
  title,
  ...(at ? { at } : {}),
  session: 'main',
});

/** Un chantier dont le fil fusionné va du plus récent au plus ancien, comme le daemon le publie. */
const chantier = (merged: TimelineEvent[]): BoardChantier => ({ key: 'k', name: 'k', state: 'done', age: 'hier', sessions: [], merged });

const FIL = chantier([
  event('2026-11-04T11:44:40.000Z', 'Reprise après le jalon'),
  event('2026-11-04T11:44:30.000Z', 'Jalon sprint-le-sprint-checkpoint'),
  event('2026-11-04T11:41:00.000Z', 'Run démarré', 'lancement'),
]);

describe('journalOf — les moments du lancement dans la fenêtre du sprint', () => {
  it('les liste dans l’ordre du temps, avec l’heure, le nom en français et la session', () => {
    const j = journalOf(sprint(), [FIL]);
    expect(j.kind).toBe('moments');
    if (j.kind !== 'moments') return;
    expect(j.lines.map((l) => [l.heure, l.label])).toEqual([
      ['11:41', 'Lancement'],
      ['11:44', 'Fin de sprint'],
      ['11:44', 'Reprise'],
    ]);
    expect(j.lines[1]?.detail).toBe('le sprint');
    expect(j.lines[0]?.detail).toBe('');
  });

  it('écarte la fin du sprint d’avant, et sa reprise, quand la fenêtre d’un long sprint la contient', () => {
    const avant = chantier([
      event('2026-11-04T11:44:40.000Z', 'Reprise après le jalon'),
      event('2026-11-04T11:44:30.000Z', 'Jalon sprint-le-sprint-checkpoint'),
      event('2026-11-04T11:42:10.000Z', 'Reprise après le jalon'),
      event('2026-11-04T11:42:00.000Z', 'Jalon sprint-un-autre-sprint-checkpoint'),
    ]);
    const j = journalOf(sprint({ dureeMs: 300_000 }), [avant]);
    expect(j.kind === 'moments' && j.lines.map((l) => l.label)).toEqual(['Fin de sprint', 'Reprise']);
  });

  it('un nom de sprint tronqué par le journal reste le même sprint', () => {
    const long = sprint({ slug: 'un-sprint-au-nom-vraiment-tres-long-pour-la-methode' });
    const fil = chantier([event('2026-11-04T11:44:30.000Z', 'Jalon sprint-un-sprint-au-nom-vraiment-checkpoint')]);
    expect(journalOf(long, [fil]).kind).toBe('moments');
  });

  it('un jalon au nom plus long que celui du sprint nomme un autre sprint : il est écarté', () => {
    const court = sprint({ slug: 'mission-control' });
    const fil = chantier([event('2026-11-04T11:44:30.000Z', 'Jalon sprint-mission-control-prend-l-habillage-checkpoint')]);
    expect(journalOf(court, [fil]).kind).toBe('aucun');
  });

  it('un nom coupé au milieu d’un mot ne suffit pas à nommer le sprint', () => {
    const long = sprint({ slug: 'mission-controle-qualite' });
    const fil = chantier([event('2026-11-04T11:44:30.000Z', 'Jalon sprint-mission-control-checkpoint')]);
    expect(journalOf(long, [fil]).kind).toBe('aucun');
  });

  it('laisse de côté un moment hors de la fenêtre', () => {
    const autre = chantier([event('2026-11-04T15:00:00.000Z', 'Run démarré', 'lancement'), event('2026-11-03T11:00:00.000Z', 'Run démarré', 'lancement')]);
    const j = journalOf(sprint(), [FIL, autre]);
    expect(j.kind === 'moments' && j.lines).toHaveLength(3);
  });

  it('sans fin ni durée publiées, la fenêtre n’existe pas : non publié', () => {
    expect(journalOf(sprint({ fin: null }), [FIL]).kind).toBe('non-publie');
    expect(journalOf(sprint({ dureeMs: null }), [FIL]).kind).toBe('non-publie');
  });

  it('un sprint plus ancien que le plus ancien moment du journal : non publié, pas « aucun moment »', () => {
    const vieux = sprint({ jour: '2026-10-01', fin: '2026-10-01T10:00:00.000Z' });
    expect(journalOf(vieux, [FIL]).kind).toBe('non-publie');
    expect(journalOf(vieux, []).kind).toBe('non-publie');
  });

  it('un sprint plus récent que le dernier moment du journal : non publié, le journal n’y est pas encore', () => {
    expect(journalOf(sprint({ fin: '2026-11-04T13:00:00.000Z' }), [FIL]).kind).toBe('non-publie');
  });

  it('une fenêtre couverte par le journal mais sans moment le dit', () => {
    const tard = chantier([event('2026-11-04T09:00:00.000Z', 'Run démarré', 'lancement'), event('2026-11-04T15:00:00.000Z', 'Run démarré', 'lancement')]);
    expect(journalOf(sprint(), [tard]).kind).toBe('aucun');
  });

  it('un moment sans instant lisible n’entre dans aucune fenêtre', () => {
    const sansHeure = chantier([
      event(undefined, 'Run démarré', 'lancement'),
      event('2026-11-04T11:44:30.000Z', 'Jalon sprint-le-sprint-checkpoint'),
      event('2026-11-04T11:41:00.000Z', 'Run démarré', 'lancement'),
    ]);
    const j = journalOf(sprint(), [sansHeure]);
    expect(j.kind === 'moments' && j.lines).toHaveLength(2);
  });
});

const capture = (over: Partial<RetroCapture> = {}): RetroCapture => ({
  file: 'docs/captures/2026-11-03-retro-x.md',
  date: '2026-11-03',
  theme: 'Rétro des sprints 27-28',
  scope: 'les sprints 27 et 28',
  participants: [],
  actions: [],
  ...over,
});

describe('retroOf — la rétro d’un sprint, d’après le lien que la méthode publie', () => {
  it('« faite » quand la méthode dit quelle capture a relu le sprint, avec cette capture', () => {
    const c = capture({ file: 'docs/captures/2026-11-05-retro-relue.md', date: '2026-11-05' });
    const r = retroOf(sprint({ retro: c.file }), [capture(), c]);
    expect(r.faite?.file).toBe(c.file);
    expect(r.published).toBe(true);
  });

  it('un texte de capture qui écrit le nom du sprint ne suffit plus : seul le lien publié compte', () => {
    const c = capture({ date: '2026-11-05', scope: 'le sprint le-sprint relu' });
    expect(retroOf(sprint({ retro: null }), [c]).faite).toBeNull();
    expect(retroOf(sprint(), [c]).faite).toBeNull();
  });

  it('retro null : publié, aucune capture ne l’a relu ; retro absent : la méthode ne publie pas le lien', () => {
    expect(retroOf(sprint({ retro: null }), [capture()])).toMatchObject({ faite: null, published: true });
    expect(retroOf(sprint(), [capture()])).toMatchObject({ faite: null, published: false });
  });

  it('la précédente est la capture la plus récente datée avant le jour du sprint', () => {
    const avant = capture({ file: 'a.md', date: '2026-11-03' });
    const plusVieille = capture({ file: 'b.md', date: '2026-10-01' });
    const apres = capture({ file: 'c.md', date: '2026-11-05' });
    expect(retroOf(sprint(), [plusVieille, apres, avant]).precedente?.file).toBe('a.md');
  });

  it('aucune capture avant le sprint : pas de précédente', () => {
    expect(retroOf(sprint(), [capture({ date: '2026-11-04' })]).precedente).toBeNull();
  });
});
