/**
 * retro-demandes — les rétros demandées et pas encore jouées (fiche 20261114131617010).
 *
 * `ezk retro note … --type demande <slug>…` dépose une note dans le carnet de rétro, hors de git
 * (`<git-common-dir>/ezk/retro-notes/`) : son corps est un slug de compte rendu par ligne. La rétro
 * suivante la joue. Une demande reste « en attente » tant qu'un de ses sprints n'est cité par aucune
 * capture valide ; dès qu'une capture les cite tous, elle sort de la cloche sans autre geste.
 *
 * PUR : aucune I/O. Le bord (`io/retro-demandes-load.ts`) lit le carnet.
 */
import { parse as parseYaml } from 'yaml';

/** Une demande lue dans le carnet. `id` est le nom de la note sans extension (stable, nommable à `note.sh verse`). */
export interface RetroDemande {
  id: string;
  titre: string;
  /** Le jour du dépôt (`AAAA-MM-JJ`), ou '' si la note ne le dit pas. */
  date: string;
  slugs: string[];
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const TITLE = /^#\s+(.+)$/m;

/** Une demande, ou `undefined` si la note n'en est pas une ou ne nomme aucun sprint lisible. */
export function parseDemande(fileName: string, markdown: string): RetroDemande | undefined {
  const match = FRONT_MATTER.exec(markdown);
  if (!match) return undefined;
  let head: unknown;
  try {
    head = parseYaml(match[1] ?? '');
  } catch {
    return undefined;
  }
  if (typeof head !== 'object' || head === null || (head as { type?: unknown }).type !== 'demande') return undefined;
  const date = (head as { date?: unknown }).date;
  const body = markdown.slice(match[0].length);
  const slugs = body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => SLUG.test(line));
  if (slugs.length === 0) return undefined;
  return {
    id: fileName.replace(/\.md$/, ''),
    titre: TITLE.exec(body)?.[1]?.trim() ?? fileName,
    date: typeof date === 'string' ? date : date instanceof Date ? date.toISOString().slice(0, 10) : '',
    slugs,
  };
}

/** Les demandes dont il reste un sprint à relire (`cited` : sprint → capture, `citationsOf`), réduites à ces sprints. */
export function demandesEnAttente(demandes: readonly RetroDemande[], cited: ReadonlyMap<string, string>): RetroDemande[] {
  return demandes
    .map((d) => ({ ...d, slugs: d.slugs.filter((slug) => !cited.has(slug)) }))
    .filter((d) => d.slugs.length > 0);
}
