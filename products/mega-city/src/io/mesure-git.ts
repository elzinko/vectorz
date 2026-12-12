/**
 * Les adaptateurs git du mesureur (fiche 20261212140709101) : ils lisent le dépôt du projet visé et
 * produisent l'instantané qu'une sonde pure reçoit (`src/core/mesure.ts`).
 *
 * Ils rendent « sans donnée », jamais un instantané vide, quand l'historique ne couvre pas la fenêtre :
 * le dossier n'est pas un dépôt git, un clone superficiel est coupé avant le début de la fenêtre, ou
 * aucun commit n'existe avant sa fin. Un zéro faute de source mentirait.
 *
 * La branche courante se lit par sa LIGNE PRINCIPALE (`--first-parent`) pour l'arbre de fin de fenêtre :
 * après une fusion `--no-ff`, le commit le plus récent avant la fin peut appartenir à une branche de côté,
 * dont l'arbre n'est pas celui de la branche (revue adverse du 2026-12-12). Les commits, eux, se lisent
 * dans tout l'historique de HEAD, et la sonde les filtre par jour.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { CommitLu, Fenetre, Instantane, Jour, SourceSonde } from '../core/mesure.js';

export type Lecture = { instantane: Instantane } | { sans_donnee: string };

const DATE_LOCALE = '--date=format-local:%Y-%m-%d';

/** Les chemins non ASCII sortent tels quels, sans guillemets ni échappements octaux. */
function git(root: string, args: string[]): string {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: 'pipe',
    maxBuffer: 256 * 1024 * 1024,
  });
}

class GitIntrouvable extends Error {}

/** La sortie de git, ou `null` s'il échoue. Un git absent du poste lève `GitIntrouvable`. */
function essayer(root: string, args: string[]): string | null {
  try {
    return git(root, args);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new GitIntrouvable();
    return null;
  }
}

/** La fin de la fenêtre, pour git : la dernière seconde du jour, à l'heure locale. */
const finDuJour = (jour: Jour): string => `${jour} 23:59:59`;

/**
 * La fin d'une fenêtre fermée à un instant, borne exclue, pour git : la dernière seconde entière avant
 * lui, en UTC. Les dates de commit sont à la seconde, et `--before` garde une date égale à la borne.
 */
function derniereSecondeAvant(instant: Date): string {
  const seconde = new Date((Math.ceil(instant.getTime() / 1000) - 1) * 1000);
  return `${seconde.toISOString().slice(0, 19).replace('T', ' ')} +0000`;
}

/** Le dernier commit de la ligne principale avant la fin de la fenêtre, ou la raison de son absence. */
function commitDeFin(root: string, fenetre: Fenetre): { sha: string } | { sans_donnee: string } {
  if (essayer(root, ['rev-parse', '--is-inside-work-tree'])?.trim() !== 'true') {
    return { sans_donnee: 'pas un dépôt git' };
  }
  const avant =
    fenetre.avant !== undefined
      ? [`--before=${derniereSecondeAvant(fenetre.avant)}`]
      : fenetre.jusqu_a === null
        ? []
        : [`--before=${finDuJour(fenetre.jusqu_a)}`];
  const sha = essayer(root, ['rev-list', '-1', '--first-parent', ...avant, 'HEAD'])?.trim() ?? '';
  if (sha === '') {
    return { sans_donnee: fenetre.jusqu_a === null ? 'aucun commit dans le dépôt' : `aucun commit avant la fin de la fenêtre (${fenetre.jusqu_a})` };
  }
  return { sha };
}

/**
 * Le jour où un clone superficiel est coupé : celui du plus récent de ses commits-frontières (au-delà,
 * l'historique est complet). `null` : le dépôt n'est pas superficiel.
 */
function jourDeCoupe(root: string): Jour | null {
  if (essayer(root, ['rev-parse', '--is-shallow-repository'])?.trim() !== 'true') return null;
  const fichier = essayer(root, ['rev-parse', '--path-format=absolute', '--git-path', 'shallow'])?.trim();
  if (!fichier) return null;
  const frontieres = readFileSync(fichier, 'utf8').split('\n').filter((l) => l.trim() !== '');
  const jours = frontieres
    .map((sha) => essayer(root, ['show', '-s', '--format=%cd', DATE_LOCALE, sha])?.trim() ?? '')
    .filter((j) => j !== '');
  return jours.length === 0 ? null : jours.sort().at(-1) ?? null;
}

const SEP_COMMIT = '\u001e';
const SEP_CHAMP = '\u001f';
const FIN_MESSAGE = '\u001d';

/** Un bloc de `git log` : en-tête (sha, jour, instant, message entier), puis les chemins touchés. */
function lireBloc(bloc: string): CommitLu {
  const [entete = '', chemins = ''] = bloc.split(FIN_MESSAGE);
  const [sha = '', jour = '', instant = '', message = ''] = entete.split(SEP_CHAMP);
  return {
    sha,
    jour,
    instant,
    sujet: message.split('\n')[0] ?? '',
    chemins: chemins.split('\n').filter((l) => l !== ''),
  };
}

/**
 * Les commits de HEAD, hors fusions, tous jours confondus : la sonde garde ceux de la fenêtre. Le sujet
 * est la première ligne du message (`%s` joindrait tout le premier paragraphe).
 */
export function lireCommits(root: string, fenetre: Fenetre): Lecture {
  try {
    const fin = commitDeFin(root, fenetre);
    if ('sans_donnee' in fin) return fin;
    const coupe = jourDeCoupe(root);
    if (coupe !== null && (fenetre.depuis === null || coupe >= fenetre.depuis)) {
      return {
        sans_donnee:
          fenetre.depuis === null
            ? `clone superficiel : l'historique est coupé au ${coupe}, il ne remonte pas au début`
            : `clone superficiel : l'historique est coupé au ${coupe}, il ne couvre pas le début de la fenêtre (${fenetre.depuis})`,
      };
    }
    const sortie = git(root, [
      'log',
      '--no-merges',
      '--name-only',
      DATE_LOCALE,
      `--format=${SEP_COMMIT}%H${SEP_CHAMP}%cd${SEP_CHAMP}%cI${SEP_CHAMP}%B${FIN_MESSAGE}`,
      'HEAD',
    ]);
    const commits = sortie
      .split(SEP_COMMIT)
      .filter((bloc) => bloc.trim() !== '')
      .map(lireBloc);
    return { instantane: { commits } };
  } catch (error) {
    if (error instanceof GitIntrouvable) return { sans_donnee: 'git introuvable sur ce poste' };
    throw error;
  }
}

/** L'arbre des fichiers suivis, au dernier commit de la ligne principale avant la fin de la fenêtre. */
export function lireArbre(root: string, fenetre: Fenetre): Lecture {
  try {
    const fin = commitDeFin(root, fenetre);
    if ('sans_donnee' in fin) return fin;
    const chemins = git(root, ['ls-tree', '-r', '--name-only', fin.sha]).split('\n').filter((l) => l !== '');
    return { instantane: { chemins } };
  } catch (error) {
    if (error instanceof GitIntrouvable) return { sans_donnee: 'git introuvable sur ce poste' };
    throw error;
  }
}

/** L'adaptateur qui sert la source d'une sonde. */
export function lireSource(source: SourceSonde, root: string, fenetre: Fenetre): Lecture {
  return source === 'commits' ? lireCommits(root, fenetre) : lireArbre(root, fenetre);
}
