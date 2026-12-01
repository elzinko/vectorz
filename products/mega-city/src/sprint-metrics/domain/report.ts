import {
  SPRINT_REPORT_SCHEMA,
  type BlockagesSummary,
  type IntegrationsSummary,
  type LotSummary,
  type PrRetouchesSummary,
  type ShippedFeaturesSummary,
  type SprintReport,
  type SprintWindow,
  type TokensSummary,
} from './types.js';

export interface BuildSprintReportInput {
  slug: string;
  product?: string;
  window: SprintWindow;
  tokens: TokensSummary;
  shippedFeatures: ShippedFeaturesSummary;
  blockages: BlockagesSummary;
  prRetouches: PrRetouchesSummary;
  /** Les intégrations des fiches livrées (fiche 20261128120000209) ; absent = non mesuré. */
  integrations?: IntegrationsSummary;
  /** Le lot scellé du sprint (ADR-0068) — `{ entries: [] }` si `SPRINT.md` absent. */
  lot: LotSummary;
  generatedAt: string;
  /** Le numéro continu, le but complet et la branche du sprint (fiche 20261114131612204) ; chacun est facultatif. */
  numero?: number;
  but?: string;
  branche?: string;
  /** La raison d'abandon, pour un sprint clos par `close --abandon`. */
  abandon?: string;
}

/**
 * Assemble le rapport de sprint versionné (JSON = source de vérité). Le
 * journal de supervision ne pose qu'UN gate par sprint (pas un par étape) :
 * `steps.ventilated` reste donc toujours `false` dans ce MVP, avec la mention
 * explicite plutôt qu'une granularité silencieusement fausse.
 */
export function buildSprintReport(input: BuildSprintReportInput): SprintReport {
  return {
    schema: SPRINT_REPORT_SCHEMA,
    sprint: {
      slug: input.slug,
      product: input.product,
      ...(input.numero !== undefined && { numero: input.numero }),
      ...(input.but !== undefined && { but: input.but }),
      ...(input.branche !== undefined && { branche: input.branche }),
    },
    generatedAt: input.generatedAt,
    window: { startTs: input.window.startTs, endTs: input.window.endTs },
    duration: { ms: input.window.durationMs, grain: 'sprint' },
    tokens: input.tokens,
    kpi: {
      shippedFeatures: input.shippedFeatures,
      blockages: input.blockages,
      prRetouches: input.prRetouches,
      ...(input.integrations !== undefined && { integrations: input.integrations }),
    },
    lot: input.lot,
    steps: {
      ventilated: false,
      note:
        'Un seul gate_reached par sprint dans le journal — pas de ventilation par étape ' +
        '(BDD/archi/TDD/gate/revue/PR) dans ce MVP : total du sprint seulement.',
    },
    ...(input.abandon !== undefined && { abandon: input.abandon }),
  };
}
