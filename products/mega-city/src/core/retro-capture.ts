/**
 * retro-capture — l'EXTRACTEUR du compte rendu de rétro (fiche 0080).
 *
 * Une rétro laisse une capture dans `docs/captures/AAAA-MM-JJ-retro-<slug>.md`. Son en-tête YAML
 * liste les décisions : c'est ce que lit ce module, sans jamais deviner dans la prose. Le récit
 * (le corps) reste pour l'humain. Pattern gabarit + extracteur + rendu : le gabarit est
 * `skills/ezk-retro/references/capture-template.md`.
 *
 * PUR : aucune I/O. Le bord est `bin/retro-captures.ts`.
 *
 * Le format d'une action : `proposition`, `kind`, `target` (règles), `by` (qui a proposé), `status`
 * (✅ ❌ ⏳), `decision`, `date`, et `mesure` (facultative). La case du PO n'est jamais pré-remplie : un ✅ ou un ❌ porte une
 * décision ET une date, un ⏳ n'en porte aucune.
 */
import { parse as parseYaml } from 'yaml';
import { type Promesse, lirePromesse } from './promesse.js';

export const RETRO_KINDS = ['regle', 'feature', 'action', 'spike', 'recette'] as const;
export type RetroKind = (typeof RETRO_KINDS)[number];

export const RETRO_STATUSES = ['✅', '❌', '⏳'] as const;
export type RetroStatus = (typeof RETRO_STATUSES)[number];

export interface RetroAction {
  proposition: string;
  kind: RetroKind;
  /**
   * `global`, `projet`, `agent:<nom>` ou `skill:<nom>` : obligatoire pour une règle. `projet` garde la
   * règle dans le projet de la capture (`.vectorz/rules/`, ADR-0050) ; les trois autres la rangent dans
   * le catalogue de la méthode.
   */
  target?: string;
  by: string[];
  status: RetroStatus;
  decision: string;
  date?: string;
  /** Le chiffre qui dira si la proposition a marché (facultatif dans l'en-tête) ; `''` quand la capture n'en porte pas. */
  mesure: string;
  /** La promesse lisible par la machine, à côté de `mesure` (fiche 20261212140709207) ; absente quand l'action n'en porte pas. */
  promesse?: Promesse;
}

export interface RetroCapture {
  file: string;
  date: string;
  theme: string;
  scope: string;
  participants: string[];
  /** Les sprints relus, par le slug de leur compte rendu ; `[]` = capture « non tracée » (fiche 20261114131614801). */
  sprints: string[];
  /** Parmi `sprints`, ceux déjà relus par une autre capture et relus exprès : la trace d'une relecture volontaire. */
  relectures: string[];
  actions: RetroAction[];
}

/** Un défaut du format : le fichier, le champ fautif, ce qui est attendu. */
export interface RetroProblem {
  file: string;
  where: string;
  message: string;
}

export interface RetroParse {
  capture?: RetroCapture;
  problems: RetroProblem[];
}

const TARGET = /^(global|projet|agent:[a-z0-9][a-z0-9-]*|skill:[a-z0-9][a-z0-9-]*)$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CAPTURE_NAME = /^\d{4}-\d{2}-\d{2}-retro-.+\.md$/;
const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

/** Une capture de rétro se reconnaît à son nom : `AAAA-MM-JJ-retro-<slug>.md`. */
export const isRetroCaptureName = (name: string): boolean => CAPTURE_NAME.test(name);

/**
 * `--check` accepte n'importe quel chemin, mais la liste ne retrouve une capture que par son nom : une
 * capture au mauvais nom passerait la validation puis resterait invisible. On le dit à la validation.
 */
export function captureNameProblem(file: string): RetroProblem | undefined {
  const base = file.split(/[\\/]/).pop() ?? file;
  if (isRetroCaptureName(base)) return undefined;
  return {
    file,
    where: 'nom du fichier',
    message: 'AAAA-MM-JJ-retro-<slug>.md attendu : sous un autre nom, retro:captures ne la retrouve pas dans docs/captures/',
  };
}

function isRealDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Le sélecteur de variante U+FE0F suit parfois l'emoji : on le retire avant de comparer. */
const normalizeStatus = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/️/g, '').trim() : '';

function readStringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.map((v) => text(v));
  return items.every((v) => v !== '') ? items : undefined;
}

/** Une liste de slugs de comptes rendus : facultative, sans doublon. Mal formée, elle est signalée et vaut `[]`. */
function readSlugs(value: unknown, field: string, report: (where: string, message: string) => void): string[] {
  if (value === undefined) return [];
  const list = readStringList(value);
  if (list === undefined) {
    report(field, 'liste de slugs attendue (le nom de chaque compte rendu de docs/sprints/, sans date ni « sprint- »)');
    return [];
  }
  const dup = list.find((slug, i) => list.indexOf(slug) !== i);
  if (dup !== undefined) {
    report(field, `« ${dup} » est cité deux fois`);
    return [];
  }
  return list;
}

function parseAction(
  raw: unknown,
  index: number,
  report: (where: string, message: string) => void,
): RetroAction | undefined {
  const label = isRecord(raw) && text(raw.proposition) ? ` (« ${text(raw.proposition)} »)` : '';
  const at = (field: string): string => `actions[${index}]${label}.${field}`;
  if (!isRecord(raw)) {
    report(`actions[${index}]`, 'une action est un bloc YAML avec proposition, kind, status…');
    return undefined;
  }
  let ok = true;
  const fail = (field: string, message: string): void => {
    ok = false;
    report(at(field), message);
  };

  const proposition = text(raw.proposition);
  if (!proposition) fail('proposition', 'texte non vide attendu (la proposition, en mots simples)');

  const kind = text(raw.kind);
  if (!(RETRO_KINDS as readonly string[]).includes(kind)) {
    fail('kind', `${RETRO_KINDS.slice(0, -1).join(', ')} ou ${RETRO_KINDS[RETRO_KINDS.length - 1]} attendu, reçu « ${kind} »`);
  }

  const target = text(raw.target);
  if (kind === 'regle' && !target) {
    fail('target', 'une règle porte une cible : global, projet, agent:<nom> ou skill:<nom>');
  } else if (target && !TARGET.test(target)) {
    fail('target', `global, projet, agent:<nom> ou skill:<nom> attendu, reçu « ${target} »`);
  }

  let by: string[] = [];
  if (raw.by !== undefined) {
    const list = readStringList(raw.by);
    if (list === undefined) fail('by', 'liste de textes attendue (qui a proposé : architecture, qa…)');
    else by = list;
  }

  const status = normalizeStatus(raw.status);
  if (!(RETRO_STATUSES as readonly string[]).includes(status)) {
    fail('status', `✅, ❌ ou ⏳ attendu, reçu « ${status} »`);
  }

  const decision = text(raw.decision);
  const date = text(raw.date);
  if (status === '✅' || status === '❌') {
    if (!decision) fail('decision', `un ${status} dit ce que le PO a décidé : texte non vide attendu`);
    if (!date) fail('date', `un ${status} porte la date de la décision (AAAA-MM-JJ)`);
    else if (!isRealDay(date)) fail('date', `AAAA-MM-JJ attendu, reçu « ${date} »`);
  } else if (status === '⏳') {
    // La case du PO reste vide tant qu'il n'a pas tranché : ni décision, ni date.
    if (decision) fail('decision', 'un ⏳ ne porte pas de décision : la case du PO reste vide tant qu’il n’a pas tranché');
    if (date) fail('date', 'un ⏳ ne porte pas de date : la case du PO reste vide tant qu’il n’a pas tranché');
  }

  if (raw.mesure !== undefined && typeof raw.mesure !== 'string') {
    fail('mesure', 'texte attendu (le chiffre qui dira si la proposition a marché)');
  }

  const mesure = text(raw.mesure);
  let promesse: Promesse | undefined;
  if (raw.promesse !== undefined) {
    promesse = lirePromesse(raw.promesse, mesure, (field, message) => fail(field, message));
  }

  if (!ok) return undefined;
  return {
    proposition,
    kind: kind as RetroKind,
    ...(target ? { target } : {}),
    by,
    status: status as RetroStatus,
    decision,
    ...(date ? { date } : {}),
    mesure,
    ...(promesse ? { promesse } : {}),
  };
}

