/**
 * methodRoot — où vit le dossier de la méthode (fiche 20261128093846710). Le daemon n'a pas de réglage
 * pour cela : il le déduit de la commande `ezk` qu'il lance déjà (`supervision.ezk_command`). Le
 * lanceur est cherché sur le PATH, son lien symbolique est suivi, et le dossier de la méthode est la
 * racine du dépôt git qui le porte. Introuvable : `null`, et les fichiers de la méthode ne se lisent pas.
 */
import { existsSync, realpathSync, statSync } from 'node:fs';
import { delimiter, dirname, isAbsolute, join, parse } from 'node:path';

/** Le chemin du programme : tel quel s'il en porte un, sinon le premier du PATH qui existe. */
function findProgram(program: string, searchPath: string): string | null {
  if (program.includes('/')) return isAbsolute(program) && existsSync(program) ? program : null;
  for (const dir of searchPath.split(delimiter).filter(Boolean)) {
    const candidate = join(dir, program);
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // ce dossier du PATH ne porte pas le programme
    }
  }
  return null;
}

/** La racine du dépôt git qui contient ce chemin, ou `null`. */
function gitRootOf(path: string): string | null {
  let dir = dirname(path);
  while (dir !== parse(dir).root) {
    if (existsSync(join(dir, '.git'))) return dir;
    dir = dirname(dir);
  }
  return null;
}

export function locateMethodRoot(command: readonly string[], searchPath: string): string | null {
  const [program] = command;
  if (program === undefined) return null;
  const found = findProgram(program, searchPath);
  if (found === null) return null;
  try {
    return gitRootOf(realpathSync(found));
  } catch {
    return null;
  }
}
