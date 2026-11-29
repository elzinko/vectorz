#!/usr/bin/env bash
# DoD exécutable — `retro:reports` liste les comptes rendus de sprint qu'aucune capture valide ne cite, ou ceux
# des sprints nommés (fiches 20261008072306360 puis 20261114131614801). La logique pure est prouvée dans
# src/__tests__/retro-sprints.test.ts ; ici on vérifie le bord réel (lit docs/captures/ + docs/sprints/ d'un projet).
set -uo pipefail

MC="$(cd "$(dirname "$0")/.." && pwd)"
TSX="$MC/node_modules/.bin/tsx"
ROOT="$(mktemp -d)"
trap 'rm -rf "$ROOT"' EXIT
FAIL=0
ok() { if ( set +o pipefail; eval "$2" ); then echo "  ok — $1"; else echo "  ÉCHEC — $1"; FAIL=1; fi; }

capture() { # <fichier> <date> <ligne sprints éventuelle>
  printf '%s\n' '---' 'type: retro' "date: $2" 'theme: "t"' 'scope: "s"' "$3" 'actions:' '  - proposition: "p"' '    kind: action' '    status: ⏳' '---' 'corps' > "$ROOT/docs/captures/$1"
}
run() { "$TSX" "$MC/bin/retro-reports.ts" --root "$ROOT" "$@"; }

mkdir -p "$ROOT/docs/captures" "$ROOT/docs/sprints"
: > "$ROOT/docs/sprints/2026-10-05-sprint-vieux.md"        # avant la capture non tracée → supposé relu
: > "$ROOT/docs/sprints/2026-10-08-sprint-session-un.md"   # cité par la capture tracée → sort de la liste
: > "$ROOT/docs/sprints/2026-10-08-sprint-session-deux.md" # même jour, jamais cité → listé
capture 2026-10-07-retro-socle.md 2026-10-07 ''
capture 2026-10-09-retro-tracee.md 2026-10-09 'sprints: [session-un]'

echo "R — sans option : ce qu'aucune capture valide ne cite :"
OUT="$(run 2>/dev/null)"
ok "le compte rendu antérieur à la capture non tracée est écarté" "! printf '%s' \"\$OUT\" | grep -q 'sprint-vieux'"
ok "le sprint cité par une capture valide sort de la liste"       "! printf '%s' \"\$OUT\" | grep -q 'session-un'"
ok "le sprint jamais cité est listé"                              "printf '%s' \"\$OUT\" | grep -q 'docs/sprints/2026-10-08-sprint-session-deux.md'"

echo "S — --sprints : exactement les sprints nommés, sans suite obligée :"
OUT2="$(run --sprints vieux,session-deux 2>/dev/null)"; CODE=$?
ok "code 0" "[ $CODE -eq 0 ]"
ok "les deux sprints sont listés" "printf '%s' \"\$OUT2\" | grep -q 'sprint-vieux' && printf '%s' \"\$OUT2\" | grep -q 'session-deux'"

echo "D — un sprint déjà relu est refusé, avec le nom de la capture :"
ERR="$(run --sprints session-un 2>&1 >/dev/null)"; CODE=$?
ok "code 1" "[ $CODE -eq 1 ]"
ok "la capture est nommée" "printf '%s' \"\$ERR\" | grep -q 'docs/captures/2026-10-09-retro-tracee.md'"
OUT3="$(run --sprints session-un --relire 2>/dev/null)"; CODE=$?
ok "--relire l'admet (code 0) et le note" "[ $CODE -eq 0 ] && printf '%s' \"\$OUT3\" | grep -q 'relectures volontaires : session-un'"

echo "I — un slug sans compte rendu est refusé :"
run --sprints nope >/dev/null 2>&1; CODE=$?
ok "code 1" "[ $CODE -eq 1 ]"

echo "V — sans aucune capture : tous les comptes rendus sont listés :"
rm -f "$ROOT"/docs/captures/*.md
OUT4="$(run 2>/dev/null)"
ok "le plus ancien réapparaît (aucune capture pour borner)" "printf '%s' \"\$OUT4\" | grep -q 'sprint-vieux'"

echo
if (( FAIL )); then echo "test-retro-reports: ÉCHECS"; exit 1; fi
echo "test-retro-reports: TOUT VERT"
