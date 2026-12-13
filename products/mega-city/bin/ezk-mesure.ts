#!/usr/bin/env tsx
/**
 * ezk mesure — le mesureur de la méthode (fiche 20261212140709101, ADR-091).
 *
 *   ezk mesure run <metrique> [--depuis AAAA-MM-JJ] [--jusqu-a AAAA-MM-JJ] [--json] [--root <projet>]
 *   ezk mesure check [--write] [--contexte <mot>] [--out <dossier>] [--compte-rendu <fichier.json>] [--root <projet>]
 *   ezk mesure show [--json] [--root <projet>]
 *
 * Le catalogue est celui de la méthode (`metrics/`) ; la source lue est le dépôt du projet visé :
 * `--root`, sinon `EZK_ROOT`, sinon la racine git du dossier courant.
 *
 * Bord I/O mince : il résout le projet visé, puis passe la main à `src/io/mesure-command.ts`.
 */
import { resolve } from 'node:path';
import { runMesure } from '../src/io/mesure-command.js';
import { projectRootOrExit } from '../src/io/project-root.js';
import { gitFacts } from '../src/loaders/project-rules.js';

const here = process.env.INIT_CWD || process.cwd();
const { root, rest } = projectRootOrExit(gitFacts(here).toplevel ?? resolve(here), undefined, { announce: false });
const [verb = '', ...args] = rest;

// exitCode plutôt que exit() : la sortie, si elle passe par un tube, finit de s'écrire avant l'arrêt.
process.exitCode = runMesure({
  verb,
  args,
  root,
  out: (text) => process.stdout.write(text),
  err: (text) => process.stderr.write(text),
});
