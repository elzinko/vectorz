/**
 * textFileReader — le lecteur de la route `/api/file/<projet>` (fiche 20261212140709423). La route choisit
 * son lecteur par l'extension demandée : un `.yml` ou un `.yaml` va au lecteur des déclarations de métrique,
 * qui ne lit que le dossier des métriques de la méthode ; tout le reste va au lecteur Markdown, qui refuse
 * ce qui n'est pas un `.md`. Les deux rendent la même réponse : `{ path, name, text }`, ou un refus.
 */
import type { MarkdownReading, MarkdownRequest, MarkdownRoots } from './guardedFile.js';
import { readMarkdownFile } from './markdownFileReader.js';
import { isYamlPath, readMetricFile } from './metricFileReader.js';

export function readTextFile(
  roots: MarkdownRoots,
  request: MarkdownRequest,
): Promise<MarkdownReading> {
  return isYamlPath(request.path)
    ? readMetricFile(roots, request)
    : readMarkdownFile(roots, request);
}
