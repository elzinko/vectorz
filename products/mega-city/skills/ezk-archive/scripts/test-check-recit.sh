#!/usr/bin/env bash
# DoD exécutable de la fiche 20261114131614243 — le portier signale un récit de session NEUF sans
# en-tête structuré (point 5), et laisse passer les anciens récits sans erreur.
#
# Ce que ces cas verrouillent :
#   R1  sans récit neuf, le point 5 est CLEAN et le verdict reste CLEAN ;
#   R2  un récit neuf (non suivi) sans en-tête est nommé, le verdict est DIRTY, le point 5 y figure ;
#   R3  le même récit avec son en-tête passe ;
#   R4  un ancien récit sans en-tête, déjà sur la base, passe sans erreur ;
#   R5  un récit commité sur la branche (absent de la base) sans en-tête est signalé ;
#   R6  le README et les copies de handoff durables ne sont pas des récits.
set -euo pipefail

CHECK="$(cd "$(dirname "$0")" && pwd)/check.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FAIL=0
ok() { if eval "$2"; then echo "  ok — $1"; else echo "  ÉCHEC — $1"; FAIL=1; fi; }

cd "$TMP"
git init -q -b main repo && cd repo
git config user.email test@test && git config user.name test
git config commit.gpgsign false
mkdir -p features docs/sessions
echo '# Backlog' > features/README.md
printf 'fiches: 7\n\n# Ancien récit, sans en-tête\n' > docs/sessions/2026-10-01-ancien.md
echo '# Récits' > docs/sessions/README.md
git add . && git commit -qm "base"

gate() { bash "$CHECK" --gate --shipped none --worked none; }

echo "R1 — aucun récit neuf :"
OUT="$(gate)"
ok "P5_RECIT: CLEAN new=0"                       "echo \"\$OUT\" | grep -qx 'P5_RECIT: CLEAN new=0 sans_entete=0'"
ok "VERDICT: CLEAN (l'ancien récit sans en-tête passe)" "echo \"\$OUT\" | grep -qx 'VERDICT: CLEAN'"

echo "R2 — un récit neuf sans en-tête est signalé :"
printf '# Récit neuf\n\nSans bloc.\n' > docs/sessions/2026-11-15-neuf.md
OUT="$(gate)"
ok "P5_RECIT: DIRTY new=1 sans_entete=1"         "echo \"\$OUT\" | grep -qx 'P5_RECIT: DIRTY new=1 sans_entete=1'"
ok "le point 5 figure au verdict"                "echo \"\$OUT\" | grep -E '^VERDICT: DIRTY points=' | grep -q '5'"
ok "le fait nomme le récit"                      "echo \"\$OUT\" | grep -q '^\[P5\] recit sans en-tete : docs/sessions/2026-11-15-neuf.md'"
ok "exit 0 quand même (le verdict passe par stdout)" "bash \"\$CHECK\" --gate --shipped none --worked none >/dev/null"

echo "R3 — le même récit avec son en-tête passe :"
printf -- '---\nfiches:\nbranche: feat/x\ndebut: 2026-11-14\nfin: 2026-11-15\nsprints: [1]\ncomptesRendus: []\n---\n# Récit neuf\n' > docs/sessions/2026-11-15-neuf.md
OUT="$(gate)"
ok "P5_RECIT: CLEAN new=1 sans_entete=0"         "echo \"\$OUT\" | grep -qx 'P5_RECIT: CLEAN new=1 sans_entete=0'"
ok "aucun fait [P5]"                             "! echo \"\$OUT\" | grep -q '^\[P5\]'"

echo "R6 — README et copies de handoff durables ne sont pas des récits :"
printf '# autre README\n' > docs/sessions/README.md
printf 'corps du handoff\n' > docs/sessions/2026-11-15-handoff-101010-copie.md
OUT="$(gate)"
ok "ni le README ni le handoff ne sont comptés"  "echo \"\$OUT\" | grep -qx 'P5_RECIT: CLEAN new=1 sans_entete=0'"
git checkout -q docs/sessions/README.md && rm docs/sessions/2026-11-15-handoff-101010-copie.md

echo "R5 — un récit commité sur la branche, absent de la base, sans en-tête :"
rm docs/sessions/2026-11-15-neuf.md
git switch -q -c feat/sess
printf '# Récit commité\n' > docs/sessions/2026-11-16-commite.md
git add docs/sessions && git commit -qm "recit sans en-tete"
OUT="$(gate)"
ok "signalé, nommé"                              "echo \"\$OUT\" | grep -q '^\[P5\] recit sans en-tete : docs/sessions/2026-11-16-commite.md'"
ok "le point 5 figure au verdict"                "echo \"\$OUT\" | grep -E '^VERDICT: DIRTY points=' | grep -q '5'"
git switch -q main

echo "R4 — l'ancien récit sans en-tête, sur la base, passe :"
OUT="$(gate)"
ok "P5_RECIT: CLEAN new=0"                       "echo \"\$OUT\" | grep -qx 'P5_RECIT: CLEAN new=0 sans_entete=0'"

echo
if [ "$FAIL" = 0 ]; then echo "test-check-recit: TOUT VERT"; else echo "test-check-recit: ÉCHECS"; exit 1; fi
