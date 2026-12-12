import { describe, expect, it } from 'vitest';
import { StubJournalSource, StubRepoSource, StubTranscriptSource } from '../adapters/stubs.js';
import { collectSprintReport } from '../collect.js';
import { renderSprintReportMarkdown } from '../domain/render.js';
import { OPENING_DATED_MEASURED_NOTE, OPENING_DATED_NOTE } from '../domain/types.js';

// Fiche 20261201102628614 : l'outil date le sprint lui-même (heure d'ouverture posée par `sprint start`),
// même quand aucune supervision n'est branchée.
const sansSupervision = { journal: new StubJournalSource([]), transcript: new StubTranscriptSource(), repo: new StubRepoSource() };
const base = {
  projectRoot: '/fake/project',
  repoRoot: '/fake/repo',
  slug: 'sans-supervision',
  allowUndated: true,
  now: () => '2026-12-01T12:30:00.000Z',
};

describe('collectSprintReport — sprint daté par son ouverture', () => {
  it('sans checkpoint mais avec une heure d’ouverture : la durée court de l’ouverture à la clôture', () => {
    const report = collectSprintReport({ ...base, openedAt: '2026-12-01T10:00:00.000Z' }, sansSupervision);
    expect(report.window).toEqual({ startTs: '2026-12-01T10:00:00.000Z', endTs: '2026-12-01T12:30:00.000Z' });
    expect(report.duration.ms).toBe(2.5 * 3600 * 1000);
  });

  it('les jetons restent non mesurés, et le compte rendu le dit sans faux zéro', () => {
    const report = collectSprintReport({ ...base, openedAt: '2026-12-01T10:00:00.000Z' }, sansSupervision);
    const md = renderSprintReportMarkdown(report);
    const enClair = md.split('## En clair')[1]?.split('##')[0] ?? '';
    expect(enClair).toContain('2 h 30');
    expect(enClair).toContain('pas mesurés');
    expect(md).not.toMatch(/\*\*0 tokens\*\*/);
  });

  it('sans heure d’ouverture ni checkpoint : toujours non daté (comportement inchangé)', () => {
    const report = collectSprintReport(base, sansSupervision);
    expect(report.duration.ms).toBe(0);
    expect(report.tokens.note).toMatch(/supervision absente/i);
  });

  it('une heure d’ouverture illisible est ignorée : non daté plutôt qu’une durée absurde', () => {
    const report = collectSprintReport({ ...base, openedAt: 'pas-une-date' }, sansSupervision);
    expect(report.duration.ms).toBe(0);
  });

  it('un checkpoint de supervision garde la priorité sur l’heure d’ouverture', () => {
    const journal = new StubJournalSource([
      { ts: '2026-12-01T08:00:00.000Z', slug: 'precedent', runId: 'r' },
      { ts: '2026-12-01T09:00:00.000Z', slug: 'sans-supervision', runId: 'r' },
    ]);
    const report = collectSprintReport({ ...base, openedAt: '2026-12-01T10:00:00.000Z' }, { ...sansSupervision, journal });
    expect(report.duration.ms).toBe(3600 * 1000);
  });

  describe('le dernier run du dépôt vient d’une autre session, avant l’ouverture (fiche 20261212143926809)', () => {
    const vieuxRun = new StubJournalSource([{ ts: '2026-12-01T07:00:00.000Z', slug: 'autre-sprint', runId: 'r-vieux' }], [], '2026-12-01T06:00:00.000Z');
    const ouverture = { ...base, openedAt: '2026-12-01T10:00:00.000Z' };

    it('la fenêtre part de l’ouverture, et les jetons sont ceux des transcripts dans cette fenêtre', () => {
      const transcript = new StubTranscriptSource([
        { ts: '2026-12-01T06:30:00.000Z', sessionId: 's1', inputTokens: 999, outputTokens: 999 }, // pendant le vieux run
        { ts: '2026-12-01T11:00:00.000Z', sessionId: 's1', inputTokens: 100, outputTokens: 20 },
      ]);
      const report = collectSprintReport(ouverture, { ...sansSupervision, journal: vieuxRun, transcript });
      expect(report.window).toEqual({ startTs: '2026-12-01T10:00:00.000Z', endTs: '2026-12-01T12:30:00.000Z' });
      expect(report.tokens).toMatchObject({ grain: 'sprint', totalTokens: 120, note: OPENING_DATED_MEASURED_NOTE });
      const enClair = renderSprintReportMarkdown(report).split('## En clair')[1]?.split('##')[0] ?? '';
      expect(enClair).toContain('**120 tokens**');
      expect(enClair).toContain('ne sont **pas mesurés**');
    });

    it('aucun relevé dans la fenêtre : jetons non mesurés, jamais le total de la session', () => {
      const transcript = new StubTranscriptSource([{ ts: '2026-12-01T06:30:00.000Z', sessionId: 's1', inputTokens: 999, outputTokens: 999 }]);
      const report = collectSprintReport(ouverture, { ...sansSupervision, journal: vieuxRun, transcript });
      expect(report.tokens).toMatchObject({ grain: 'session', totalTokens: 0, note: OPENING_DATED_NOTE });
      expect(renderSprintReportMarkdown(report)).not.toMatch(/\*\*0 tokens\*\*/);
    });
  });
});
