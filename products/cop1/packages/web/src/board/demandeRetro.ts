/**
 * Demander une rétro depuis mission control (fiche 20261114131617010). La rétro a besoin d'une session que
 * mission control ne lance jamais : il dépose une demande par la commande de la méthode, et la prochaine
 * session la joue. Ce module dit quels sprints se cochent, quelle commande part, et la poste au serveur local.
 */
import type { RetroCapture } from './retroCaptures.js';
import type { SprintSummary } from './types.js';

export const RETRO_REQUEST_URL = '/api/retro-request';

/**
 * La commande que le serveur local lance dans le projet (il y ajoute `--root <projet>`). La même ligne
 * est montrée avant l'envoi : ce que l'écran affiche est ce qui part.
 */
export function retroRequestCommand(slugs: readonly string[]): string {
  return `ezk retro note "Rétro demandée : ${slugs.join(', ')}" --type demande ${slugs.join(' ')}`;
}

/** Un sprint dans la fenêtre « sur quels sprints ? » : coché ou non, et pourquoi il ne peut pas l'être. */
export interface SprintChoice {
  slug: string;
  title: string;
  /** Ce que la méthode dit du sprint : « sans rétro », la rétro qui l'a relu, « déjà demandé »… */
  note: string;
  /** Seul un sprint que la méthode publie sans rétro, et pas déjà demandé, se coche. */
  selectable: boolean;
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
  return sprints.map((s) => {
    const title = titleOf(s);
    if (s.retro === undefined) return { slug: s.slug, title, note: 'rétro non publiée par la méthode', selectable: false };
    if (s.retro !== null) {
      const c = captures.find((x) => x.file === s.retro);
      return { slug: s.slug, title, note: c ? `déjà relu : rétro du ${c.date}` : `déjà relu : ${s.retro}`, selectable: false };
    }
    if (pending.has(s.slug)) return { slug: s.slug, title, note: 'déjà demandé, en attente d’une session', selectable: false };
    return { slug: s.slug, title, note: 'aucune capture ne le cite', selectable: true };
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
