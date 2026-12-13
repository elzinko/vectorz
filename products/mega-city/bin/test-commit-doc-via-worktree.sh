#!/usr/bin/env bash
# DoD exécutable — la garde de CONFINEMENT de chemin du helper partagé `commit-doc-via-worktree.sh`
# (fiche 20261008072305169, ADR-0068 ; loi `testing/confinement-contract-at-boundary`).
#
# Le helper committe un document dans `main` via un worktree jetable. `--dest-rel` dit OÙ il atterrit :
# un chemin qui s'échappe (absolu, `..`, via un symlink) ne doit JAMAIS écrire hors du dépôt. Ce test
# exerce le point d'entrée réel avec des chemins malveillants — c'est la branche de rejet, sans quoi la
# garde n'est pas prouvée.
set -uo pipefail

HELPER="$(cd "$(dirname "$0")" && pwd)/commit-doc-via-worktree.sh"
ROOT="$(mktemp -d)"
trap 'rm -rf "$ROOT"' EXIT
FAIL=0
ok() { if ( set +o pipefail; eval "$2" ); then echo "  ok — $1"; else echo "  ÉCHEC — $1"; FAIL=1; fi; }

# Un dépôt propre + un document source non suivi (la « seule copie » à ne jamais détruire sur un refus).
P="$ROOT/repo"
git init -q -b main "$P"
git -C "$P" config user.email t@t && git -C "$P" config user.name t && git -C "$P" config commit.gpgsign false
echo base > "$P/a.txt"; git -C "$P" add .; git -C "$P" commit -qm base
SRC="$ROOT/doc.md"; printf 'contenu du document\n' > "$SRC"

run() { bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "$1" --branch-base docs/doc-x --subject "docs: essai" 2>&1; }

echo "G — chemins qui s'échappent : REFUS net (exit 2), rien écrit, source PRÉSERVÉE :"
for bad in "../escape.md" "/etc/passwd" "docs/../../escape.md" "a/../../../etc/x.md"; do
  run "$bad" >/dev/null 2>&1; rc=$?
  ok "refus « $bad » → exit 2" "[ \"$rc\" -eq 2 ]"
done
ok "le document source est intact après tous les refus" "[ -f \"$SRC\" ] && grep -q 'contenu du document' \"$SRC\""
ok "aucun commit n'a été créé par les refus" "[ \"\$(git -C \"$P\" rev-list --all --count)\" -eq 1 ]"

echo "S — symlink neutralisé : le commit vit dans un worktree jetable (pas via le symlink du dépôt) :"
# Un commit réussi RETIRE la source (garde anti-perte) : on la recrée avant chaque cas qui doit réussir.
printf 'contenu du document\n' > "$SRC"
OUTSIDE="$ROOT/outside"; mkdir -p "$OUTSIDE"
ln -s "$OUTSIDE" "$P/esc"          # un symlink DANS le dépôt qui pointe dehors
run "esc/leak.md" >/dev/null 2>&1  # dest-rel sans « .. » ni « / » initial : passe la garde de chaîne
ok "rien n'a fui hors du dépôt par le symlink" "[ -z \"\$(ls -A \"$OUTSIDE\")\" ]"
rm -f "$P/esc"

echo "V — chemin propre : committé (mode PR, pas de .vectorz → branche + commande d'ouverture) :"
printf 'contenu du document\n' > "$SRC"
OUT="$(bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/ok.md" --branch-base docs/doc-v --subject "docs: essai" 2>&1)"
ok "sortie : committé sur la branche" "printf '%s' \"\$OUT\" | grep -q 'committée sur docs/doc-v'"
ok "le document est sur la branche, sous dest-rel" "git -C \"$P\" show 'docs/doc-v:docs/sprints/ok.md' 2>/dev/null | grep -q 'contenu du document'"
ok "la source a été retirée après le commit réussi" "[ ! -f \"$SRC\" ]"

echo "J — un second document dans le MÊME commit (--also-file) : le compte rendu et son JSON :"
printf 'contenu du document\n' > "$SRC"
ALSO="$ROOT/doc.json"; printf '{"numero":1}\n' > "$ALSO"
OUT="$(bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/duo.md" --also-file "$ALSO" --also-dest-rel "docs/sprints/duo.json" --branch-base docs/doc-j --subject "docs: duo" 2>&1)"
ok "les deux documents sont sur la branche" "git -C \"$P\" show 'docs/doc-j:docs/sprints/duo.md' >/dev/null 2>&1 && git -C \"$P\" show 'docs/doc-j:docs/sprints/duo.json' 2>/dev/null | grep -q numero"
ok "dans UN seul commit" "[ \"\$(git -C \"$P\" show --name-only --format= docs/doc-j | grep -c 'docs/sprints/duo')\" -eq 2 ]"
ok "les deux sources sont retirées après le commit réussi" "[ ! -f \"$SRC\" ] && [ ! -f \"$ALSO\" ]"
printf 'contenu du document\n' > "$SRC"; printf 'x\n' > "$ALSO"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/duo2.md" --also-file "$ALSO" --also-dest-rel "../escape.json" --branch-base docs/doc-k --subject "docs: duo" >/dev/null 2>&1; rc=$?
ok "un --also-dest-rel qui s'échappe est refusé (exit 2), les deux sources restent" "[ \"$rc\" -eq 2 ] && [ -f \"$SRC\" ] && [ -f \"$ALSO\" ]"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/duo3.md" --also-file "$ALSO" --branch-base docs/doc-m --subject "docs: duo" >/dev/null 2>&1; rc=$?
ok "--also-file sans --also-dest-rel : exit 2" "[ \"$rc\" -eq 2 ]"

