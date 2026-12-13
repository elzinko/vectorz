/**
 * markdownFileReader — la lecture GARDÉE d'un fichier Markdown (fiche 20261128093846710).
 *
 * Mission control reçoit de l'écran un chemin, et le daemon le lit : c'est une frontière de
 * confinement (`guardedFile.ts`). Seuls se lisent les fichiers `.md` dont le chemin RÉEL (liens
 * symboliques suivis) tombe sous la racine du projet demandé ou sous le dossier de la méthode. La
 * fonction ne sert que du texte et n'écrit jamais.
 */
import {
  type FileKind,
  type MarkdownReading,
  type MarkdownRequest,
  type MarkdownRoots,
  confineFile,
  readConfinedText,
} from './guardedFile.js';

export type { MarkdownReading, MarkdownRequest, MarkdownRoots };

/** Au-delà, le fichier est refusé : un document lisible à l'écran pèse bien moins. */
export const MAX_MARKDOWN_BYTES = 512 * 1024;

const MARKDOWN: FileKind = {
  extensions: ['.md'],
  maxBytes: MAX_MARKDOWN_BYTES,
  wrongType: { error: 'pas_markdown', message: 'Seuls les fichiers Markdown (.md) se lisent.' },
  tooBig: `Ce fichier dépasse ${MAX_MARKDOWN_BYTES / 1024} Ko : il est trop gros pour s’afficher.`,
};

export async function readMarkdownFile(
  roots: MarkdownRoots,
  request: MarkdownRequest,
): Promise<MarkdownReading> {
  const confined = await confineFile(roots, request, MARKDOWN);
  return 'real' in confined
    ? readConfinedText(confined.real, request.path ?? '', MAX_MARKDOWN_BYTES)
    : confined;
}