/** Lit l'en-tête d'une capture. Rend la capture si elle est valide, et tous les défauts trouvés. */
export function parseRetroCapture(file: string, markdown: string): RetroParse {
  const problems: RetroProblem[] = [];
  const report = (where: string, message: string): void => {
    problems.push({ file, where, message });
  };

  const match = FRONT_MATTER.exec(markdown);
  if (!match) {
    report('en-tête', 'aucun en-tête YAML (---) en tête du fichier : voir references/capture-template.md');
    return { problems };
  }
  let head: unknown;
  try {
    head = parseYaml(match[1] ?? '');
  } catch (err) {
    const first = (err instanceof Error ? err.message : String(err)).split('\n')[0] ?? '';
    report('en-tête', `YAML illisible : ${first}`);
    return { problems };
  }
  if (!isRecord(head)) {
    report('en-tête', 'un bloc YAML clé: valeur est attendu');
    return { problems };
  }

  if (text(head.type) !== 'retro') report('type', `attendu « retro », reçu « ${text(head.type)} »`);
  const date = text(head.date);
  if (!isRealDay(date)) report('date', `AAAA-MM-JJ attendu, reçu « ${date} »`);
  const theme = text(head.theme);
  if (!theme) report('theme', 'texte non vide attendu (le sujet de la rétro)');
  const scope = text(head.scope);
  if (!scope) report('scope', 'texte non vide attendu (ce qui a été passé en revue)');

  let participants: string[] = [];
  if (head.participants !== undefined) {
    const list = readStringList(head.participants);
    if (list === undefined) report('participants', 'liste de textes attendue');
    else participants = list;
  }

  const sprints = readSlugs(head.sprints, 'sprints', report);
  const relectures = readSlugs(head.relectures, 'relectures', report);
  for (const slug of relectures) {
    if (!sprints.includes(slug)) report('relectures', `« ${slug} » n'est pas dans sprints : une relecture est un sprint relu`);
  }

  const actions: RetroAction[] = [];
  if (!Array.isArray(head.actions) || head.actions.length === 0) {
    report('actions', 'au moins une action attendue : une rétro sans décision ne laisse rien à retrouver');
  } else {
    head.actions.forEach((raw, index) => {
      const action = parseAction(raw, index, report);
      if (action) actions.push(action);
    });
  }

  if (problems.length > 0) return { problems };
  return { capture: { file, date, theme, scope, participants, sprints, relectures, actions }, problems };
}

/** Ce que `--check` sait du projet : les métriques du catalogue et les fiches du backlog (ids). */
export interface ReferencesConnues {
  metriques: ReadonlySet<string>;
  fiches: ReadonlySet<string>;
}

/**
 * Les références d'une promesse qui ne se voient qu'au bord : la métrique existe au catalogue, la fiche
 * de départ existe au backlog. Pur : les ensembles viennent de l'appelant. `--check` vérifie de même
 * les slugs de `sprints:`.
 */
export function promesseReferenceProblems(capture: RetroCapture, connu: ReferencesConnues): RetroProblem[] {
  const problems: RetroProblem[] = [];
  capture.actions.forEach((action, index) => {
    const { promesse } = action;
    if (promesse === undefined) return;
    const at = (field: string): string => `actions[${index}] (« ${action.proposition} »).${field}`;
    if (promesse.metrique !== undefined && !connu.metriques.has(promesse.metrique)) {
      const connues = [...connu.metriques].sort().join(', ') || 'aucune';
      problems.push({ file: capture.file, where: at('promesse.metrique'), message: `la métrique « ${promesse.metrique} » n'est pas au catalogue (au catalogue : ${connues})` });
    }
    if (typeof promesse.depart === 'object' && !connu.fiches.has(promesse.depart.livraison)) {
      problems.push({ file: capture.file, where: at('promesse.depart.livraison'), message: `la fiche « ${promesse.depart.livraison} » n'existe pas au backlog (features/ ni features/done/)` });
    }
  });
  return problems;
}

