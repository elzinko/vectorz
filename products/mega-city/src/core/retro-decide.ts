/**
 * retro-decide — écrit la décision du PO sur UNE proposition d'une capture de rétro (fiche 20261130184137614).
 *
 * Le PO tranche ; la commande `ezk retro decide` ne fait que l'écrire. Elle change `status`, `decision` et
 * `date` de l'entrée visée dans l'en-tête YAML, et rien d'autre : on édite le texte aux positions que le
 * lecteur YAML donne, on ne réécrit pas le bloc (le reste du fichier reste identique à l'octet près).
 * Elle n'applique rien : ni fiche, ni règle, ni commit. Le rangement reste le travail de la rétro.
 *
 * PUR : aucune I/O. Le bord est `bin/retro-decide.ts`. La forme valide d'une capture reste celle de
 * `retro-capture.ts` : on la lit avec son extracteur avant d'écrire.
 */
import { type Node, type Pair, type YAMLMap, type YAMLSeq, isMap, isScalar, isSeq, parseDocument } from 'yaml';
import { type RetroStatus, parseRetroCapture } from './retro-capture.js';

export type Verdict = 'accept' | 'reject';

/** Le statut que chaque verbe écrit. */
export const VERDICT_STATUS: Record<Verdict, RetroStatus> = { accept: '✅', reject: '❌' };

export interface DecideInput {
  markdown: string;
  /** Le rang de la proposition, à partir de 1, dans l'ordre de `actions:`. */
  rank: number;
  verdict: Verdict;
  decision: string;
  /** Le jour de la décision, `AAAA-MM-JJ`. */
  today: string;
  /** Réécrire une proposition déjà tranchée. */
  force: boolean;
}

export type DecideResult =
  | { ok: true; markdown: string; status: RetroStatus; proposition: string }
  | { ok: false; message: string; code: RefusalCode };

/** 2 = la demande est mal formée (usage) ; 1 = la demande est lisible mais la capture la refuse. */
export type RefusalCode = 1 | 2;

interface Edit {
  start: number;
  end: number;
  text: string;
}

const refuse = (message: string, code: RefusalCode = 1): DecideResult => ({ ok: false, message, code });

const OPENING = /^---\r?\n/;
const HEAD_BLOCK = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

const pairKey = (pair: Pair): string => (isScalar(pair.key) ? String(pair.key.value) : '');
const rangeOf = (node: unknown): [number, number, number] | undefined => (node as Node | null | undefined)?.range ?? undefined;

/** La phrase du PO, en texte YAML entre guillemets : accents gardés, guillemets et retours échappés. */
const quoted = (text: string): string => JSON.stringify(text);

/** L'entrée de `actions:` visée, avec les positions de ses valeurs dans le fichier entier. */
function actionEntry(markdown: string, rank: number): YAMLMap | undefined {
  const head = HEAD_BLOCK.exec(markdown);
  if (!head) return undefined;
  const doc = parseDocument(head[1] ?? '', { keepSourceTokens: true });
  const actions = doc.get('actions', true);
  const entry = isSeq(actions) ? (actions as YAMLSeq).items[rank - 1] : undefined;
  return isMap(entry) ? entry : undefined;
}

/** La fin de la valeur, sans les sauts de ligne qui la suivent : un scalaire en bloc (| ou >) les englobe. */
function valueEnd(markdown: string, end: number): number {
  let at = end;
  while (at > 0 && (markdown[at - 1] === '\n' || markdown[at - 1] === '\r')) at -= 1;
  return at;
}

/** Remplace la valeur d'une clé, ou la crée à la suite de la dernière clé de l'entrée. */
function editsFor(entry: YAMLMap, offset: number, markdown: string, indent: string, eol: string, values: Array<[string, string]>): Edit[] {
  const edits: Edit[] = [];
  const created: string[] = [];
  for (const [key, text] of values) {
    const pair = entry.items.find((p) => pairKey(p) === key);
    const range = rangeOf(pair?.value);
    if (range) edits.push({ start: offset + range[0], end: valueEnd(markdown, offset + range[1]), text });
    else created.push(`${indent}${key}: ${text}${eol}`);
  }
  if (created.length > 0) {
    const last = rangeOf(entry.items[entry.items.length - 1]?.value);
    const lastEnd = offset + (last?.[1] ?? 0);
    // Au début de la ligne qui suit la dernière clé (le `---` de fin d'en-tête suit toujours).
    const at = markdown[lastEnd - 1] === '\n' ? lastEnd : markdown.indexOf('\n', lastEnd) + 1;
    edits.push({ start: at, end: at, text: created.join('') });
  }
  return edits;
}

