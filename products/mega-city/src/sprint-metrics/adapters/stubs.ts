/**
 * Stubs en mémoire, ZÉRO I/O — ceux qu'utilisent les tests d'intégration du
 * domaine (même convention que `tools/outcomes/sources.ts#StubSource`).
 */
import type { BlockedEscalationEvent, JournalSource, SprintCheckpointEvent } from '../ports/JournalSource.js';
import type { MergedPrRecord, RepoSource, ShippedFicheRecord } from '../ports/RepoSource.js';
import type { TranscriptSource, TranscriptSourceStatus, UsageEvent } from '../ports/TranscriptSource.js';

export class StubJournalSource implements JournalSource {
  constructor(
    private readonly checkpoints: SprintCheckpointEvent[] = [],
    private readonly blockedEscalations: BlockedEscalationEvent[] = [],
    private readonly runStartTs: string | undefined = undefined,
    /** Run courant ; par défaut, celui du dernier checkpoint (ou undefined si aucun). */
    private readonly currentRunId: string | undefined = undefined,
  ) {}

  listSprintCheckpoints(): SprintCheckpointEvent[] {
    return this.checkpoints;
  }

  listBlockedEscalations(): BlockedEscalationEvent[] {
    return this.blockedEscalations;
  }

  runStartedTs(): string | undefined {
    return this.runStartTs;
  }

  latestRunId(): string | undefined {
    return this.currentRunId ?? this.checkpoints[this.checkpoints.length - 1]?.runId;
  }
}

export class StubTranscriptSource implements TranscriptSource {
  constructor(
    private readonly events: UsageEvent[] = [],
    private readonly status: TranscriptSourceStatus = { location: 'stub', found: true },
  ) {}

  listUsageEvents(): UsageEvent[] {
    return this.events;
  }

  describeSource(): TranscriptSourceStatus {
    return this.status;
  }
}

export class StubRepoSource implements RepoSource {
  constructor(
    private readonly fiches: ShippedFicheRecord[] = [],
    private readonly prs: MergedPrRecord[] = [],
  ) {}

  listShippedFiches(): ShippedFicheRecord[] {
    return this.fiches;
  }

  listMergedPrs(): MergedPrRecord[] {
    return this.prs;
  }
}
