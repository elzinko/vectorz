import { type LotResult, OPENING_DATED_MEASURED_NOTE, OPENING_DATED_NOTE, type SprintReport, UNDATED_NOTE } from './types.js';

function fmtDuration(ms: number): string {
  const totalMinutes = Math.round(ms / 60_000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h === 0 ? `${m} min` : `${h} h ${String(m).padStart(2, '0')}`;
}

const LOT_LABEL: Record<LotResult, string> = { shipped: 'livrée', reported: 'reportée', open: 'restée ouverte' };

/** Les lignes de la section « En-tête » : numéro continu, but complet, branche. Aucune ligne pour un champ absent. */
function headerLines(sprint: SprintReport['sprint']): string[] {
  const fields: [string, string | undefined][] = [
    ['Numéro', sprint.numero === undefined ? undefined : String(sprint.numero)],
    ['But', sprint.but?.replace(/\s+/g, ' ').trim()],
    ['Branche', sprint.branche],
  ];
  const lines = fields.filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `- **${k}** : ${v}`);
  return lines.length === 0 ? [] : ['## En-tête', '', ...lines, ''];
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/**
 * Les morceaux de phrase d'un sprint en FLUX LOCAL, ou `undefined` pour un sprint avec PR GitHub (ou un
 * rapport sans mesure des intégrations) qui garde son affichage « PR » (fiche 20261128120000209).
 * Une livraison sans référence lisible est dite « indéterminée », jamais comptée zéro.
 */
function localIntegrationParts(report: SprintReport): string[] | undefined {
  const integrations = report.kpi.integrations;
  if (integrations === undefined || integrations.github > 0 || report.kpi.prRetouches.total > 0) return undefined;
  const { local, indetermine } = integrations;
  if (local === 0 && indetermine === 0) return undefined;
  if (local === 0) return [plural(indetermine, 'intégration indéterminée', 'intégrations indéterminées')];
  const parts = [plural(local, 'intégration locale', 'intégrations locales')];
  if (indetermine > 0) parts.push(plural(indetermine, 'indéterminée', 'indéterminées'));
  return parts;
}

/** La section « Abandon », ajoutée en toute fin du compte rendu d'un sprint abandonné. */
function abandonLines(report: SprintReport): string[] {
  return report.abandon === undefined ? [] : ['## Abandon', '', report.abandon, ''];
}

/** Rendu markdown DEPUIS le JSON (source de vérité) — ouvre par « En clair ». */
export function renderSprintReportMarkdown(report: SprintReport): string {
  const lines: string[] = [];
  lines.push(`# Rapport de sprint — ${report.sprint.slug}`);
  lines.push('');
  lines.push('## En clair');
  lines.push('');
  const undated = report.tokens.note === UNDATED_NOTE;
  const openingDated = report.tokens.note === OPENING_DATED_NOTE || report.tokens.note === OPENING_DATED_MEASURED_NOTE;
  if (undated) {
    // Non daté : aucune mesure n'a eu lieu. On le dit d'emblée, jamais par des zéros (fiche 20261101131506082).
    lines.push(
      `Le sprint **${report.sprint.slug}** n'est pas daté : aucun point de passage \`sprint-${report.sprint.slug}-checkpoint\` ` +
        'ne le borne dans le journal de supervision. Durée, jetons et fiches livrées sont donc non mesurés ; son lot scellé suit.',
    );
  } else {
    // Jetons mesurés au grain du sprint : on les dit. Sinon (repli au grain de la session, ou total nul),
    // le total ne dit rien du sprint : on écrit « non mesurés », jamais un faux zéro (fiche 20261104095401066).
    const tokensMeasured = report.tokens.grain === 'sprint' && report.tokens.totalTokens > 0;
    const tokensPhrase = tokensMeasured
      ? `consommé **${report.tokens.totalTokens} tokens** (grain \`sprint\`${report.tokens.note ? `, ${report.tokens.note}` : ''})`
      : `ses jetons ne sont **pas mesurés pour ce sprint**${report.tokens.note ? ` (${report.tokens.note})` : ''}`;
    const localParts = localIntegrationParts(report);
    const mergedPhrase =
      localParts === undefined
        ? `mergé **${report.kpi.prRetouches.total} PR**`
        : `compté ${localParts.map((p) => `**${p}**`).join(' et ')}`;
    lines.push(
      `Le sprint **${report.sprint.slug}** a duré **${fmtDuration(report.duration.ms)}**, et ${tokensPhrase}. ` +
        (openingDated
          ? 'Les fiches livrées, les blocages et les PR ne sont **pas mesurés** (supervision absente) ; le lot scellé ci-dessous dit ce qui est livré.'
          : `Il a livré **${report.kpi.shippedFeatures.count} fiche(s)**, essuyé **${report.kpi.blockages.count} blocage(s)** ` +
            `et ${mergedPhrase} sur la fenêtre.`),
    );
  }
  lines.push('');
  if (!report.steps.ventilated) {
    lines.push(`> ${report.steps.note}`);
    lines.push('');
  }
  lines.push(...headerLines(report.sprint));
  lines.push('## Lot scellé');
  lines.push('');
  if (report.lot.entries.length === 0) {
    lines.push('_Aucun lot lu (`SPRINT.md` absent ou sans section `## Lot`)._');
  } else {
    for (const e of report.lot.entries) {
      lines.push(`- \`${e.id}\`${e.title ? ` — ${e.title}` : ''} — **${LOT_LABEL[e.result]}**`);
    }
  }
  lines.push('');
  lines.push('## Détail');
  lines.push('');
  if (undated) {
    lines.push('- **Mesures** : non mesurées — durée, jetons, fiches livrées, blocages et retouches demandent un point de passage de supervision.');
    lines.push('');
    lines.push(`_Rapport généré le ${report.generatedAt} — schéma \`${report.schema}\`._`);
    lines.push('');
    lines.push(...abandonLines(report));
    return lines.join('\n');
  }
  lines.push(`- **Fenêtre** : ${report.window.startTs} → ${report.window.endTs}`);
  lines.push(`- **Durée** : ${report.duration.ms} ms`);
  lines.push(
    `- **Tokens** : entrée ${report.tokens.inputTokens} / sortie ${report.tokens.outputTokens} / ` +
      `cache lu ${report.tokens.cacheRead} / cache créé ${report.tokens.cacheCreation} / ` +
      `total ${report.tokens.totalTokens} (grain \`${report.tokens.grain}\`)`,
  );
  // Jetons par mode de revue (fiche 20261017110956989) : un run tient UN mode ; l'autre est à 0. La
  // somme des deux égale toujours le total — rien perdu, rien compté deux fois.
  {
    const t = report.tokens;
    const local = t.mode === 'local' ? t.totalTokens : 0;
    const prCodex = t.mode === 'pr-codex' ? t.totalTokens : 0;
    const modeLabel = t.mode ? `mode \`${t.mode}\`` : 'mode non déterminé';
    lines.push(`- **Jetons par mode** (${modeLabel}) : local ${local} · pr-codex ${prCodex} (somme = total ${t.totalTokens})`);
  }
  if (openingDated) {
    lines.push('- **Fiches livrées**, **blocages**, **retouches PR** : non mesurés (supervision absente) — voir le lot scellé.');
  } else {
    lines.push(
      `- **Fiches livrées** (${report.kpi.shippedFeatures.count}) : ${report.kpi.shippedFeatures.ids.join(', ') || '—'}`,
    );
    lines.push(`- **Blocages** (${report.kpi.blockages.count})`);
    for (const b of report.kpi.blockages.events) {
      lines.push(`  - ${b.ts}${b.detail ? ` — ${b.detail}` : ''}`);
    }
    const localParts = localIntegrationParts(report);
    lines.push(
      localParts === undefined
        ? `- **Retouches PR** : ${report.kpi.prRetouches.total} PR mergée(s), ` +
            `${report.kpi.prRetouches.sansRetouche} sans retouche confirmée, ${report.kpi.prRetouches.indetermine} indéterminée(s)`
        : `- **Intégrations** : ${localParts.join(' et ')}`,
    );
  }
  lines.push('');
  lines.push(`_Rapport généré le ${report.generatedAt} — schéma \`${report.schema}\`._`);
  lines.push('');
  lines.push(...abandonLines(report));
  return lines.join('\n');
}
