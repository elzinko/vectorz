/**
 * Ce que la page d'une rétro lit dans le texte de sa capture (fiche 20261128094701657) : le bloc
 * « En clair », « Les faits de départ » et le déroulé. La méthode ne publie pas ces sections : mission
 * control les lit dans le fichier, par la lecture gardée du daemon, et ne montre que ce que la capture
 * contient. Une section absente ou vide donne `null` ou une liste vide, jamais un texte inventé.
 *
 * La « mesure » d'une proposition (comment on saura qu'elle a marché) n'est pas publiée par la méthode : elle
 * n'existe que dans le texte (fiche 20261129175144587). `measures` la lit sous ses deux formes et ne dit que
 * ce qu'elle a lu ; l'appariement avec les propositions publiées, par le rang, est `pairMeasures`.
 */

export interface DerouleStep {
  /** Le titre de la section, sans son numéro (« Tour 1 — chaque lentille propose »). */
  title: string;
  /** Le corps de la section en Markdown, tel qu'écrit (le rendu sûr de l'écran en fait des listes). */
  body: string;
}

export interface CaptureSections {
  enClair: string | null;
  faits: string | null;
  deroule: DerouleStep[];
  /** Les mesures lues dans le texte, dans l'ordre. Vide : aucune lisible. */
  measures: string[];
}

/** Ce que le texte permet de dire de la mesure de chaque proposition. */
export type MeasurePairing = { kind: 'paired'; measures: string[] } | { kind: 'unpaired'; reason: string };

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

/** Un point d'une liste : sa première ligne, puis les lignes indentées qui la prolongent. */
function points(body: string, start: RegExp): { label: string; text: string }[] {
  const found: { label: string; text: string }[] = [];
  let open = false;
  for (const line of body.split('\n')) {
    const match = start.exec(line);
    if (match) {
      found.push({ label: match[1] ?? '', text: match[2] ?? '' });
      open = true;
    } else if (open && /^\s+\S/.test(line)) {
      const last = found[found.length - 1];
      if (last) last.text += ` ${line.trim()}`;
    } else {
      open = false;
    }
  }
  return found;
}

const P_POINT = /^(?:[-*+]\s+)?P(\d+)\s*:\s*(.*)$/;
const NUMBERED_POINT = /^(\d+)[.)]\s+(.*)$/;
const MEASURE_MARK = /\*{0,2}Mesure\*{0,2}\s*:\*{0,2}\s*/;

/**
 * Forme 1 : la section « Les mesures », un point « P1 : … » par proposition. Les P doivent se suivre
 * (P1, P2…) : sinon le rang ne dit plus rien et rien n'est lu. Une section qui donne les chiffres du sprint
 * sans « P1 : » ne donne aucune mesure.
 */
function measuresSection(sections: Section[]): string[] {
  const found = points(sections.find((s) => /^les mesures/i.test(s.title))?.body ?? '', P_POINT);
  return found.every((p, i) => p.label === String(i + 1)) ? found.map((p) => p.text) : [];
}

/** Forme 2 : « Mesure : … » à la fin de chaque point numéroté de « Ce qui est proposé au PO ». */
function measuresInProposals(sections: Section[]): string[] {
  const body = sections.find((s) => /^ce qui est proposé/i.test(s.title))?.body ?? '';
  return points(body, NUMBERED_POINT).flatMap((p) => {
    const at = MEASURE_MARK.exec(p.text);
    return at ? [p.text.slice(at.index + at[0].length).trim()] : [];
  });
}

/**
 * Rattache les mesures lues aux propositions publiées, par le rang. Si leur nombre diffère, ou si rien n'a
 * été lu, aucune mesure n'est rattachée : une mesure sous la mauvaise proposition serait pire qu'un « non publié ».
 */
export function pairMeasures(measures: string[], proposals: number): MeasurePairing {
  if (measures.length === 0) return { kind: 'unpaired', reason: 'la capture n’écrit pas de mesure par proposition' };
  if (measures.length !== proposals) {
    return { kind: 'unpaired', reason: `la capture donne ${measures.length} mesures pour ${proposals} propositions : aucune n’est rattachée au hasard` };
  }
  return { kind: 'paired', measures };
}

export function captureSections(text: string): CaptureSections {
  const { intro, sections } = split(text);
  const faits = sections.find((s) => /faits de départ/i.test(s.title))?.body ?? '';
  const deroule = sections
    .filter((s) => DEROULE_TITLE.test(s.title))
    .map((s): DerouleStep => ({ title: s.title, body: withoutLinks(s.body) }))
    .filter((step) => step.body !== '');
  const measures = measuresSection(sections);
  return {
    enClair: enClairOf(intro, sections),
    faits: faits === '' ? null : withoutLinks(faits),
    deroule,
    measures: measures.length > 0 ? measures : measuresInProposals(sections),
  };
}
