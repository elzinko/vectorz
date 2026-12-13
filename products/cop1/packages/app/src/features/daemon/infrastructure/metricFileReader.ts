/**
 * metricFileReader — la lecture GARDÉE de la déclaration d'une métrique (fiche 20261212140709423).
 *
 * La page « Mesures » ouvre la déclaration YAML d'une métrique dans la page Fichier. Un `.yml` est un type
 * de fichier sensible : un fichier de configuration peut porter un secret. Ce lecteur n'accepte donc un
 * `.yml` ou un `.yaml` que si son chemin RÉEL tombe sous le dossier des métriques de la méthode
 * (`products/mega-city/metrics/`). Tout autre YAML est refusé, même sous la racine du projet. Le confinement
 * commun (`guardedFile.ts`) passe d'abord ; la réponse est celle d'un fichier Markdown : `{ path, name, text }`.
 * La couche `projet` des métriques (`.vectorz/metrics/`) s'ouvrira avec sa fiche, quand elle publiera.
 */
import { join } from 'node:path';
import {
  type FileKind,
  type MarkdownReading,
  type MarkdownRequest,
  type MarkdownRoots,
  confineFile,
  isInside,
  readConfinedText,
  realOrNull,
  refuse,
} from './guardedFile.js';

/** Le dossier des déclarations de métrique, relatif à la racine du dépôt de la méthode. */
export const METRICS_DIR = 'products/mega-city/metrics';

/** Une déclaration de métrique tient en quelques lignes : au-delà, le fichier est refusé. */
export const MAX_METRIC_BYTES = 64 * 1024;

const METRIC: FileKind = {
  extensions: ['.yml', '.yaml'],
  maxBytes: MAX_METRIC_BYTES,
  wrongType: {
    error: 'pas_une_metrique',
    message: 'Seules les déclarations de métrique (.yml, .yaml) se lisent ici.',
  },
  tooBig: `Cette déclaration dépasse ${MAX_METRIC_BYTES / 1024} Ko : elle est trop grosse pour s’afficher.`,
};

const NOT_A_METRIC =
  'Ce fichier YAML n’est pas la déclaration d’une métrique de la méthode : il ne se lit pas.';

/** Vrai pour un chemin que ce lecteur traite : un `.yml` ou un `.yaml`. */
export const isYamlPath = (path: string | null): boolean => /\.ya?ml$/i.test(path ?? '');

export async function readMetricFile(
  roots: MarkdownRoots,
  request: MarkdownRequest,
): Promise<MarkdownReading> {
  if (roots.methodRoot === null) {
    return refuse(
      404,
      'methode_introuvable',
      'Le dossier de la méthode n’est pas localisé : les déclarations de métrique ne se lisent pas.',
    );
  }
  const confined = await confineFile(roots, request, METRIC);
  if (!('real' in confined)) return confined;
  const metricsDir = await realOrNull(join(roots.methodRoot, METRICS_DIR));
  if (metricsDir === null || !isInside(metricsDir, confined.real)) {
    return refuse(403, 'pas_une_metrique', NOT_A_METRIC);
  }
  return readConfinedText(confined.real, request.path ?? '', MAX_METRIC_BYTES);
}
