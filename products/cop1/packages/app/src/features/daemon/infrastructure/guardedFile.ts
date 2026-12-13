/**
 * guardedFile — le CONFINEMENT d'un fichier que l'écran demande par son chemin (fiches 20261128093846710 et
 * 20261129163317060). Un seul garde pour les deux lectures du daemon : le texte Markdown et l'image d'une
 * preuve d'écran.
 *
 * Seul se lit un fichier dont le chemin RÉEL (liens symboliques suivis) tombe sous une racine permise, dont
 * le NOM et la CIBLE ont une extension acceptée, et qui tient sous la borne de taille. On compare les
 * chemins réels des deux côtés : un lien qui pointe dehors, une remontée par `..` ou un chemin absolu
 * étranger sont refusés avant toute lecture. Le module n'écrit jamais.
 */
import { constants as fsConstants } from 'node:fs';
import { open, realpath, stat } from 'node:fs/promises';
import { basename, extname, isAbsolute, relative, resolve } from 'node:path';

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

/** Une réponse du daemon : un code HTTP et un corps JSON. */
export interface MarkdownReading {
  status: number;
  body: unknown;
}

/** Ce qu'un type de fichier accepte : ses extensions, sa taille maximale, et ses refus. */
export interface FileKind {
  /** Extensions acceptées, en minuscules, point compris. */
  extensions: readonly string[];
  maxBytes: number;
  wrongType: { error: string; message: string };
  tooBig: string;
}

const OUT_OF_ROOTS = 'Ce chemin sort du projet et de la méthode : il ne se lit pas.';

export const refuse = (status: number, error: string, message: string): MarkdownReading => ({
  status,
  body: { error, message },
});

export const isInside = (root: string, candidate: string): boolean => {
  const rel = relative(root, candidate);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

/** Le chemin réel d'un fichier ou d'un dossier, ou `null` s'il n'existe pas. */
export async function realOrNull(path: string): Promise<string | null> {
  try {
    return await realpath(path);
  } catch {
    return null;
  }
}

const hasExtension = (path: string, kind: FileKind): boolean =>
  kind.extensions.includes(extname(path).toLowerCase());

/** Le chemin réel du fichier demandé s'il passe tous les gardes ; sinon le refus à rendre tel quel. */
export async function confineFile(
  roots: MarkdownRoots,
  request: MarkdownRequest,
  kind: FileKind,
): Promise<{ real: string } | MarkdownReading> {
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
  if (!hasExtension(requested, kind) || !hasExtension(real, kind)) {
    return refuse(415, kind.wrongType.error, kind.wrongType.message);
  }
  if (info.size > kind.maxBytes) return refuse(413, 'trop_gros', kind.tooBig);
  return { real };
}

/**
 * Lit en texte un fichier déjà confiné (Markdown, déclaration de métrique) ; une lecture qui échoue ou un
 * contenu binaire donne un refus lisible. Rend `{ path, name, text }`, la réponse de `/api/file`.
 */
export async function readConfinedText(
  real: string,
  requested: string,
  maxBytes: number,
): Promise<MarkdownReading> {
  try {
    // O_NOFOLLOW : si le chemin réel est remplacé par un lien entre le contrôle et l'ouverture, on refuse.
    const handle = await open(real, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
    try {
      const opened = await handle.stat();
      if (!opened.isFile() || opened.size > maxBytes) {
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
