/**
 * Ce que la page d'un sprint tire du journal de supervision et des captures de rétro (fiche
 * 20261128094701643). Mission control n'invente rien (ADR-086) : la fenêtre d'un sprint est celle que la
 * méthode publie (sa fin et sa durée), et un sprint plus ancien que le journal garde « non publié ». La
 * rétro qui a relu un sprint est celle que la méthode publie (`retro`, fiche 20261114131614801).
 */
import type { RetroCapture } from './retroCaptures.js';
import { momentPhrase } from './momentPhrase.js';
import type { BoardChantier, SprintSummary, TimelineEvent } from './types.js';

/** La marge autour de la fenêtre : la reprise suit le jalon de quelques secondes, l'horloge n'est pas à la seconde. */
const MARGIN_MS = 60_000;

export interface JournalLine {
  /** « 11:41 », l'heure du moment dans le journal. */
  heure: string;
  /** « Lancement », « Fin de sprint », « Reprise », « Point d'arrêt »… */
  label: string;
  /** Ce que le moment précise : le nom du sprint d'un jalon de fin de sprint ; vide sinon. */
  detail: string;
}

export type SprintJournal =
  | { kind: 'moments'; lines: JournalLine[] }
  /** La fenêtre est couverte par le journal, et aucun moment n'y tombe. */
  | { kind: 'aucun' }
  /** La méthode ne publie pas la fenêtre, ou le journal ne remonte pas jusque-là. */
  | { kind: 'non-publie' };

const timeOf = (at: string | undefined): number => (at === undefined ? Number.NaN : Date.parse(at));

/** « Fin de sprint : le sprint » → le libellé « Fin de sprint » et son détail « le sprint ». */
function phraseParts(e: TimelineEvent): { label: string; detail: string | null } {
  const [label = '', ...rest] = momentPhrase(e).split(' : ');
  return { label, detail: rest.length > 0 ? rest.join(' : ') : null };
}

function lineOf(e: TimelineEvent): JournalLine {
  const { label, detail } = phraseParts(e);
  return { heure: (e.at ?? '').slice(11, 16), label, detail: detail ?? '' };
}

/** Le nom du sprint d'un jalon « fin de sprint », tel que le journal l'écrit ; `null` pour tout autre moment. */
const checkpointOf = (e: TimelineEvent): string | null => /^Jalon sprint-(.+)-checkpoint$/.exec(e.title)?.[1] ?? null;

/**
 * Le jalon nomme-t-il CE sprint ? Oui s'il porte son nom entier, ou son nom coupé à un tiret (le journal
 * tronque un long nom). Un jalon dont le nom est PLUS LONG que celui du sprint nomme un autre sprint.
 */
const namesSprint = (named: string, slug: string): boolean => named === slug || slug.startsWith(`${named}-`);

/**
 * Les moments du sprint seul : la fenêtre d'un long sprint peut contenir la fin du sprint d'avant. Un jalon
 * de fin qui nomme un autre sprint est écarté, avec la reprise qui le suit dans le temps.
 */
function ownMoments(moments: TimelineEvent[], slug: string): TimelineEvent[] {
  let foreignEnd = false;
  return moments.filter((e) => {
    const named = checkpointOf(e);
    if (named !== null) {
      foreignEnd = !namesSprint(named, slug);
      return !foreignEnd;
    }
    const skip = foreignEnd && e.title === 'Reprise après le jalon';
    foreignEnd = false;
    return !skip;
  });
}

/** Les moments du lancement qui tombent dans la fenêtre du sprint, du plus ancien au plus récent. */
export function journalOf(s: SprintSummary, chantiers: BoardChantier[]): SprintJournal {
  const fin = timeOf(s.fin ?? undefined);
  if (Number.isNaN(fin) || s.dureeMs === null) return { kind: 'non-publie' };
  const from = fin - s.dureeMs - MARGIN_MS;
  const to = fin + MARGIN_MS;
  const dated = chantiers.flatMap((c) => c.merged).filter((e) => !Number.isNaN(timeOf(e.at)));
  const instants = dated.map((e) => timeOf(e.at));
  // Hors de ce que le journal couvre, son silence ne dit rien : ni avant son premier moment, ni après le dernier.
  if (dated.length === 0 || fin < Math.min(...instants) || fin > Math.max(...instants) + MARGIN_MS) return { kind: 'non-publie' };
  const inside = dated.filter((e) => timeOf(e.at) >= from && timeOf(e.at) <= to).sort((a, b) => timeOf(a.at) - timeOf(b.at));
  const own = ownMoments(inside, s.slug);
  return own.length === 0 ? { kind: 'aucun' } : { kind: 'moments', lines: own.map(lineOf) };
}

export interface SprintRetro {
  /**
   * La capture qui a relu ce sprint, d'après le lien que la méthode publie. `null` quand aucune ne l'a relu,
   * ou quand la méthode ne publie pas le lien (`published` le dit).
   */
  faite: RetroCapture | null;
  /** La méthode publie-t-elle quelle capture a relu ce sprint ? Sinon la page dit « non publié », jamais « pas de rétro ». */
  published: boolean;
  /** La capture la plus récente datée avant le jour du sprint ; `null` s'il n'y en a pas. */
  precedente: RetroCapture | null;
}

/**
 * La rétro d'un sprint : celle que la méthode dit l'avoir relu (`s.retro`, le fichier de la capture), et la
 * dernière capture d'avant le sprint. Une capture publiée mais absente de la liste donne `faite: null`.
 */
export function retroOf(s: SprintSummary, captures: RetroCapture[]): SprintRetro {
  const faite = typeof s.retro === 'string' ? (captures.find((c) => c.file === s.retro) ?? null) : null;
  const precedente =
    captures
      .filter((c) => c.date < s.jour)
      .sort((a, b) => b.date.localeCompare(a.date) || b.file.localeCompare(a.file))[0] ?? null;
  return { faite, published: s.retro !== undefined, precedente };
}