echo "T — trois documents dans le MÊME commit (deux paires --also-file) : compte rendu, JSON et relevé (fiche 20261212140709314) :"
printf 'contenu du document\n' > "$SRC"; printf '{"numero":2}\n' > "$ALSO"
RELEVE="$ROOT/releve.json"; printf '{"schema_version":1}\n' > "$RELEVE"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/trio.md" \
  --also-file "$ALSO" --also-dest-rel "docs/sprints/trio.json" \
  --also-file "$RELEVE" --also-dest-rel "docs/mesures/trio.json" \
  --branch-base docs/doc-t --subject "docs: trio" >/dev/null 2>&1; rc=$?
ok "exit 0" "[ \"$rc\" -eq 0 ]"
ok "les trois documents sont dans UN seul commit" "[ \"\$(git -C \"$P\" show --name-only --format= docs/doc-t | grep -cE '^docs/(sprints/trio\\.(md|json)|mesures/trio\\.json)$')\" -eq 3 ]"
ok "le relevé est sous son chemin" "git -C \"$P\" show 'docs/doc-t:docs/mesures/trio.json' 2>/dev/null | grep -q schema_version"
ok "les trois sources sont retirées après le commit réussi" "[ ! -f \"$SRC\" ] && [ ! -f \"$ALSO\" ] && [ ! -f \"$RELEVE\" ]"
printf 'contenu du document\n' > "$SRC"; printf 'x\n' > "$ALSO"; printf 'y\n' > "$RELEVE"
avant="$(git -C "$P" rev-list --all --count)"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/trio2.md" \
  --also-file "$ALSO" --also-dest-rel "docs/sprints/trio2.json" \
  --also-file "$RELEVE" --also-dest-rel "docs/../../escape.json" \
  --branch-base docs/doc-u --subject "docs: trio" >/dev/null 2>&1; rc=$?
ok "une seconde paire qui s'échappe par « .. » : exit 2" "[ \"$rc\" -eq 2 ]"
ok "rien n'est committé, les trois sources restent" "[ \"\$(git -C \"$P\" rev-list --all --count)\" -eq \"$avant\" ] && [ -f \"$SRC\" ] && [ -f \"$ALSO\" ] && [ -f \"$RELEVE\" ]"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/trio3.md" \
  --also-file "$ALSO" --also-dest-rel "docs/sprints/trio3.json" --also-file "$RELEVE" \
  --branch-base docs/doc-w --subject "docs: trio" >/dev/null 2>&1; rc=$?
ok "deux --also-file pour un seul --also-dest-rel : exit 2" "[ \"$rc\" -eq 2 ]"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/trio4.md" \
  --also-file "$ALSO" --also-dest-rel "../escape-first.json" \
  --also-file "$RELEVE" --also-dest-rel "docs/mesures/trio4.json" \
  --branch-base docs/doc-x1 --subject "docs: trio" >/dev/null 2>&1; rc=$?
ok "une PREMIÈRE paire qui s'échappe (la seconde saine) : exit 2, rien committé" "[ \"$rc\" -eq 2 ] && [ \"\$(git -C \"$P\" rev-list --all --count)\" -eq \"$avant\" ]"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/meme.md" \
  --also-file "$ALSO" --also-dest-rel "docs/sprints/meme.md" \
  --branch-base docs/doc-x2 --subject "docs: doublon" >/dev/null 2>&1; rc=$?
ok "deux documents vers le même chemin : exit 2, rien committé, les sources restent" "[ \"$rc\" -eq 2 ] && [ \"\$(git -C \"$P\" rev-list --all --count)\" -eq \"$avant\" ] && [ -f \"$SRC\" ] && [ -f \"$ALSO\" ]"
bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/trio5.md" \
  --also-file "$ALSO" --also-dest-rel "docs/sprints/a.json" --also-file "$RELEVE" --also-dest-rel "docs/sprints/a.json" \
  --branch-base docs/doc-x3 --subject "docs: doublon" >/dev/null 2>&1; rc=$?
ok "deux paires --also vers le même chemin : exit 2" "[ \"$rc\" -eq 2 ]"
for opt in --also-file --also-dest-rel --subject; do
  ( bash "$HELPER" --repo "$P" --file "$SRC" --dest-rel "docs/sprints/x.md" --branch-base docs/doc-x4 --subject "docs: x" "$opt" >/dev/null 2>&1 & pid=$!
    for _ in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
    if kill -0 "$pid" 2>/dev/null; then kill -9 "$pid"; exit 99; fi
    wait "$pid" ); rc=$?
  ok "« $opt » en dernier, sans valeur : exit 2 sans boucler" "[ \"$rc\" -eq 2 ]"
done

echo
if (( FAIL )); then echo "test-commit-doc-via-worktree: ÉCHECS"; exit 1; fi
echo "test-commit-doc-via-worktree: TOUT VERT"
