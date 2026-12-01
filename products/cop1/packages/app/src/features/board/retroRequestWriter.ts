/**
 * retroRequestWriter — dépose une demande de rétro PAR LA MÉTHODE (fiche 20261114131617010).
 *
 * Mission control ne joue jamais la rétro : une rétro a besoin d'une session, et il n'en lance aucune
 * (ADR-086, point 5). Il ne fait que déposer la demande, en lançant
 * `ezk --root <projet> retro note "Rétro demandée : a, b" --type demande a b` : la méthode refuse un
 * sprint sans compte rendu ou déjà relu, écrit la note hors de git, et la prochaine rétro la joue. Même
 * patron que le pouce de revue (`verdictWriter.ts`) : le dossier vient du registre, par le nom du projet ;
 * chaque slug est validé AVANT toute commande ; le lanceur est celui des gestes `ezk`, sans shell.
 */
import type { BoardProjectInput } from './boardProvider.js';
import type { EzkExecRunner } from './ezkExec.js';
import { validateIdentifier } from './ezkIdentifier.js';
import { methodMessage } from './verdictWriter.js';

export interface RetroRequestWriterDeps {
  /** Les projets du registre (`name` = id du projet, `root` = sa racine). */
  projects: () => BoardProjectInput[];
  run: EzkExecRunner;
  /** Appelé après une écriture réussie : le daemon relit les alertes de ce projet tout de suite. */
  onWritten: (root: string) => void;
}

export type RetroRequestResponse = { status: 200 | 400 | 404 | 502; body: unknown };

/** Le slug d'un compte rendu de sprint : le même alphabet que celui que la méthode accepte. */
const SPRINT_SLUG = /^[a-z0-9][a-z0-9-]*$/;
/** Une rétro sur plus de sprints que cela n'est pas une demande : la méthode lit tous les comptes rendus. */
const MAX_SPRINTS = 50;

const refuse = (status: 400 | 404 | 502, error: string): RetroRequestResponse => ({
  status,
  body: { ok: false, error },
});

/** Les slugs du corps, sans doublon, ou le message du refus. */
function sprintsOf(
  value: unknown,
): { ok: true; sprints: string[] } | { ok: false; message: string } {
  if (!Array.isArray(value) || value.length === 0)
    return { ok: false, message: 'sprints manquants : une liste de slugs est attendue' };
  if (value.length > MAX_SPRINTS)
    return { ok: false, message: `trop de sprints : ${MAX_SPRINTS} au plus` };
  const sprints: string[] = [];
  for (const slug of value) {
    const check = validateIdentifier(typeof slug === 'string' ? slug : null);
    if (!check.ok || !SPRINT_SLUG.test(check.id)) {
      return {
        ok: false,
        message: 'slug de sprint invalide : minuscules, chiffres et tirets seulement',
      };
    }
    if (!sprints.includes(check.id)) sprints.push(check.id);
  }
  return { ok: true, sprints };
}

/** Contrôle le corps `{ projet, sprints }`, lance la commande de la méthode, rend sa réponse. */
export async function requestRetroThroughEzk(
  body: unknown,
  deps: RetroRequestWriterDeps,
): Promise<RetroRequestResponse> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return refuse(400, 'corps invalide : un objet { projet, sprints } est attendu');
  }
  const { projet, sprints: asked } = body as Record<string, unknown>;
  if (typeof projet !== 'string' || projet === '') return refuse(400, 'projet manquant');
  const sprints = sprintsOf(asked);
  if (!sprints.ok) return refuse(400, sprints.message);
  const project = deps.projects().find((p) => p.name === projet);
  if (!project) return refuse(404, `projet inconnu : ${projet}`);

  const slugs = sprints.sprints;
  const result = await deps.run([
    '--root',
    project.root,
    'retro',
    'note',
    `Rétro demandée : ${slugs.join(', ')}`,
    '--type',
    'demande',
    ...slugs,
  ]);
  if (result.code === 0) {
    deps.onWritten(project.root);
    // La méthode imprime le chemin de la note, hors du projet : l'écran n'a besoin que de son nom.
    const note = result.stdout.trim().split('\n').pop()?.split('/').pop() ?? '';
    return { status: 200, body: { ok: true, sprints: slugs, note } };
  }
  const message = methodMessage(result.stderr);
  if (result.code === 1) return refuse(400, message || 'refusé par la méthode');
  return refuse(502, `ezk a échoué (code ${result.code})${message ? ` : ${message}` : ''}`);
}
