/**
 * config-text — la sortie TEXTE de `ezk config show` pour la gate et les modèles. PUR (ADR-0003).
 *
 * En clair : le texte et le JSON (`--json`) disent la même chose avec les mêmes mots. Ce module
 * ne lit rien : il met en forme le contrat déjà résolu (`ConfigShow`), donc les libellés français
 * des niveaux et des efforts viennent de la même source que le JSON.
 */
import type { ConfigShow } from './config-contract.js';
import { EFFORT_LABEL, TIER_LABEL } from './model-config.js';

/** La gate de release : son état, ses passes avec leur origine, la commande de tests. */
export function releaseGateText(gate: ConfigShow['releaseGate']): string {
  const lines = [
    gate.active
      ? 'release.gate         on    (la gate bloque l’étiquette d’une version tant qu’une passe échoue)'
      : 'release.gate         off   (la gate est coupée : l’étiquette n’attend aucune passe)',
    ...gate.passes.map((p) => `  ${p.id.padEnd(18)} ${p.source.padEnd(7)} ${p.title}`),
    gate.tests === null
      ? 'release.tests        aucune  (la passe « tests » est sautée)'
      : `release.tests        ${gate.tests}`,
  ];
  return lines.join('\n');
}

/** Les trois niveaux, puis chaque agent avec son niveau, son modèle, son effort et la source de la valeur. */
export function modelsText(data: ConfigShow): string {
  const lines = ['', 'Niveaux              modèle               effort   source'];
  for (const n of data.niveaux) {
    lines.push(
      'error' in n
        ? `  ${n.libelle.padEnd(16)} — config invalide : ${n.error}`
        : `  ${n.libelle.padEnd(16)} ${n.model.padEnd(20)} ${n.effortLibelle.padEnd(8)} ${n.source}`,
    );
  }
  lines.push('', 'Modèle par agent     niveau      modèle               effort   source');
  for (const a of data.agents) {
    lines.push(
      'error' in a
        ? `  ${a.agent.padEnd(16)} — config invalide : ${a.error}`
        : `  ${a.agent.padEnd(16)} ${TIER_LABEL[a.tier].padEnd(11)} ${a.model.padEnd(20)} ${EFFORT_LABEL[a.effort].padEnd(8)} ${a.source}`,
    );
  }
  return lines.join('\n');
}
