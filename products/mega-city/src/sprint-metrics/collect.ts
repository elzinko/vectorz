import { computeSprintWindow } from './domain/duration.js';
import { summarizeBlockages, summarizeIntegrations, summarizePrRetouches, summarizeShippedFeatures } from './domain/kpi.js';
import { parseSprintLot } from './domain/lot.js';
import { buildSprintReport } from './domain/report.js';
import { attributeTokens } from './domain/tokens.js';
import {
  OPENING_DATED_MEASURED_NOTE,
  OPENING_DATED_NOTE,
  type ReviewMode,
  type SprintReport,
  type SprintWindow,
  type TokensSummary,
  UNDATED_NOTE,
} from './domain/types.js';
import type { JournalSource } from './ports/JournalSource.js';
import type { RepoSource } from './ports/RepoSource.js';
import type { TranscriptSource, TranscriptSourceOptions } from './ports/TranscriptSource.js';

export interface CollectSprintReportInput {
  /** Racine produit portant `.supervision/` et les transcripts (ex. `products/mega-city`). */
  projectRoot: string;
  /** Racine git portant `features/done/` et les PR (ex. racine du repo vectorz). */
  repoRoot: string;
  slug: string;
  product?: string;
  /** Contenu de `SPRINT.md` : son `## Lot` donne le périmètre « ce sprint » (ADR-0068). Absent → lot vide. */
  sprintMd?: string;
  /**
   * Dégradation : sans gate `sprint-<slug>-checkpoint`, dater le sprint est impossible. Par défaut on
   * JETTE (contrat testé). `allowUndated` rend plutôt un rapport NON DATÉ (lot seulement, durée/tokens à
   * zéro avec mention) — ce que `close` veut pour committer un compte rendu même hors supervision (ADR-0068).
   */
  allowUndated?: boolean;
  /**
   * Heure d'ouverture du sprint (ISO 8601), notée par `sprint start`. Sans checkpoint de supervision, elle
   * borne la fenêtre : la durée court de l'ouverture à la clôture (fiche 20261201102628614). Illisible → ignorée.
   */
  openedAt?: string;
  /** Mode de revue du run (`local` | `pr-codex`), déduit de la config par l'appelant I/O et posé sur les tokens (fiche 20261017110956989). */
  reviewMode?: ReviewMode;
  /** Le numéro continu, le but complet, la branche et la raison d'abandon, posés par `close` (fiche 20261114131612204). */
  numero?: number;
  but?: string;
  branche?: string;
  abandon?: string;
  /** Horloge injectable — déterminisme des tests. */
  now?: () => string;
  /** Override de résolution des transcripts (tests / `--transcript`). */
  transcriptOptions?: TranscriptSourceOptions;
}

export interface SprintMetricsPorts {
  journal: JournalSource;
  transcript: TranscriptSource;
  repo: RepoSource;
}

/** La fenêtre « ouverture → clôture », ou null si l'heure d'ouverture manque, est illisible ou postérieure à la clôture. */
function openingWindow(openedAt: string | undefined, closedAt: string) {
  if (openedAt === undefined) return null;
  const start = Date.parse(openedAt);
  const end = Date.parse(closedAt);
  if (Number.isNaN(start) || Number.isNaN(end) || start > end) return null;
  return { startTs: new Date(start).toISOString(), endTs: closedAt, durationMs: end - start };
}

/**
 * Les jetons d'un sprint daté par son ouverture (fiche 20261212143926809) : ceux des transcripts DANS la
 * fenêtre. Aucun relevé dedans → « non mesurés », jamais le total de toute la session ni un faux zéro.
 */
function openingTokens(input: CollectSprintReportInput, transcript: TranscriptSource, window: SprintWindow): TokensSummary {
  const events = transcript.listUsageEvents(input.projectRoot, { ...input.transcriptOptions, window });
  const measured = attributeTokens(events, window);
  if (measured.grain === 'sprint' && measured.totalTokens > 0) return { ...measured, note: OPENING_DATED_MEASURED_NOTE };
  return { grain: 'session', inputTokens: 0, outputTokens: 0, cacheRead: 0, cacheCreation: 0, totalTokens: 0, note: OPENING_DATED_NOTE };
}

/**
 * Composant DÉTERMINISTE (fiche 20260826082120062) : rejouer la collecte sur
 * les mêmes fixtures produit les mêmes chiffres. Orchestre les 3 ports à
 * travers le domaine pur — zéro logique métier ici.
 */
