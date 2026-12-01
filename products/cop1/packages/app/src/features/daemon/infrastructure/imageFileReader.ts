/**
 * imageFileReader — la lecture GARDÉE d'une image de preuve d'écran (fiche 20261129163317060).
 *
 * La page d'une fiche cite des captures (`![avant](../docs/pr-evidence/<id>/x.png)`) : le daemon les lit
 * dans le dossier du projet, jamais ailleurs. Le confinement est celui de la lecture d'un fichier Markdown
 * (`guardedFile.ts` : chemin réel sous la racine, liens suivis). En plus : cinq extensions (png, jpg, jpeg,
 * gif, webp ; PAS svg, qui peut porter du script), une taille bornée, et un contenu qui doit commencer par
 * la signature de son format. Le type servi vient de l'extension, jamais du contenu. Seule la racine du
 * projet est permise : la méthode n'a pas de preuve d'écran à montrer.
 */
import { constants as fsConstants } from 'node:fs';
import { open } from 'node:fs/promises';
import { extname } from 'node:path';
import { type FileKind, type MarkdownReading, confineFile, refuse } from './guardedFile.js';

/** Au-delà, l'image est refusée : une capture d'écran pèse quelques centaines de Ko. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Le type servi et la signature que le contenu doit porter, par extension. */
const FORMATS: Record<string, { contentType: string; signature: (head: Buffer) => boolean }> = {
  '.png': {
    contentType: 'image/png',
    signature: (h) =>
      h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  '.jpg': {
    contentType: 'image/jpeg',
    signature: (h) => h.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  },
  '.jpeg': {
    contentType: 'image/jpeg',
    signature: (h) => h.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  },
  '.gif': {
    contentType: 'image/gif',
    signature: (h) => ['GIF87a', 'GIF89a'].includes(h.subarray(0, 6).toString('latin1')),
  },
  '.webp': {
    contentType: 'image/webp',
    signature: (h) =>
      h.subarray(0, 4).toString('latin1') === 'RIFF' &&
      h.subarray(8, 12).toString('latin1') === 'WEBP',
  },
};

const NOT_AN_IMAGE = {
  error: 'pas_une_image',
  message:
    'Seules les images png, jpg, jpeg, gif et webp se lisent (le svg, qui peut porter du script, est refusé).',
};

const IMAGE: FileKind = {
  extensions: Object.keys(FORMATS),
  maxBytes: MAX_IMAGE_BYTES,
  wrongType: NOT_AN_IMAGE,
  tooBig: `Cette image dépasse ${MAX_IMAGE_BYTES / (1024 * 1024)} Mo : elle est trop grosse pour s’afficher.`,
};

/** Une image lue : ses octets et le type que le serveur annonce. Sinon, le refus JSON. */
export type ImageReading =
  | MarkdownReading
  | { status: 200; image: { contentType: string; bytes: Buffer } };

export async function readImageFile(
  roots: { projectRoot: string },
  request: { path: string | null },
): Promise<ImageReading> {
  const confined = await confineFile(
    { projectRoot: roots.projectRoot, methodRoot: null },
    { ...request, base: 'projet' },
    IMAGE,
  );
  if (!('real' in confined)) return confined;
  const format = FORMATS[extname(confined.real).toLowerCase()];
  if (!format) return refuse(415, NOT_AN_IMAGE.error, NOT_AN_IMAGE.message);
  try {
    // O_NOFOLLOW : si le chemin réel est remplacé par un lien entre le contrôle et l'ouverture, on refuse.
    const handle = await open(confined.real, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
    try {
      const opened = await handle.stat();
      if (!opened.isFile() || opened.size > MAX_IMAGE_BYTES) {
        return refuse(
          413,
          'trop_gros',
          'Cette image a changé pendant la lecture : elle ne s’affiche pas.',
        );
      }
      const bytes = await handle.readFile();
      if (!format.signature(bytes))
        return refuse(
          415,
          NOT_AN_IMAGE.error,
          'Ce fichier porte une extension d’image mais son contenu n’en est pas une.',
        );
      return { status: 200, image: { contentType: format.contentType, bytes } };
    } finally {
      await handle.close();
    }
  } catch {
    return refuse(500, 'illisible', 'Cette image n’a pas pu être lue.');
  }
}