/** La colonne des clés de l'entrée : celle de sa première clé (le tiret et l'espace précèdent la première). */
function keyIndent(markdown: string, entry: YAMLMap, offset: number): string {
  const first = rangeOf(entry.items[0]?.key);
  const lineStart = markdown.lastIndexOf('\n', offset + (first?.[0] ?? 0) - 1) + 1;
  return ' '.repeat(offset + (first?.[0] ?? 0) - lineStart);
}

export function decideProposal(input: DecideInput): DecideResult {
  const { markdown, rank, verdict, today, force } = input;
  const decision = input.decision.trim();
  if (decision === '') return refuse('--decision attend la phrase du PO : une décision vide ne s’écrit pas', 2);

  const parsed = parseRetroCapture('capture', markdown);
  if (!parsed.capture) {
    const first = parsed.problems[0];
    return refuse(`la capture ne se lit pas (${first ? `${first.where} — ${first.message}` : 'en-tête illisible'}) : rien n’est écrit`);
  }
  const { actions } = parsed.capture;
  if (!Number.isInteger(rank) || rank < 1 || rank > actions.length) {
    return refuse(`rang hors de la liste : la capture porte ${actions.length} proposition${actions.length > 1 ? 's' : ''}, de 1 à ${actions.length}`);
  }
  const action = actions[rank - 1];
  const entry = actionEntry(markdown, rank);
  if (!action || !entry) return refuse(`la proposition ${rank} n’est pas lisible dans l’en-tête`);
  if (action.status !== '⏳' && !force) {
    return refuse(`la proposition ${rank} est déjà tranchée (${action.status}, ${action.date ?? 'sans date'}) : --force pour la réécrire`);
  }

  const status = VERDICT_STATUS[verdict];
  const eol = markdown.includes('\r\n') ? '\r\n' : '\n';
  const offset = (OPENING.exec(markdown) ?? [''])[0].length;
  const edits = editsFor(entry, offset, markdown, keyIndent(markdown, entry, offset), eol, [
    ['status', status],
    ['decision', quoted(decision)],
    ['date', today],
  ]);
  // De la fin vers le début : une insertion ne décale pas les positions des autres.
  const written = [...edits].sort((a, b) => b.start - a.start).reduce((text, e) => text.slice(0, e.start) + e.text + text.slice(e.end), markdown);
  const problem = writtenProblem(markdown, written, { rank, status, decision, date: today });
  if (problem) return refuse(`${problem} : rien n’est écrit`);
  return { ok: true, markdown: written, status, proposition: action.proposition };
}

/**
 * Le filet : on relit ce qu'on s'apprête à écrire. Le résultat doit se lire, porter exactement le statut, la
 * décision et la date voulus sur l'entrée visée, et laisser toutes les AUTRES entrées comme elles étaient.
 */
export function writtenProblem(
  before: string,
  after: string,
  wanted: { rank: number; status: RetroStatus; decision: string; date: string },
): string | undefined {
  const old = parseRetroCapture('capture', before).capture?.actions ?? [];
  const next = parseRetroCapture('capture', after);
  if (!next.capture) return 'le résultat ne se relit pas comme une capture valide';
  const actions = next.capture.actions;
  const target = actions[wanted.rank - 1];
  const { status, decision, date } = wanted;
  if (!target || target.status !== status || target.decision !== decision || target.date !== date) {
    return `la proposition ${wanted.rank} ne porterait pas la décision demandée`;
  }
  const other = actions.findIndex((a, i) => i !== wanted.rank - 1 && JSON.stringify(a) !== JSON.stringify(old[i]));
  return actions.length !== old.length || other !== -1 ? `la proposition ${other + 1} aurait changé` : undefined;
}
