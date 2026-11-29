#!/usr/bin/env bash
# Lance tous les DoD exécutables en bash du repo (`pnpm test:scripts`).
#
# Ils existaient déjà mais se lançaient à la main, donc rien ne garantissait qu'ils
# soient encore verts (`rules/development/use-project-scripts.md`). Les tests TypeScript
# restent sous `pnpm test` (vitest) : ce runner ne couvre que les scripts shell.
set -uo pipefail

# HERMÉTICITÉ — on neutralise la config git de la MACHINE avant de lancer les suites.
# Sans ça, un test qui dépend d'un réglage local (le cas vécu : `init.defaultBranch`, à
# « main » sur le poste du dev mais « master » sur les runners GitHub) passe en local et
# ne casse qu'en CI. Chaque fixture pose déjà sa propre identité git en LOCAL, donc rien
# ici ne dépend d'une config utilisateur : le défaut doit se voir dès la machine du dev.
export GIT_CONFIG_GLOBAL=/dev/null
export GIT_CONFIG_SYSTEM=/dev/null

# Même règle pour le routeur `ezk`. Lancée par `ezk release`, la suite hérite d'EZK_ROOT, qui
# vise le vrai dépôt. Les suites qui appellent `ezk` sur un dépôt jetable visaient alors le
# vrai, et deux d'entre elles échouaient (cas vécu le 2026-11-24, gate de v0.23.0).
unset EZK_ROOT EZK_ROOT_ANNOUNCED EZK_DELEGATED

