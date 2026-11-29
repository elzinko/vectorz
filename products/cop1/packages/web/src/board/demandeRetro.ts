/**
 * Demander une rétro depuis mission control (fiche 20261114131617010). La rétro a besoin d'une session que
 * mission control ne lance jamais : il dépose une demande par la commande de la méthode, et la prochaine
 * session la joue. Ce module dit quels sprints se cochent, combien il y en a de chaque sorte, quelle commande
 * part, et la poste au serveur local.
 */
import type { RetroCapture } from './retroCaptures.js';
import type { SprintSummary } from './types.js';

export const RETRO_REQUEST_URL = '/api/retro-request';

/**
 * La commande que le serveur local lance dans le projet (il y ajoute `--root <projet>`). La même ligne
 * est montrée dès qu'une case est cochée : ce que l'écran affiche est ce qui part. Le serveur local la
 * compose de son côté (`retroRequestWriter.ts`) ; les deux tests posent la même ligne en dur.
 */
export function retroRequestCommand(slugs: readonly string[]): string {
  return `ezk retro note "Rétro demandée : ${slugs.join(', ')}" --type demande ${slugs.join(' ')}`;
}

/** Ce que la méthode dit d'un sprint : seul « libre » se coche. */
export type SprintState = 'libre' | 'relu' | 'demande' | 'non-publie';

/** La rétro qui a relu un sprint : son fichier, et son thème et sa date quand la capture est publiée. */
export interface ReadingRetro {
  file: string;
  theme: string | null;
  date: string | null;
}

/** Un sprint dans la fenêtre « sur quels sprints ? » : coché ou non, et pourquoi il ne peut pas l'être. */
export interface SprintChoice {
  slug: string;
  title: string;
  state: SprintState;
  /** Ce que la méthode dit du sprint : « sans rétro », la rétro qui l'a relu, « déjà demandé »… */
  note: string;
  /** Seul un sprint que la méthode publie sans rétro, et pas déjà demandé, se coche. */
  selectable: boolean;
  /** Pour un sprint déjà relu : la rétro qui l'a relu. */
  relu?: ReadingRetro;
}

/** « déjà relu par « thème » (date) » ; le chemin du fichier quand la capture n'est plus publiée. */
export function reluNote(r: ReadingRetro): string {
  if (r.theme === null) return `déjà relu : ${r.file}`;
  return `déjà relu par « ${r.theme} »${r.date ? ` (${r.date})` : ''}`;
}

/**
 * Les sprints à proposer, dans l'ordre reçu. Un sprint déjà relu ne se coche pas : la commande le refuserait.
 * Un sprint dont la méthode ne publie pas la rétro (`retro` absent) ne se coche pas non plus : on ne peut
 * pas dire si la commande l'accepterait.
 */
export function sprintChoices(
  sprints: readonly SprintSummary[],
  captures: readonly RetroCapture[],
  pending: ReadonlySet<string>,
  titleOf: (s: SprintSummary) => string,
): SprintChoice[] {
  return sprints.map((s): SprintChoice => {
    const base = { slug: s.slug, title: titleOf(s) };
    if (s.retro === undefined) return { ...base, state: 'non-publie', note: 'rétro non publiée par la méthode', selectable: false };
    if (s.retro !== null) {
      const c = captures.find((x) => x.file === s.retro);
      const relu: ReadingRetro = { file: s.retro, theme: c?.theme ?? null, date: c?.date ?? null };
      return { ...base, state: 'relu', note: reluNote(relu), selectable: false, relu };
    }
    if (pending.has(s.slug)) return { ...base, state: 'demande', note: 'déjà demandé, en attente d’une session', selectable: false };
    return { ...base, state: 'libre', note: 'aucune capture ne le cite', selectable: true };
  });
}

/** Les comptes de la fenêtre : tous tirés de la même liste de choix, donc égaux au nombre de lignes de chaque sorte. */
export type SprintCounts = Record<SprintState, number> & { total: number };

export function countChoices(choices: readonly SprintChoice[]): SprintCounts {
  const counts: SprintCounts = { total: choices.length, libre: 0, relu: 0, demande: 0, 'non-publie': 0 };
  for (const c of choices) counts[c.state] += 1;
  return counts;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

/** « 98 sprints · 96 sans rétro · 2 déjà relus » ; les sorties vides (demandés, non publiés) ne s'écrivent pas. */
export function countPhrase(counts: SprintCounts): string {
  const parts = [plural(counts.total, 'sprint', 'sprints'), `${counts.libre} sans rétro`, plural(counts.relu, 'déjà relu', 'déjà relus')];
  if (counts.demande > 0) parts.push(plural(counts.demande, 'déjà demandé', 'déjà demandés'));
  if (counts['non-publie'] > 0) parts.push(`${counts['non-publie']} dont la rétro n’est pas publiée`);
  return parts.join(' · ');
}

export type SprintFilter = 'tous' | SprintState;

/** Les sprints qui passent le filtre d'état puis la recherche (titre, slug ou thème de la rétro, sans casse). */
export function filterChoices(choices: readonly SprintChoice[], filter: SprintFilter, query: string): SprintChoice[] {
  const needle = query.trim().toLowerCase();
  return choices.filter((c) => {
    if (filter !== 'tous' && c.state !== filter) return false;
    if (needle === '') return true;
    return [c.title, c.slug, c.relu?.theme ?? ''].some((text) => text.toLowerCase().includes(needle));
  });
}

export type RetroRequestResult = { ok: true } | { ok: false; error: string };

/** Poste la demande au serveur local, qui lance la commande de la méthode. Rend l'erreur en mots, sans jamais lever. */
export async function postRetroRequest(projet: string, sprints: readonly string[]): Promise<RetroRequestResult> {
  try {
    const res = await fetch(RETRO_REQUEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projet, sprints }),
    });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: body.error ?? `demande refusée (HTTP ${res.status})` };
  } catch {
    return { ok: false, error: 'serveur de mission control injoignable' };
  }
}
