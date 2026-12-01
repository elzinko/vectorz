#!/usr/bin/env bash
# test-check-fiches.sh — DoD de la bascule BLOQUANTE du validateur de statut
# (fiche 652, étape 3 de l'ADR-0040).
#
# En clair : `fiches:check --strict` doit ÉCHOUER (exit 1) sur une fiche hors-schéma
# (statut inconnu), rester VERT (exit 0) sur un corpus conforme, et le VRAI repo doit
# être à 0 anomalie (la gate réelle branchée dans test-scripts.sh / CI).
#
# Le sabotage tourne sur un dossier JETABLE via `--root`, jamais sur le vrai backlog.
set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
MC="$(cd "$HERE/.." && pwd)"
FAIL=0
fail() { echo "  ✗ $1"; FAIL=1; }
ok()   { echo "  ✓ $1"; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# Lance le validateur en mode strict sur une racine donnée ; renvoie son code de sortie.
strict_root() { ( cd "$MC" && pnpm -s exec tsx bin/check-fiches.ts --strict --root "$1" >/dev/null 2>&1 ); }

mk_fiche() {  # $1=racine  $2=statut
  mkdir -p "$1/features"
  cat > "$1/features/20260101000000000_fixture.md" <<EOF
---
id: "20260101000000000"
title: "fixture jetable"
type: feature
priority: P2
status: $2
---
# fixture
EOF
}

echo "=== Cas 1 — fiche hors-schéma (statut inconnu) : --strict ÉCHOUE (exit 1) ==="
mk_fiche "$WORK/bad" "pas-un-statut"
if strict_root "$WORK/bad"; then
  fail "--strict a accepté une fiche au statut hors-enum (devrait bloquer)"
else
  ok "--strict bloque (exit 1) sur un statut hors-enum"
fi

echo "=== Cas 2 — corpus conforme : --strict reste VERT (exit 0) ==="
mk_fiche "$WORK/good" "idea"
if strict_root "$WORK/good"; then
  ok "--strict passe (exit 0) sur un corpus conforme"
else
  fail "--strict a bloqué un corpus pourtant conforme"
fi

echo "=== Cas 2a — fiche livrée : les « Critères d'acceptation » sont exigés, le fichier est nommé ==="
mk_fiche "$WORK/shipped-bad" "shipped"
SHIPPED_BAD_OUT="$( cd "$MC" && pnpm -s exec tsx bin/check-fiches.ts --strict --root "$WORK/shipped-bad" 2>&1 )"
if strict_root "$WORK/shipped-bad"; then
  fail "--strict a accepté une fiche livrée sans « Critères d'acceptation »"
elif grep -q "20260101000000000_fixture.md" <<<"$SHIPPED_BAD_OUT"; then
  ok "--strict bloque une fiche livrée sans critères et nomme le fichier"
else
  fail "--strict a bloqué mais sans nommer le fichier"
fi
mk_fiche "$WORK/shipped-good" "shipped"
printf "\n## Critères d'acceptation\n\n- [x] prouvé\n" >> "$WORK/shipped-good/features/20260101000000000_fixture.md"
if strict_root "$WORK/shipped-good"; then
  ok "--strict passe une fiche livrée qui a sa section"
else
  fail "--strict a bloqué une fiche livrée pourtant conforme"
fi
mkdir -p "$WORK/pr-bad/features/pr-local"
printf "# Rendu sans critères\n" > "$WORK/pr-bad/features/pr-local/20260101000000000_fixture.md"
if strict_root "$WORK/pr-bad"; then
  fail "--strict a accepté un corps de PR local sans « Critères d'acceptation »"
else
  ok "--strict bloque un corps de PR local sans critères"
fi

echo "=== Cas 2b — une déclaration d'objectif (features/milestones/) n'est pas lue comme une fiche ==="
# ADR-0088 §7 : `features/milestones/<slug>.md` n'a ni id ni statut. Un slug qui commence par des
# chiffres (`2027-cap`) ressemble à un nom de fiche : seul le fait de ne pas descendre dans le
# sous-dossier le protège. Le statut hors liste (`not-a-status`) ferait échouer --strict si le
# loader descendait dans le sous-dossier : le cas échoue donc sur une régression de récursion.
mk_fiche "$WORK/milestones" "idea"
mkdir -p "$WORK/milestones/features/milestones"
printf -- '---\nid: "2027"\nmilestone: 2027-cap\nnom: Le cap 2027\nstatus: not-a-status\n---\n' > "$WORK/milestones/features/milestones/2027-cap.md"
if strict_root "$WORK/milestones"; then
  ok "--strict ignore features/milestones/ (exit 0)"
else
  fail "--strict a lu une déclaration d'objectif comme une fiche"
fi

echo "=== Cas 3 — VRAI repo : --strict est VERT (0 anomalie mesurée, gate réelle) ==="
if ( cd "$MC" && pnpm -s exec tsx bin/check-fiches.ts --strict >/dev/null 2>&1 ); then
  ok "le backlog réel passe --strict (0 anomalie) — la gate peut rester bloquante"
else
  fail "le backlog réel échoue --strict : une fiche est hors-schéma, à corriger AVANT la bascule"
fi

if (( FAIL )); then
  echo "❌ test-check-fiches — ÉCHEC"
  exit 1
fi
echo "✅ test-check-fiches — TOUT VERT"
