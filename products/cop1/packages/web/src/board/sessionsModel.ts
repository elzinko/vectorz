/**
 * Ce que la page d'une session range sous elle (fiche 20261128094701695) : ses lancements, lus dans le
 * journal de supervision, et ses sprints. Mission control n'invente rien (ADR-086) : un lancement ou un
 * sprint se range par la BRANCHE quand le journal la porte, sinon par la PÉRIODE ; si deux sessions
 * peuvent le réclamer, il n'est à aucune des deux.
 */
import { applyCriteria, buildRows, EMPTY_FILTERS, HIDE_PARKED_AT_OPEN } from './fichesListModel.js';
import type { BoardChantier, BoardProject, ChantierSession, FicheStatus, PilotageSession, SprintSummary } from './types.js';

const DAY_MS = 86_400_000;
/** La marge autour d'une période publiée : la clôture suit le dernier moment de quelques secondes. */
const MARGIN_MS = 60_000;

export interface Launch {
  chantier: BoardChantier;
  session: ChantierSession;
}

const dayMs = (day: string): number => Date.parse(`${day}T00:00:00Z`);

interface Window {
  from: number;
  to: number;
}

/** La période de la session : ses instants publiés, sinon les jours entre la session d'avant et sa clôture. */
function windowOf(sessions: PilotageSession[], index: number): Window {
  const s = sessions[index] as PilotageSession;
  const debut = s.debut ? Date.parse(s.debut) : Number.NaN;
  const fin = s.fin ? Date.parse(s.fin) : Number.NaN;
  if (!Number.isNaN(debut) && !Number.isNaN(fin)) return { from: debut - MARGIN_MS, to: fin + MARGIN_MS };
  const previous = sessions[index + 1]?.date;
  return { from: previous ? dayMs(previous) + DAY_MS : Number.NEGATIVE_INFINITY, to: dayMs(s.date) + DAY_MS - 1 };
}

/** La branche que dit le libellé d'un lancement du journal (« feat/x · activité ») ; `null` s'il n'en dit pas. */
export function branchOfLabel(label: string, published: Set<string>): string | null {
  const head = (label.split(' · ')[0] ?? '').trim();
  return head.includes('/') || published.has(head) ? head : null;
}

/** Les sessions qui peuvent réclamer un élément : celles dont la période le contient, la branche tranchant. */
function claimants(sessions: PilotageSession[], at: number, branch: string | null): number[] {
  if (Number.isNaN(at)) return [];
  const inside = sessions.flatMap((_, k) => {
    const w = windowOf(sessions, k);
    return at >= w.from && at <= w.to ? [k] : [];
  });
  const named = inside.filter((k) => sessions[k]?.branche === branch);
  if (branch !== null && named.length > 0) return named;
  return inside.filter((k) => {
    const own = sessions[k]?.branche;
    return branch === null || !own || own === branch;
  });
}

const ownedBy = (sessions: PilotageSession[], index: number, at: number, branch: string | null): boolean => {
  const owners = claimants(sessions, at, branch);
  return owners.length === 1 && owners[0] === index;
};

/** Les lancements et les sprints rangés sous une session close. */
export function attach(
  sessions: PilotageSession[],
  index: number,
  chantiers: BoardChantier[],
  sprints: SprintSummary[],
): { launches: Launch[]; sprints: SprintSummary[] } {
  const s = sessions[index];
  if (!s) return { launches: [], sprints: [] };
  const published = new Set(sessions.flatMap((x) => (x.branche ? [x.branche] : [])));
  const startOf = (l: Launch): number => Date.parse(l.session.startedAt ?? '');
  // Du plus ancien au plus récent, pour que le fil se lise dans l'ordre.
  const launches = chantiers
    .flatMap((chantier) => chantier.sessions.map((session) => ({ chantier, session })))
    .filter((l) => ownedBy(sessions, index, startOf(l), branchOfLabel(l.session.label, published)))
    .sort((a, b) => startOf(a) - startOf(b));
  return { launches, sprints: sprints.filter((sp) => holdsSprint(sessions, index, sp)) };
}

/** La session `index` range-t-elle ce sprint sur sa page : par ses numéros publiés, sinon par la branche et la période. */
function holdsSprint(sessions: PilotageSession[], index: number, sp: SprintSummary): boolean {
  const numbered = sessions[index]?.sprints ?? [];
  if (numbered.length > 0) return sp.numero !== undefined && numbered.includes(sp.numero);
  return ownedBy(sessions, index, Date.parse(sp.fin ?? `${sp.jour}T12:00:00Z`), sp.branche ?? null);
}

/**
 * La session close dont la page liste ce sprint (même règle que `attach`, donc l'aller-retour tombe juste) :
 * son rang dans `sessions`, sa date et son titre. `null` quand aucune session publiée ne le réclame.
 */
export function sessionOfSprint(sessions: PilotageSession[] | undefined, sp: SprintSummary): { index: number; date: string; title: string } | null {
  const list = sessions ?? [];
  const index = list.findIndex((_, k) => holdsSprint(list, k, sp));
  const found = list[index];
  return found ? { index, date: found.date, title: found.title } : null;
}

