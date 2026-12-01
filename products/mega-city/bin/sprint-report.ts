#!/usr/bin/env node
/**
 * sprint:report — collecte le rapport de sprint (durée + tokens + KPI scrum, fiche
 * 20260826082120062) et l'écrit sous docs/sprints/<AAAA-MM-JJ>-sprint-<slug>.{md,json}.
 * Lecture seule sur journal/transcripts/git ; écrit uniquement le rapport.
 *
 *   pnpm --dir products/mega-city sprint:report <slug>
 *     [--repo-root <path>] [--project-root <path>] [--product <name>] [--out <dir>]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GitGhRepoSource } from '../src/sprint-metrics/adapters/repoSource.js';
import { SupervisionJournalSource } from '../src/sprint-metrics/adapters/journalSource.js';
import { ClaudeCodeTranscriptSource } from '../src/sprint-metrics/adapters/transcriptSource.js';
import { collectSprintReport } from '../src/sprint-metrics/collect.js';
import { reviewMode } from '../src/sprint-metrics/domain/tokens.js';
import { renderSprintReportMarkdown } from '../src/sprint-metrics/domain/render.js';
import { findGitRoot } from '../src/core/ezk-cli.js';
import { githubCapabilities } from '../src/loaders/project-config.js';

// Le projet visé : --root (ou --repo-root/--project-root) > le dépôt git du dossier courant
// (fiche 20261013073300256). Le défaut est le dépôt où l'on est (INIT_CWD, posé par le routeur),
// jamais l'emplacement du script : depuis un projet hôte, le rapport vise l'hôte, pas vectorz.
const invokedFrom = process.env.INIT_CWD ?? process.cwd();
const repoRootDefault = findGitRoot(invokedFrom, existsSync) ?? invokedFrom;

function usage(): never {
  console.error(`usage: sprint:report <slug> [options]

Options:
  --repo-root <path>     Racine git (fiches features/done + PR) — défaut : racine du repo
  --project-root <path>  Racine produit (.supervision/ + transcripts) — défaut : products/mega-city
  --product <name>       Nom du produit dans le rapport (défaut : mega-city)
  --sprint-md <path>     SPRINT.md dont lire le lot scellé (défaut : <repo-root>/SPRINT.md s'il existe)
  --allow-undated        Rapport non daté si aucun gate de supervision (lot seulement) au lieu d'échouer
  --opened-at <iso>      Heure d'ouverture du sprint (notée par sprint start) : borne la durée sans supervision
  --numero <n>          Numéro continu du sprint depuis le début du projet (écrit dans l'en-tête)
  --objective <texte>    But complet du sprint (écrit dans l'en-tête)
  --branch <nom>         Branche sur laquelle le sprint est clos (écrite dans l'en-tête)
  --abandon <raison>     Raison d'abandon : ajoute la section « Abandon » (sprint clos par close --abandon)
  --out <dir>            Dossier de sortie (défaut : <repo-root>/docs/sprints)
`);
  process.exit(2);
}

function main(): void {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv[0] === '--help' || argv[0] === '-h') usage();
  const slug = argv[0];
  // Le slug entre dans un nom de fichier (`<day>-sprint-<slug>.json`) : le contraindre
  // à un jeu sûr évite qu'un `../` écrive hors de docs/sprints/ (même garde que les
  // gate_id dans supervision/runtime.ts).
  if (!/^[A-Za-z0-9._-]+$/.test(slug)) {
    console.error(`slug invalide : "${slug}" (attendu : lettres, chiffres, ., _, -)`);
    usage();
  }
  let repoRoot = repoRootDefault;
  let projectRoot = repoRootDefault;
  let product = 'mega-city';
  let out: string | undefined;
  let sprintMdPath: string | undefined;
  let allowUndated = false;
  let openedAt: string | undefined;
  let numero: number | undefined;
  let but: string | undefined;
  let branche: string | undefined;
  let abandon: string | undefined;

  for (let i = 1; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--root') {
      // Raccourci projet hôte : pose la racine du dépôt ET du projet (supervision) d'un coup,
      // comme `close` passe --repo-root et --project-root à la même valeur (fiche 20261013073300256).
      const d = resolve(argv[++i]);
      repoRoot = d;
      projectRoot = d;
    } else if (a === '--repo-root') repoRoot = resolve(argv[++i]);
    else if (a === '--project-root') projectRoot = resolve(argv[++i]);
    else if (a === '--product') product = argv[++i];
    else if (a === '--sprint-md') sprintMdPath = resolve(argv[++i]);
    else if (a === '--allow-undated') allowUndated = true;
    else if (a === '--opened-at') openedAt = argv[++i];
    else if (a === '--numero') {
      numero = Number(argv[++i]);
      if (!Number.isInteger(numero) || numero < 1) {
        console.error(`--numero invalide : attendu un entier ≥ 1`);
        usage();
      }
    } else if (a === '--objective') but = argv[++i];
    else if (a === '--branch') branche = argv[++i];
    else if (a === '--abandon') abandon = argv[++i];
    else if (a === '--out') out = resolve(argv[++i]);
    else {
      console.error(`option inconnue : ${a}`);
      usage();
    }
  }

  // Le lot scellé vient de SPRINT.md (ADR-0068). Défaut : <repo-root>/SPRINT.md s'il existe. Absent → lot vide.
  const sprintMdDefault = join(repoRoot, 'SPRINT.md');
  const resolvedSprintMd = sprintMdPath ?? (existsSync(sprintMdDefault) ? sprintMdDefault : undefined);
  const sprintMd = resolvedSprintMd && existsSync(resolvedSprintMd) ? readFileSync(resolvedSprintMd, 'utf8') : undefined;

  // Mode de revue DÉDUIT de la config du projet (fiche 20261017110956989) : `pr` coupé = tout-local.
  const mode = reviewMode(githubCapabilities(repoRoot));

  const report = collectSprintReport(
    { projectRoot, repoRoot, slug, product, sprintMd, allowUndated, openedAt, reviewMode: mode, numero, but, branche, abandon },
    {
      journal: new SupervisionJournalSource(),
      transcript: new ClaudeCodeTranscriptSource(),
      repo: new GitGhRepoSource(),
    },
  );

  const md = renderSprintReportMarkdown(report);
  const json = `${JSON.stringify(report, null, 2)}\n`;
  const day = report.generatedAt.slice(0, 10);
  const outDir = out ?? join(repoRoot, 'docs', 'sprints');
  mkdirSync(outDir, { recursive: true });
  const base = `${day}-sprint-${slug}`;
  writeFileSync(join(outDir, `${base}.json`), json, 'utf8');
  writeFileSync(join(outDir, `${base}.md`), md, 'utf8');
  console.log(`Rapport de sprint → ${join(outDir, base)}.{md,json}`);
}

main();
