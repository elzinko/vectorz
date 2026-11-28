/**
 * markdownFileReader — la lecture GARDÉE d'un fichier Markdown (fiche 20261128093846710).
 *
 * Mission control reçoit de l'écran un chemin, et le daemon le lit : c'est une frontière de
 * confinement. Seuls se lisent les fichiers `.md` dont le chemin RÉEL (liens symboliques suivis) tombe
 * sous la racine du projet demandé ou sous le dossier de la méthode. On compare les chemins réels des
 * deux côtés : un lien qui pointe dehors, une remontée par `..` ou un chemin absolu étranger sont
 * refusés avant toute lecture. La fonction ne sert que du texte et n'écrit jamais.
 */
import { constants as fsConstants } from 'node:fs';
import { open, realpath, stat } from 'node:fs/promises';
import { basename, extname, isAbsolute, relative, resolve } from 'node:path';

/** Au-delà, le fichier est refusé : un document lisible à l'écran pèse bien moins. */
export const MAX_MARKDOWN_BYTES = 512 * 1024;

/** Les dossiers où un chemin se lit : la racine du projet demandé, et celle de la méthode si connue. */
export interface MarkdownRoots {
  projectRoot: string;
  methodRoot: string | null;
}

/** Ce que l'écran demande : le chemin, et la racine contre laquelle un chemin relatif se résout. */
export interface MarkdownRequest {
  path: string | null;
  base: string;
}

export interface MarkdownReading {
  status: number;
  body: unknown;
}

const OUT_OF_ROOTS = 'Ce chemin sort du projet et de la méthode : il ne se lit pas.';

const refuse = (status: number, error: string, message: string): MarkdownReading => ({
  status,
  body: { error, message },
});

const isInside = (root: string, candidate: string): boolean => {
  const rel = relative(root, candidate);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

/** Le chemin réel d'un fichier ou d'un dossier, ou `null` s'il n'existe pas. */
async function realOrNull(path: string): Promise<string | null> {
  try {
    return await realpath(path);
  } catch {
    return null;
  }
}

const isMarkdown = (path: string): boolean => extname(path).toLowerCase() === '.md';

export async function readMarkdownFile(
  roots: MarkdownRoots,
  request: MarkdownRequest,
): Promise<MarkdownReading> {
  const requested = request.path;
  if (!requested || requested.includes('\u0000')) {
    return refuse(400, 'chemin_manquant', 'Aucun chemin de fichier n’a été demandé.');
  }
  if (request.base !== 'projet' && request.base !== 'methode') {
    return refuse(
      400,
      'base_inconnue',
      'La racine demandée n’existe pas : « projet » ou « methode ».',
    );
  }
  if (request.base === 'methode' && roots.methodRoot === null) {
    return refuse(
      404,
      'methode_introuvable',
      'Le dossier de la méthode n’est pas localisé : ses fichiers ne se lisent pas.',
    );
  }
  const realProject = await realOrNull(roots.projectRoot);
  if (realProject === null) {
    return refuse(404, 'projet_introuvable', 'Le dossier du projet est introuvable sur ce poste.');
  }
  const realMethod = roots.methodRoot === null ? null : await realOrNull(roots.methodRoot);
  const allowed = [realProject, ...(realMethod === null ? [] : [realMethod])];
  const baseRoot = request.base === 'methode' ? realMethod : realProject;
  if (baseRoot === null) {
    return refuse(
      404,
      'methode_introuvable',
      'Le dossier de la méthode est introuvable sur ce poste.',
    );
  }

  const candidate = resolve(baseRoot, requested);
  const real = await realOrNull(candidate);
  // Absent : on ne dit « introuvable » que pour un chemin qui reste dans les racines, jamais pour un
  // chemin étranger (sinon la réponse dirait si un fichier existe hors du périmètre).
  if (real === null) {
    return allowed.some((root) => isInside(root, candidate))
      ? refuse(404, 'introuvable', 'Ce fichier n’existe pas.')
      : refuse(403, 'hors_racine', OUT_OF_ROOTS);
  }
  if (!allowed.some((root) => isInside(root, real)))
    return refuse(403, 'hors_racine', OUT_OF_ROOTS);

  const info = await stat(real);
  if (!info.isFile()) {
    return refuse(
      400,
      'pas_un_fichier',
      info.isDirectory()
        ? 'Ce chemin est un dossier, pas un fichier.'
        : 'Ce chemin n’est pas un fichier ordinaire.',
    );
  }
  if (!isMarkdown(requested) || !isMarkdown(real)) {
    return refuse(415, 'pas_markdown', 'Seuls les fichiers Markdown (.md) se lisent.');
  }
  if (info.size > MAX_MARKDOWN_BYTES) {
    return refuse(
      413,
      'trop_gros',
      `Ce fichier dépasse ${MAX_MARKDOWN_BYTES / 1024} Ko : il est trop gros pour s’afficher.`,
    );
  }
  return readText(real, requested);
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