/**
 * Les fiches qu'une session cite, vues par la page Fiches : celles qu'elle montre à l'ouverture (titre publié,
 * parkées masquées) et celles qu'elle ne montre pas. Le compte du lien « N fiches citées » sort d'ici, de la
 * même fonction que la liste de la page ouverte : il ne peut pas la contredire.
 */
export function citedInFiches(project: BoardProject, cited: string[]): { shown: number; parked: number; noTitle: number } {
  const ids = [...new Set(cited)];
  const rows = buildRows(project);
  const shown = applyCriteria(rows, { searches: [], filters: EMPTY_FILTERS, hideParked: HIDE_PARKED_AT_OPEN, ids }).length;
  const withTitle = applyCriteria(rows, { searches: [], filters: EMPTY_FILTERS, hideParked: false, ids }).length;
  return { shown, parked: withTitle - shown, noTitle: ids.length - withTitle };
}

/** « sprints 7 à 26 », « sprint 7 » ; `null` quand la session ne publie pas ses sprints. */
export function sprintRange(numbers: number[] | undefined): string | null {
  if (!numbers || numbers.length === 0) return null;
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  return min === max ? `sprint ${min}` : `sprints ${min} à ${max}`;
}

/** Le groupe de branche d'un filtre : « main » seul, les autres sous leur préfixe (« feat/… »). */
export function branchGroup(branch: string): string {
  const slash = branch.indexOf('/');
  return slash < 0 ? branch : `${branch.slice(0, slash)}/…`;
}

/** Les mots d'une étape de fiche, au singulier et au pluriel, dans l'ordre où le compte les cite. */
const STAGES: [FicheStatus, string, string][] = [
  ['done', 'livrée', 'livrées'],
  ['ready', 'prête', 'prêtes'],
  ['wip', 'en cours', 'en cours'],
  ['idea', 'idée', 'idées'],
  ['parked', 'parkée', 'parkées'],
];

/**
 * Le compte des fiches citées par étape (« 39 livrées, 17 idées »). `null` = fiche dont le titre n'est pas
 * publié : elle n'a pas d'étape connue et se compte à part. Le compte se fait sur la liste qu'on lui donne.
 */
export function stageCounts(statuses: (FicheStatus | null)[]): string {
  const parts = STAGES.flatMap(([status, one, many]) => {
    const n = statuses.filter((s) => s === status).length;
    return n > 0 ? [`${n} ${n > 1 ? many : one}`] : [];
  });
  const unknown = statuses.filter((s) => s === null).length;
  return [...parts, ...(unknown > 0 ? [`${unknown} sans titre publié`] : [])].join(', ');
}

/** Au-delà de cette taille, le récit s'arrête à la fin d'une section : le reste s'ouvre dans le fichier. */
const RECIT_BUDGET = 1800;
/** Les sections montrées quoi qu'il arrive : « En clair » et « Ce qui a été fait ». */
const RECIT_MIN_SECTIONS = 2;
/** Au-delà de cette taille, même une seule section (ou un récit sans section) s'arrête à la fin d'un paragraphe. */
const RECIT_HARD_CAP = 6000;

/** Coupe un texte trop long à la fin de son dernier paragraphe sous la borne dure. */
function capAtParagraph(text: string): { text: string; cut: boolean } {
  if (text.length <= RECIT_HARD_CAP) return { text, cut: false };
  const head = text.slice(0, RECIT_HARD_CAP);
  const lastBreak = head.lastIndexOf('\n\n');
  return { text: (lastBreak > 0 ? head.slice(0, lastBreak) : head).trim(), cut: true };
}

/**
 * Le récit à montrer dans sa carte : sans l'en-tête de rangement (un bloc `---` ou la ligne `fiches:` du vieux
 * format) ni son titre, que la page porte déjà ; puis ses premières sections, jusqu'à une borne, coupées entre
 * deux sections, jamais dans l'une d'elles. `cut` dit qu'il reste des sections dans le fichier.
 */
export function recitExcerpt(text: string): { text: string; cut: boolean } {
  const body = text
    .replace(/^---\n[\s\S]*?\n---\n?/, '')
    .replace(/^\s*fiches:[^\n]*\n?/, '')
    .replace(/^\s*# [^\n]*\n?/, '')
    .trim();
  const parts = body.split(/^(?=## )/m);
  const startsWithSection = (parts[0] ?? '').startsWith('## ');
  const intro = startsWithSection ? '' : (parts[0] ?? '');
  const sections = startsWithSection ? parts : parts.slice(1);
  let used = intro.length;
  const kept: string[] = [];
  for (const section of sections) {
    if (kept.length >= RECIT_MIN_SECTIONS && used + section.length > RECIT_BUDGET) break;
    kept.push(section);
    used += section.length;
  }
  const capped = capAtParagraph([intro, ...kept].join('').trim());
  return { text: capped.text, cut: capped.cut || kept.length < sections.length };
}