export function collectSprintReport(input: CollectSprintReportInput, ports: SprintMetricsPorts): SprintReport {
  const generatedAt = (input.now ?? (() => new Date().toISOString()))();
  const header = { numero: input.numero, but: input.but, branche: input.branche, abandon: input.abandon };

  // Périmètre « ce sprint » : le lot scellé de SPRINT.md (ADR-0068), jamais les incréments de session.
  const lot = { entries: input.sprintMd ? parseSprintLot(input.sprintMd) : [] };

  const checkpoints = ports.journal.listSprintCheckpoints(input.projectRoot);
  // Le run COURANT (le plus récent) : on apparie le sprint à SON run, pas à un vieux checkpoint
  // d'un autre run (fiche 20261002230039863).
  const currentRunId = ports.journal.latestRunId(input.projectRoot);
  const window = computeSprintWindow(
    checkpoints,
    input.slug,
    (runId) => ports.journal.runStartedTs(input.projectRoot, runId),
    currentRunId,
    input.openedAt,
  );
  if (window === null) {
    if (!input.allowUndated) {
      throw new Error(
        `sprint-metrics: aucun checkpoint de sprint trouvé pour "${input.slug}" — impossible de dater le sprint.\n` +
          `  Cherché sous « .supervision/runs » de la racine déclarée dans .mcp.json ` +
          `(SUPERVISION_PROJECT_ROOT), à défaut sous ${input.projectRoot}.\n` +
          `  Pointe la bonne racine avec --root <projet supervisé>, ou vérifie que le run a bien été journalisé.`,
      );
    }
    const opened = openingWindow(input.openedAt, generatedAt);
    if (opened !== null) {
      // Daté par l'ouverture seule : durée connue ; jetons lus dans cette fenêtre, sinon dits non mesurés.
      return buildSprintReport({
        slug: input.slug,
        product: input.product,
        window: opened,
        tokens: { ...openingTokens(input, ports.transcript, opened), mode: input.reviewMode },
        shippedFeatures: { count: 0, ids: [] },
        blockages: { count: 0, events: [] },
        prRetouches: { total: 0, sansRetouche: 0, indetermine: 0 },
        lot,
        generatedAt,
        ...header,
      });
    }
    // Non daté : on NE SCANNE PAS l'historique (git merges, transcripts, fiches) — tout serait à zéro
    // sur une fenêtre vide, et le scan est coûteux sur un vrai dépôt. Lot seulement, KPIs à zéro,
    // mention honnête (jamais un faux chiffre). C'est le mode de `close` (ADR-0068, dégradation connue).
    return buildSprintReport({
      slug: input.slug,
      product: input.product,
      window: { startTs: generatedAt, endTs: generatedAt, durationMs: 0 },
      tokens: { grain: 'session', inputTokens: 0, outputTokens: 0, cacheRead: 0, cacheCreation: 0, totalTokens: 0, mode: input.reviewMode, note: UNDATED_NOTE },
      shippedFeatures: { count: 0, ids: [] },
      blockages: { count: 0, events: [] },
      prRetouches: { total: 0, sansRetouche: 0, indetermine: 0 },
      lot,
      generatedAt,
      ...header,
    });
  }

  const transcriptOptions = { ...input.transcriptOptions, window };
  const tokens = {
    ...attributeTokens(
      ports.transcript.listUsageEvents(input.projectRoot, transcriptOptions),
      window,
      ports.transcript.describeSource(input.projectRoot, transcriptOptions),
    ),
    mode: input.reviewMode, // mode DÉDUIT au rapport (fiche 20261017110956989) — l'attribution reste pure
  };
  const blockages = summarizeBlockages(ports.journal.listBlockedEscalations(input.projectRoot), window);
  const shippedFiches = ports.repo.listShippedFiches(input.repoRoot);
  const lotIds = lot.entries.map((e) => e.id);
  const shippedFeatures = summarizeShippedFeatures(shippedFiches, window, lotIds);
  const integrations = summarizeIntegrations(shippedFiches, window, lotIds);
  const prRetouches = summarizePrRetouches(
    ports.repo.listMergedPrs(input.repoRoot, window.startTs),
    window,
  );

  return buildSprintReport({
    slug: input.slug,
    product: input.product,
    window,
    tokens,
    shippedFeatures,
    blockages,
    prRetouches,
    integrations,
    lot,
    generatedAt,
    ...header,
  });
}
