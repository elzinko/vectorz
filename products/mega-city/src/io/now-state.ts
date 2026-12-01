/**
 * now-state — le bord qui lit l'état du dépôt pour la boussole (`ezk now`, fiche 20261010091118580)
 * et pour son contrat JSON (`ezk now --json`, fiche 20261114131612944). Lecture seule.
 *
 * Les traces lues : le journal de sprint de la branche (stories ouvertes) et la tête du plan. Le
 * cœur pur (`core/now.ts`) décide des suites ; ce bord ne fait que lire.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type PlanCard, crossBacklogHead } from '../backlog/plan-head.js';
import { parsePlanOrder } from '../backlog/plan-order.js';
import { applyVersionScope, versionScope } from '../backlog/version-scope.js';
import { buildVersions } from '../backlog/versions.js';
import type { NowState } from '../core/now.js';
import { type Fiche, loadFiches } from '../loaders/fiches.js';
import { localTags } from './git-tags.js';

/** Une commande git en lecture, dans `repo`. `null` hors dépôt git, ou si git manque. */
function gitRead(repo: string, args: readonly string[]): string | null {
  try {
    return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

/**
 * Le journal de sprint de la branche courante : `<git-common-dir>/ezk/sprints/<branche>.md`. Même
 * règle de nommage que `skills/ezk-sprint/scripts/sprint.sh`, qui l'écrit (fiche 20261004181110201) :
 * le « / » d'une branche devient un sous-dossier, HEAD détaché se range sous `_detached`.
 */
export function sprintJournalPath(repo: string): string | null {
  const common = gitRead(repo, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  if (!common) return null;
  const branch = gitRead(repo, ['branch', '--show-current']) || '_detached';
  return join(common, 'ezk', 'sprints', `${branchKey(branch)}.md`);
}

/**
 * Le nom de fichier d'une branche, OCTET par octet comme le `sed` sous `LC_ALL=C` de `sprint.sh` :
 * un caractère accentué fait deux octets, donc deux tirets. Un remplacement par caractère chercherait
 * un autre fichier que celui que `sprint.sh` a écrit.
 */
function branchKey(branch: string): string {
  return Array.from(Buffer.from(branch, 'utf8'), (byte) => {
    const char = String.fromCharCode(byte);
    return /[A-Za-z0-9._/-]/.test(char) ? char : '-';
  }).join('');
}

/** Le fichier de sprint à lire : le journal de la branche, sinon le `SPRINT.md` d'avant la bascule. */
function sprintFile(repo: string): string | null {
  const journal = sprintJournalPath(repo);
  if (journal && existsSync(journal)) return journal;
  const legacy = join(repo, 'SPRINT.md');
  return existsSync(legacy) ? legacy : null;
}

/**
 * Stories encore ouvertes du sprint en cours : les lignes `- [ ] <id> — …`. Un sprint clos
 * (`Statut: clos` dans l'en-tête, même test que `sprint.sh`) n'en a aucune, même abandonné avec des
 * cases restées vides.
 */
function openSprintIds(repo: string): string[] {
  const file = sprintFile(repo);
  if (!file) return [];
  const lines = readFileSync(file, 'utf8').split('\n');
  if (lines.slice(0, 5).some((line) => /Statut:\s*clos/.test(line))) return [];
  const ids: string[] = [];
  for (const line of lines) {
    const m = line.match(/^\s*-\s*\[\s\]\s*`?([0-9]{4,17})`?\b/);
    if (m) ids.push(m[1]);
  }
  return ids;
}

/** La tête du plan, via les mêmes briques pures que `plan:head` (périmètre de version ADR-0070). */
function planHead(repo: string): { headReady: string | null; blockedAhead: string[] } {
  const planPath = join(repo, 'features/PLAN.md');
  if (!existsSync(planPath)) return { headReady: null, blockedAhead: [] };
  const planIds = parsePlanOrder(readFileSync(planPath, 'utf8'));
  const allFiches = loadFiches(repo);
  const scope = versionScope(buildVersions(allFiches, localTags(repo)), { allVersions: false });
  const { kept, deferred } = applyVersionScope(allFiches, scope);
  const deferredIds = new Set(deferred.map((f: Fiche) => f.id));
  const index = new Map<string, PlanCard>();
  // `crossBacklogHead` applique désormais l'éligibilité `blocked:` lui-même (fiche 20261013131632277,
  // même règle que `plan-lot`). La boussole lui passe TOUTES les fiches avec leur drapeau et ne
  // filtre plus elle-même : une fiche prête mais bloquée n'est jamais proposée comme tête.
  for (const f of kept)
    index.set(f.id, { id: f.id, product: f.product, type: f.type, status: f.status, blocked: f.blocked ?? '' });
  const { head, blockedAhead } = crossBacklogHead(
    planIds.filter((id) => !deferredIds.has(id)),
    index,
  );
  return { headReady: head?.id ?? null, blockedAhead: blockedAhead.map((c) => c.id) };
}

/** L'état du dépôt que lit la boussole. */
export function nowState(repo: string): NowState {
  const { headReady, blockedAhead } = planHead(repo);
  return { sprintOpenIds: openSprintIds(repo), headReady, blockedAhead };
}