MC="$(cd "$(dirname "$0")/.." && pwd)"
SUITES=(
  "skills/ezk-archive/scripts/test-check-branches.sh"    # fiche 0076 — classification des branches
  "skills/ezk-archive/scripts/test-check-gate.sh"        # fiche 0088 — contrat du gate
  "skills/ezk-archive/scripts/test-mainsync.sh"          # fiche 0088 — garde anti-faux-positif
  "skills/ezk-archive/scripts/test-handoff.sh"           # fiche 0088 — anneau FIFO du handoff, lieu commun hors worktree (fiche 20261003105820077)
  "skills/ezk-retro/scripts/test-note.sh"                # fiche 20261003105820077 — carnet de rétro hors de git
  "skills/ezk-archive/scripts/test-template-unicity.sh"  # fiche 0088 — gabarit non dupliqué
  "skills/ezk-archive/scripts/test-fastpath.sh"          # fiche 20260904091853948 — voie rapide, compte juste, fiches travaillées, durable
  "skills/ezk-archive/scripts/test-cleanup.sh"           # fiche 20260904091853948 — ménage : inventaire sûr, read-only
  "skills/ezk-archive/scripts/test-archive-commit.sh"    # fiche 20261005100026946 — la clôture committe et intègre son archive (ADR-0063)
  "skills/ezk-archive/scripts/test-archive-resume.sh"    # fiche 20261002155911264 — reprise d'un run interrompu (marqueur de progression, zéro doublon)
  "skills/ezk-archive/scripts/test-check-recit.sh"       # fiche 20261114131614243 — le portier signale un récit neuf sans en-tête (point 5)
  "bin/test-commit-doc-via-worktree.sh"                  # fiche 20261008072305169 — garde de confinement du helper partagé (ADR-0068, loi confinement-contract-at-boundary)
  "bin/test-run-bounded.sh"                              # fiche 20261016203544694 — plafond de temps portable : `close` increvable en worktree
  "bin/test-retro-reports.sh"                            # fiches 20261008072306360 puis 20261114131614801 — retro:reports liste les comptes rendus qu'aucune capture ne cite (ADR-0068)
  "skills/ezk-sprint/scripts/test-check-gate.sh"         # fiche 0090 — contrat du portier (= le dry-run de `start`, ADR-0054)
  "skills/ezk-sprint/scripts/test-slug.sh"              # fiche 20261115180226950 — le nom du compte rendu garde les lettres accentuées
  "skills/ezk-sprint/scripts/test-sprint-lifecycle.sh"   # fiche 20260930123438875 — start/close, check ≡ start --dry-run, la session reste à ezk-archive
  "bin/test-regen-backlog.sh"                            # ezk-backlog — régénération de l'index
  "bin/test-backlog-no-conflict.sh"                      # fiche 20261002231845120 — BACKLOG.md sort de git (ADR-0075), zéro conflit
  "bin/test-portfolio.sh"                                # fiche 20260922160651394 — portfolio.sh lit par le loader (fiche-rows)
  "bin/test-regen-recipes.sh"                            # ezk-chef — régénération du livre de recettes (fiche 20260824185422122)
  "bin/test-ezk-recipes-add.sh"                          # ezk recipes add — ajoute une recette du catalogue au projet (fiche 20261126170000114)
  "bin/test-ezk-recipes.sh"                              # ezk recipes — découverte lecture seule depuis un projet hôte (fiche 20261023120000001)
  "bin/test-ezk-recipes-show.sh"                         # ezk recipes show — une recette entière en données (fiche 20261114131616266)
  "bin/test-ezk-carto.sh"                                # ezk carto — le carnet de tests de bout en bout : arbre, journal, preuves, expiration (fiche 20261102182259416)
  "bin/test-ezk-chef-check-drift.sh"                     # ezk-chef check — garde-fou de dérive des recettes déclarées (fiche 20261028130229418)
  "bin/test-ezk-chef-extract.sh"                         # ezk-chef extract — fiche shippée → brouillon de recette (fiche 20260824122629794)
  "bin/test-ezk-help.sh"                                 # /ezk-help — index de commandes généré (fiche 20260816131704335)
  "bin/test-supervision-registry-add.sh"                 # fiche 20261004192802828 — registry-add dit où il écrit (ADR-0062)
  "skills/ezk-backlog/scripts/test-mint-id.sh"           # ezk-backlog — id horodaté (fiche 0180)
  "skills/ezk-backlog/scripts/test-layout-version.sh"    # ezk-backlog — Skema layout version
  "skills/ezk-backlog/scripts/test-apply-005.sh"         # fiche 20260823121712652 — migration 005 (retrait du champ ready:, dates préservées)
  "bin/test-check-links.sh"                              # fiche 0101 — sabotage du vérificateur de liens
  "bin/test-links-repo.sh"                               # fiche 0101 — liens réels du repo (mega-city + racine vectorz)
  "bin/test-check-adr-ids.sh"                            # sabotage du garde-fou de numérotation des ADR
  "bin/test-adr-ids-repo.sh"                             # numéros d'ADR réels du repo (aucune NOUVELLE collision)
  "bin/test-labo-cuisine.sh"                             # fiche 20260829123707100 — labo de cuisine (capture galères en session)
  "bin/test-journal-add.sh"                              # fiche 20260904091853974 — journal des difficultés (capture indépendante, un fichier par session)
  "bin/test-ezk-chef-suggest.sh"                          # ezk-chef suggest — détecter les candidats-recette d'un sprint (fiche 20260831075615809)
  "bin/test-pr-evidence.sh"                              # fiche 20260902224608715 — capture/render/decide avant-après (ADR-0045)
  "skills/ezk-pr/scripts/test-check-pr-body.sh"          # fiche 20260902224608715 — --changed-files (ADR-0045)
  "bin/test-check-fiches.sh"                             # fiche 652 — bascule bloquante du validateur de statut (--strict)
  "skills/ezk-pr/scripts/test-refresh-worktrees.sh"      # merge-local-first (ADR-0052) — prédicat de sûreté D4
  "skills/ezk-pr/scripts/test-ship-merge.sh"             # merge-local-first (ADR-0052) — ship local vs remote, refus du chemin fantôme
  "skills/ezk-pr/scripts/test-reconcile-worktree.sh"     # fiche 20261010114132970 — réconciliation worktree→main après ship local
  "skills/ezk-pr/scripts/test-ship-in-pr.sh"            # fiche 20261002114435782 — le ship voyage dans la PR (ADR-0049), garde du merge
  "skills/ezk-scout/scripts/test-find-only-guard.sh"     # fiche 20260910165637000 — ezk-scout ne modifie rien (HEAD, arbre, refs, worktree)
  "skills/ezk-scout/scripts/test-check-report.sh"        # fiche 20260910165637000 — forme du rapport de brouillons (comptes, bornes, garde)
  "skills/ezk-scout/scripts/test-demo-app.sh"            # fiche 20260910165637000 — défauts connus de l'app de démonstration
  "../../tools/launcher/test-dev-branch.sh"              # fiche 20260917162000501 — lanceur universel (projet-jouet : ports, arbres, arrêt ciblé)
  "../../scripts/test-cop1-dev.sh"                       # fiche 20261102124306840 — le lanceur de mission control refuse un port mal écrit
  "bin/test-flux-local-e2e.sh"                           # fiche 20261011091556212 — banc E2E jetable du flux local (github:false) : run report local + regen
)

FAILED=()
for s in "${SUITES[@]}"; do
  echo "═══ $s"
  if [[ ! -f "$MC/$s" ]]; then echo "  ⚠ absent — ignoré"; continue; fi
  if bash "$MC/$s" >/tmp/ezk-test-out.$$ 2>&1; then
    tail -1 /tmp/ezk-test-out.$$
  else
    cat /tmp/ezk-test-out.$$
    FAILED+=("$s")
  fi
  rm -f /tmp/ezk-test-out.$$
done

echo
if (( ${#FAILED[@]} == 0 )); then
  echo "✅ test:scripts — ${#SUITES[@]} suites, TOUT VERT"
else
  echo "❌ test:scripts — ${#FAILED[@]} suite(s) en échec :"
  printf '   %s\n' "${FAILED[@]}"
  exit 1
fi
