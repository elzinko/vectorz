#!/usr/bin/env tsx
/**
 * ezk now close | reopen — ferme ou rouvre une alerte de la cloche (fiche 20261126170000113).
 *
 *   ezk now close  <type> <id> [--root <projet>]
 *   ezk now reopen <type> <id> [--root <projet>]
 *
 * Le détail est dans `src/io/now-close.ts`. Écrit seulement le fichier local des alertes fermées
 * (`<git-common-dir>/ezk/alertes-fermees.json`) ; ne committe ni ne pousse jamais.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runNowClose } from '../src/io/now-close.js';
import { projectRootOrExit } from '../src/io/project-root.js';

const ownRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const [verb, ...userArgs] = process.argv.slice(2);
if (verb !== 'close' && verb !== 'reopen') {
  console.error('usage : ezk now close|reopen <type> <id> [--root <projet>]');
  process.exitCode = 2;
} else {
  const { root, rest } = projectRootOrExit(ownRoot, userArgs);
  const outcome = runNowClose(verb, root, rest);
  (outcome.code === 0 ? console.log : console.error)(outcome.message);
  process.exitCode = outcome.code;
}
