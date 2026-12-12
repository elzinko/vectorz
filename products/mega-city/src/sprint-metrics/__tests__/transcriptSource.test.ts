import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClaudeCodeTranscriptSource } from '../adapters/transcriptSource.js';

let dir: string;
let transcriptPath: string;

function line(obj: Record<string, unknown>): string {
  return JSON.stringify(obj);
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'sprint-metrics-transcript-'));
  transcriptPath = join(dir, 'session.jsonl');
});

describe('ClaudeCodeTranscriptSource (fixture jsonl réelle sur disque)', () => {
  it('extrait les lignes assistant qui portent message.usage, avec ts et sessionId', () => {
    const lines = [
      line({ type: 'user', timestamp: '2026-08-30T09:00:00.000Z', sessionId: 's1', message: { role: 'user' } }),
      line({
        type: 'assistant',
        timestamp: '2026-08-30T09:30:00.000Z',
        sessionId: 's1',
        message: { usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } },
      }),
      line({ type: 'assistant', timestamp: '2026-08-30T09:31:00.000Z', sessionId: 's1', message: { content: [] } }), // pas d'usage
    ];
    writeFileSync(transcriptPath, `${lines.join('\n')}\n`, 'utf8');

    const source = new ClaudeCodeTranscriptSource();
    expect(source.listUsageEvents('/fake/project', { transcript: transcriptPath })).toEqual([
      { ts: '2026-08-30T09:30:00.000Z', sessionId: 's1', inputTokens: 10, outputTokens: 5, cacheRead: 0, cacheCreation: 0 },
    ]);
  });

  it('capte les tokens de cache À PART : inputTokens = entrée neuve seule (fiche 20261017110956989)', () => {
    const lines = [
      line({
        type: 'assistant',
        timestamp: '2026-08-30T09:30:00.000Z',
        sessionId: 's1',
        message: { usage: { input_tokens: 2, output_tokens: 100, cache_creation_input_tokens: 500, cache_read_input_tokens: 300 } },
      }),
    ];
    writeFileSync(transcriptPath, `${lines.join('\n')}\n`, 'utf8');

    const source = new ClaudeCodeTranscriptSource();
    const [event] = source.listUsageEvents('/fake/project', { transcript: transcriptPath });
    expect(event.inputTokens).toBe(2); // entrée NEUVE seule, le cache n'est plus fondu dedans
    expect(event.cacheCreation).toBe(500);
    expect(event.cacheRead).toBe(300);
    expect(event.outputTokens).toBe(100);
  });

  it('ligne JSON corrompue → ignorée, jamais fatale', () => {
    writeFileSync(transcriptPath, '{not json\n', 'utf8');
    const source = new ClaudeCodeTranscriptSource();
    expect(source.listUsageEvents('/fake/project', { transcript: transcriptPath })).toEqual([]);
  });

  it('trouve les transcripts d’une session de worktree, dont le chemin contient .claude (fiche 20261008182705779)', () => {
    const projectsDir = mkdtempSync(join(tmpdir(), 'claude-projects-'));
    const projectRoot = '/Users/moi/depot/.claude/worktrees/ma-session';
    const sessionDir = join(projectsDir, '-Users-moi-depot--claude-worktrees-ma-session');
    mkdirSync(sessionDir);
    writeFileSync(
      join(sessionDir, 's1.jsonl'),
      `${line({ type: 'assistant', timestamp: '2026-08-30T09:30:00.000Z', sessionId: 's1', message: { usage: { input_tokens: 7, output_tokens: 3 } } })}\n`,
      'utf8',
    );
    const source = new ClaudeCodeTranscriptSource();
    expect(source.describeSource(projectRoot, { claudeProjectsDir: projectsDir })).toEqual({ location: sessionDir, found: true });
    const [event] = source.listUsageEvents(projectRoot, { claudeProjectsDir: projectsDir });
    expect(event).toMatchObject({ inputTokens: 7, outputTokens: 3 });
  });

  it('dit le dossier cherché quand il n’existe pas', () => {
    const projectsDir = mkdtempSync(join(tmpdir(), 'claude-projects-'));
    const source = new ClaudeCodeTranscriptSource();
    expect(source.describeSource('/nulle/part', { claudeProjectsDir: projectsDir })).toEqual({
      location: join(projectsDir, '-nulle-part'),
      found: false,
    });
  });

  describe('une réponse compte une fois, sous-agents compris (fiche 20261212144333111)', () => {
    const usageLine = (id: string | undefined, input: number, ts = '2026-08-30T09:30:00.000Z') =>
      line({ type: 'assistant', timestamp: ts, sessionId: 's1', message: { ...(id ? { id } : {}), usage: { input_tokens: input, output_tokens: 1 } } });

    it('deux lignes d’une même réponse comptent une fois ; une ligne sans identifiant compte toujours', () => {
      writeFileSync(
        transcriptPath,
        `${[usageLine('msg_a', 10), usageLine('msg_a', 10), usageLine('msg_b', 20), usageLine(undefined, 5)].join('\n')}\n`,
        'utf8',
      );
      const events = new ClaudeCodeTranscriptSource().listUsageEvents('/fake/project', { transcript: transcriptPath });
      expect(events.map((e) => e.inputTokens)).toEqual([10, 20, 5]);
    });

    it('lit aussi le transcript d’un sous-agent, rangé sous <session>/subagents/', () => {
      const projectsDir = mkdtempSync(join(tmpdir(), 'claude-projects-'));
      const sessionDir = join(projectsDir, '-depot');
      mkdirSync(join(sessionDir, 's1', 'subagents'), { recursive: true });
      writeFileSync(join(sessionDir, 's1.jsonl'), `${usageLine('msg_session', 100)}\n`, 'utf8');
      writeFileSync(join(sessionDir, 's1', 'subagents', 'agent-x.jsonl'), `${usageLine('msg_agent', 40)}\n`, 'utf8');
      const events = new ClaudeCodeTranscriptSource().listUsageEvents('/depot', { claudeProjectsDir: projectsDir });
      expect(events.map((e) => e.inputTokens).sort((a, b) => a - b)).toEqual([40, 100]);
    });

    it('le mode fichier unique ne lit que ce fichier, sans ses sous-agents', () => {
      const projectsDir = mkdtempSync(join(tmpdir(), 'claude-projects-'));
      const sessionDir = join(projectsDir, '-depot');
      mkdirSync(join(sessionDir, 's1', 'subagents'), { recursive: true });
      const session = join(sessionDir, 's1.jsonl');
      writeFileSync(session, `${usageLine('msg_session', 100)}\n`, 'utf8');
      writeFileSync(join(sessionDir, 's1', 'subagents', 'agent-x.jsonl'), `${usageLine('msg_agent', 40)}\n`, 'utf8');
      const events = new ClaudeCodeTranscriptSource().listUsageEvents('/depot', { transcript: session, claudeProjectsDir: projectsDir });
      expect(events.map((e) => e.inputTokens)).toEqual([100]);
    });
  });
});
