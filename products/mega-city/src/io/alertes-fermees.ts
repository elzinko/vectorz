/**
 * alertes-fermees (bord) — lire et écrire le fichier des alertes fermées (fiche 20261126170000113).
 *
 * Le fichier vit dans `<git-common-dir>/ezk/alertes-fermees.json` : local au projet, partagé par ses
 * worktrees, et hors de l'arbre suivi par git. Une fermeture est une préférence du PO sur son poste,
 * pas un fait du projet : elle ne se committe jamais et ne se pousse jamais. Même précédent que la
 * note de handoff et le carnet de tests (`<git-common-dir>/ezk/…`).
 */
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  EMPTY_FERMEES,
  type Fermee,
  type FermeesFile,
  parseFermees,
  serializeFermees,
  withClosed,
  withoutClosed,
} from '../core/alertes-fermees.js';
import { alertKey } from '../core/now-contract.js';

export class FermeesError extends Error {}

const FILE_NAME = 'alertes-fermees.json';

/** Le fichier des fermetures du projet ; null si `root` n'est pas un dépôt git. */
export function fermeesPath(root: string): string | null {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return join(common, 'ezk', FILE_NAME);
  } catch {
    return null;
  }
}

export type FermeesRead = { ok: true; file: FermeesFile } | { ok: false; reason: string };

/** Lit les fermetures. Pas de fichier = rien de fermé ; un fichier illisible est dit, jamais ignoré. */
export function readFermees(root: string): FermeesRead {
  const path = fermeesPath(root);
  if (path === null || !existsSync(path)) return { ok: true, file: EMPTY_FERMEES };
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (error) {
    return { ok: false, reason: `lecture impossible : ${(error as Error).message}` };
  }
  const parsed = parseFermees(text);
  return parsed.ok ? parsed : { ok: false, reason: parsed.reason };
}

/** Les clés des alertes fermées, ou la raison pour laquelle le fichier n'a pas pu être lu. */
export function closedKeys(root: string): { keys: Set<string> } | { illisible: string } {
  const read = readFermees(root);
  if (!read.ok) return { illisible: `${fermeesPath(root) ?? FILE_NAME} (${read.reason})` };
  return { keys: new Set(read.file.fermees.map((f) => alertKey(f.type, f.id))) };
}

const LOCK_RETRY_MS = 25;
const LOCK_TRIES = 400; // 10 s au plus
/** Un verrou plus vieux que cela est celui d'un processus mort : on le reprend. */
const LOCK_STALE_MS = 15_000;

const sleep = (ms: number): void => {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
};

/**
 * Exécute `action` seul : un fichier `.lock` créé en exclusivité sérialise les processus (deux
 * `ezk now close` lancés ensemble ne se perdent pas). Un verrou périmé est repris ; au-delà de
 * quelques secondes d'attente, la fermeture est refusée au lieu de bloquer.
 */
function withLock<T>(path: string, action: () => T): T {
  const lock = `${path}.lock`;
  mkdirSync(join(path, '..'), { recursive: true });
  for (let attempt = 0; attempt < LOCK_TRIES; attempt++) {
    try {
      closeSync(openSync(lock, 'wx'));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      try {
        if (Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS) rmSync(lock, { force: true });
      } catch {
        // le verrou vient d'être libéré : on retente
      }
      sleep(LOCK_RETRY_MS);
      continue;
    }
    try {
      return action();
    } finally {
      rmSync(lock, { force: true });
    }
  }
  throw new FermeesError(`le fichier des alertes fermées est occupé (verrou ${lock}) : réessaie`);
}

function update(root: string, change: (file: FermeesFile) => FermeesFile): void {
  const path = fermeesPath(root);
  if (path === null) throw new FermeesError(`${root} n'est pas un dépôt git : le fichier des alertes fermées vit dans son dossier git commun`);
  withLock(path, () => {
    const read = readFermees(root);
    if (!read.ok) throw new FermeesError(`le fichier des alertes fermées est illisible (${read.reason}) : ${path}`);
    const next = change(read.file);
    if (next === read.file) return;
    const tmp = `${path}.${process.pid}.tmp`;
    writeFileSync(tmp, serializeFermees(next));
    renameSync(tmp, path);
  });
}

/** Range l'alerte dans `fermees[]`. Déjà fermée : rien ne change. */
export const closeAlert = (root: string, entry: Fermee): void => update(root, (file) => withClosed(file, entry));

/** Retire l'alerte de `fermees[]` : elle reparaît au prochain `ezk now --json` si elle existe encore. */
export const reopenAlert = (root: string, type: string, id: string): void =>
  update(root, (file) => withoutClosed(file, type, id));
