/**
 * markdownFileReader — la lecture GARDÉE d'un fichier Markdown (fiche 20261128093846710).
 *
 * Mission control reçoit de l'écran un chemin, et le daemon le lit : c'est une frontière de
 * confinement (`guardedFile.ts`). Seuls se lisent les fichiers `.md` dont le chemin RÉEL (liens
 * symboliques suivis) tombe sous la racine du projet demandé ou sous le dossier de la méthode. La
 * fonction ne sert que du texte et n'écrit jamais.
 */
import { constants as fsConstants } from 'node:fs';
import { open } from 'node:fs/promises';
import { basename } from 'node:path';
import {
  type FileKind,
  type MarkdownReading,
  type MarkdownRequest,
  type MarkdownRoots,
  confineFile,
  refuse,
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
  return 'real' in confined ? readText(confined.real, request.path ?? '') : confined;
}

/** Lit le fichier déjà confiné ; une lecture qui échoue ou un contenu binaire donne un refus lisible. */
async function readText(real: string, requested: string): Promise<MarkdownReading> {
  try {
    // O_NOFOLLOW : si le chemin réel est remplacé par un lien entre le contrôle et l'ouverture, on refuse.
    const handle = await open(real, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
    try {
      const opened = await handle.stat();
      if (!opened.isFile() || opened.size > MAX_MARKDOWN_BYTES) {
        return refuse(
          413,
          'trop_gros',
          'Ce fichier a changé pendant la lecture : il ne s’affiche pas.',
        );
      }
      const text = await handle.readFile({ encoding: 'utf8' });
      if (text.includes('\u0000')) {
        return refuse(
          415,
          'pas_du_texte',
          'Ce fichier contient des octets qui ne sont pas du texte.',
        );
      }
      return { status: 200, body: { path: requested, name: basename(real), text } };
    } finally {
      await handle.close();
    }
  } catch {
    return refuse(500, 'illisible', 'Ce fichier n’a pas pu être lu.');
  }
}
