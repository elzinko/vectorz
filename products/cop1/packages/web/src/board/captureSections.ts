/**
 * Ce que la page d'une rétro lit dans le texte de sa capture (fiche 20261128094701657) : le bloc
 * « En clair », « Les faits de départ » et le déroulé. La méthode ne publie pas ces sections : mission
 * control les lit dans le fichier, par la lecture gardée du daemon, et ne montre que ce que la capture
 * contient. Une section absente ou vide donne `null` ou une liste vide, jamais un texte inventé.
 */

export interface DerouleStep {
  /** Le titre de la section, sans son numéro (« Tour 1 — chaque lentille propose »). */
  title: string;
  /** Son premier paragraphe, sur une ligne. */
  text: string;
}

export interface CaptureSections {
  enClair: string | null;
  faits: string | null;
  deroule: DerouleStep[];
}

const FRONT_MATTER = /^---\n[\s\S]*?\n---\n?/;
const EN_CLAIR = /^\*\*En clair\s*[.:]?\s*:?\*\*\s*/i;
/** Les sections du déroulé : les tours, le juge, les mesures et les décisions. */
const DEROULE_TITLE = /^(tour\s*\d|le juge|juge de|les mesures|décisions)/i;

interface Section {
  title: string;
  body: string;
}

const oneLine = (text: string): string => text.replace(/\s*\n\s*/g, ' ').trim();

/** Le titre d'un `## ` sans son numéro « 2 · ». */
const titleOf = (heading: string): string => heading.replace(/^\d+\s*·\s*/, '').trim();

/** Les sections de niveau 2, et ce qui les précède. */
function split(text: string): { intro: string; sections: Section[] } {
  const parts = text.replace(FRONT_MATTER, '').split(/^## +/m);
  const intro = parts[0] ?? '';
  const sections = parts.slice(1).map((part): Section => {
    const newline = part.indexOf('\n');
    const heading = newline < 0 ? part : part.slice(0, newline);
    const body = newline < 0 ? '' : part.slice(newline + 1);
    return { title: titleOf(heading), body: body.trim() };
  });
  return { intro, sections };
}

/** Le bloc « En clair » : un paragraphe « **En clair :** … » avant la première section, ou la section « En clair ». */
function enClairOf(intro: string, sections: Section[]): string | null {
  const paragraph = intro
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => EN_CLAIR.test(p));
  const text = paragraph ? oneLine(paragraph.replace(EN_CLAIR, '')) : (sections.find((s) => /^en clair$/i.test(s.title))?.body ?? '');
  const line = oneLine(text);
  // Après « En clair : » la capture continue en minuscule ; seule la majuscule de départ change.
  return line === '' ? null : line.charAt(0).toUpperCase() + line.slice(1);
}

/** Un lien Markdown vers un autre fichier du dépôt ne mène nulle part ici : seul son texte reste. */
const withoutLinks = (text: string): string => text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

export function captureSections(text: string): CaptureSections {
  const { intro, sections } = split(text);
  const faits = sections.find((s) => /faits de départ/i.test(s.title))?.body ?? '';
  const deroule = sections
    .filter((s) => DEROULE_TITLE.test(s.title))
    .map((s): DerouleStep => ({ title: s.title, text: oneLine(s.body.split(/\n\s*\n/).find((p) => !p.trimStart().startsWith('|')) ?? '') }))
    .filter((step) => step.text !== '');
  return { enClair: enClairOf(intro, sections), faits: faits === '' ? null : withoutLinks(faits), deroule };
}

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Le nom est écrit entier : ni précédé ni suivi d'une lettre, d'un chiffre ou d'un tiret. */
const names = (text: string, name: string): boolean =>
  new RegExp(`(?<![\\p{L}\\p{N}-])${escapeRegExp(name)}(?![\\p{L}\\p{N}-])`, 'u').test(text);

/**
 * Les sprints qu'un texte de capture nomme : leur fichier ou leur nom (slug), écrits tels quels. Un numéro
 * de sprint en prose ne suffit pas : les numéros se répètent d'une ère à l'autre (« sprint 7 » existe
 * trois fois), le citer ferait un lien faux.
 */
export function sprintsNamedBy<T extends { slug: string; fichier: string }>(text: string, sprints: T[]): T[] {
  return sprints.filter((s) => names(text, s.fichier) || names(text, s.slug));
}