// ─── La lentille de lisibilité (fiche 20261010213353647) ─────────────────────────────────────
// Élargit la règle `documentation-guidelines/human-facing-lisibility` aux captures committées : le
// RÉCIT (le corps, lu par le PO) doit ouvrir par « En clair », et cette ouverture ne doit PAS porter
// de code interne nu (id de fiche, numéro d'ADR, réf #PR, nom de script) — il va en annexe/glossaire.
// Mécanique, à faible faux-positif : on ne juge que l'ouverture, pas tout le corps (le reste du récit
// cite légitimement des ids). Le jugement sémantique « un nouveau venu reformule » reste à la lentille
// humaine (ezk-reviewer, doc newcomer-readability-lens) ; ici, ce qu'un script voit.

/** Un code interne nu : id de fiche (≥ 15 chiffres), ADR-NNN, réf #NN, ou nom de fichier script. */
const INTERNAL_CODE = /\b\d{15,}\b|\bADR-\d+\b|(?:^|\s)#\d+\b|\b[\w-]+\.(?:sh|ts|mjs|js)\b/gi;

/** Le corps après l'en-tête YAML (le récit lu par l'humain). */
function bodyAfterFrontMatter(markdown: string): string {
  const m = FRONT_MATTER.exec(markdown);
  return m ? markdown.slice(m[0].length) : markdown;
}

/** L'ouverture « En clair » : du marqueur jusqu'au prochain titre ou à la ligne vide suivante. */
function enClairOpening(body: string): string | undefined {
  const start = body.search(/(?:^|\n)[ \t>*_#]*En clair\b/i);
  if (start === -1) return undefined;
  const after = body.slice(start).replace(/^(?:\n)/, '');
  // S'arrête au prochain titre Markdown, sinon à la première ligne vide (fin de paragraphe).
  const stop = after.search(/\n[ \t]*\n|\n#{1,6}\s/);
  return stop === -1 ? after : after.slice(0, stop);
}

/**
 * Les défauts de lisibilité d'une capture committée (fiche 20261010213353647) : récit sans
 * ouverture « En clair », ou codes internes nus DANS cette ouverture. Pur, sans I/O.
 */
export function readabilityProblems(file: string, markdown: string): RetroProblem[] {
  const problems: RetroProblem[] = [];
  const body = bodyAfterFrontMatter(markdown);
  const opening = enClairOpening(body);
  if (opening === undefined) {
    problems.push({
      file,
      where: 'récit',
      message: 'le corps doit ouvrir par « En clair » (≤ 3 phrases en langage simple) — voir references/capture-template.md',
    });
    return problems;
  }
  const codes = [...opening.matchAll(INTERNAL_CODE)].map((m) => m[0].trim()).filter(Boolean);
  if (codes.length > 0) {
    const uniq = [...new Set(codes)];
    problems.push({
      file,
      where: 'ouverture « En clair »',
      message: `code interne nu dans l'ouverture (${uniq.join(', ')}) : mets-le en annexe/glossaire, l'ouverture reste en langage courant`,
    });
  }
  return problems;
}

/** Le rendu texte de la liste des décisions : une ligne par action, la plus récente rétro d'abord. */
export function renderCaptures(captures: RetroCapture[]): string {
  const sorted = [...captures].sort((a, b) => b.date.localeCompare(a.date) || a.file.localeCompare(b.file));
  const blocks = sorted.map((c) => {
    const lines = c.actions.map((a) => {
      const target = a.target ? ` [${a.target}]` : '';
      const decision = a.decision ? a.decision : 'en attente';
      const date = a.date ? ` (${a.date})` : '';
      return `  ${a.status} ${a.kind}${target} ${a.proposition} — ${decision}${date}`;
    });
    const n = c.actions.length;
    return [`${c.date} — ${c.theme} (${n} décision${n > 1 ? 's' : ''})`, ...lines].join('\n');
  });
  return blocks.join('\n\n');
}
