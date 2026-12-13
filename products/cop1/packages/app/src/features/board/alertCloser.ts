/**
 * alertCloser — ferme une alerte de la cloche PAR LA MÉTHODE (fiche 20261126170000113).
 *
 * Mission control n'écrit jamais le fichier des alertes fermées : il lance
 * `ezk --root <projet> now close <type> <id>` (ADR-086 : seules les commandes `ezk` écrivent dans un
 * projet). Le dossier du projet vient du registre, par son nom ; le type est une liste fermée ;
 * l'identifiant passe par `validateIdentifier` AVANT toute commande, et un identifiant refusé ne lance
 * rien. Sans shell : une liste d'arguments. La méthode ne committe ni ne pousse jamais.
 */
import type { BoardProjectInput } from './boardProvider.js';
import type { EzkExecRunner } from './ezkExec.js';
import { validateIdentifier } from './ezkIdentifier.js';
import { type VerdictResponse, methodMessage } from './verdictWriter.js';

export interface AlertCloserDeps {
  /** Les projets du registre (`name` = id du projet, `root` = sa racine). */
  projects: () => BoardProjectInput[];
  run: EzkExecRunner;
  /** Appelé après une fermeture réussie : le daemon relit les alertes de ce projet. */
  onWritten: (root: string) => void;
}

/** Les types d'alerte que publie `ezk now --json` (contrat now-show/v1). */
const ALERT_TYPES = [
  'fiche-bloquee',
  'idee-a-groomer',
  'proposition-retro',
  'question-session',
  'version-a-poser',
  'sprint-sans-retro',
  'promesse-ratee',
  'promesse-a-juger',
] as const;

/** Les types dont l'identifiant est `<capture>#<rang>` : une proposition de rétro, ou sa promesse (fiche 20261212140709423). */
const CAPTURE_RANK_TYPES: readonly string[] = [
  'proposition-retro',
  'promesse-ratee',
  'promesse-a-juger',
];

/** Le rang d'une proposition de rétro dans sa capture. */
const RANK = /^\d{1,4}$/;

const refuse = (status: 400 | 404 | 502, error: string): VerdictResponse => ({
  status,
  body: { ok: false, error },
});

/**
 * L'identifiant d'une alerte, vérifié. Celui d'une proposition de rétro, ou d'une promesse, est
 * `<capture>#<rang>` : le chemin de la capture passe par `validateIdentifier`, le rang est un petit nombre.
 * Tout autre type a un identifiant que `validateIdentifier` accepte tel quel.
 */
function checkAlertId(type: string, id: string): string | null {
  if (!CAPTURE_RANK_TYPES.includes(type)) {
    const check = validateIdentifier(id);
    return check.ok ? null : check.message;
  }
  const at = id.lastIndexOf('#');
  const file = validateIdentifier(at < 0 ? null : id.slice(0, at));
  return file.ok && RANK.test(id.slice(at + 1))
    ? null
    : 'Identifiant refusé : <capture>#<rang> attendu pour une proposition de rétro ou sa promesse.';
}

/** Contrôle le corps `{ projet, type, id }`, lance la commande de la méthode, rend sa réponse. */
export async function closeAlertThroughEzk(
  body: unknown,
  deps: AlertCloserDeps,
): Promise<VerdictResponse> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return refuse(400, 'corps invalide : un objet { projet, type, id } est attendu');
  }
  const { projet, type, id } = body as Record<string, unknown>;
  if (typeof projet !== 'string' || projet === '') return refuse(400, 'projet manquant');
  if (typeof type !== 'string' || !(ALERT_TYPES as readonly string[]).includes(type)) {
    return refuse(400, `type d’alerte invalide : ${ALERT_TYPES.join(', ')}`);
  }
  if (typeof id !== 'string') return refuse(400, 'identifiant manquant');
  const idProblem = checkAlertId(type, id);
  if (idProblem !== null) return refuse(400, idProblem);
  const project = deps.projects().find((p) => p.name === projet);
  if (!project) return refuse(404, `projet inconnu : ${projet}`);

  const result = await deps.run(['--root', project.root, 'now', 'close', type, id]);
  const message = methodMessage(result.stderr);
  if (result.code === 0) {
    deps.onWritten(project.root);
    return { status: 200, body: { ok: true, type, id } };
  }
  if (result.code === 1) return refuse(400, message || 'refusé par la méthode');
  return refuse(502, `ezk a échoué (code ${result.code})${message ? ` : ${message}` : ''}`);
}
