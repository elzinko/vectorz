#!/usr/bin/env bash
# DoD exécutable de la fiche 20261114131616266 — `ezk recipes show <id> --json` : une recette entière en données.
# Cas : A la recette se publie (champs, source résolue, sections dans l'ordre) · B id inconnu : code non nul,
# un message, rien sur la sortie · C usage (sans id, sans --json, mot en trop) · D lecture seule ·
# E la liste gagne source_resolue et comptes, sans verbe elle ne change pas · F le routeur `ezk` et l'aide
# nomment le verbe · G depuis un autre dossier que le principal, même source résolue.
set -euo pipefail

MEGA="$(cd "$(dirname "$0")/.." && pwd)"          # products/mega-city
EZK="$MEGA/bin/ezk.ts"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FAIL=0
check() { if eval "$2"; then echo "  ok — $1"; else echo "  ÉCHEC — $1"; FAIL=1; fi }

ID="20261003164801823"   # secrets-trousseau : une recette `ready`, dix sections, source sous ~/git/bacasable/vectorz
PROJ="$TMP/projet"
mkdir -p "$PROJ"

ezk() { (cd "$MEGA" && pnpm exec tsx "$EZK" --root "$PROJ" "$@"); }
js() { node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8'));$1"; }
tree_hash() { (cd "$1" && find . -type f | sort | xargs cat 2>/dev/null | cksum); }

before="$(tree_hash "$PROJ")"
ezk recipes show "$ID" --json > "$TMP/show.json" 2> "$TMP/show.err"
check "A1 — la recette se publie en JSON valide, schema_version 1" 'js "process.exit(d.schema_version===1&&d.id===\"$ID\"?0:1)" < "$TMP/show.json"'
check "A2 — front-matter publié : titre, statut, composes (liste), home, dates" 'js "process.exit(d.title.length>0&&d.status===\"ready\"&&Array.isArray(d.composes)&&d.home===\"central\"&&d.created===\"2026-08-29\"&&d.updated.length>0?0:1)" < "$TMP/show.json"'
check "A3 — source_resolue est un chemin absolu, sans ~" 'js "process.exit(d.source_resolue.startsWith(\"/\")&&!d.source_resolue.includes(\"~\")?0:1)" < "$TMP/show.json"'
check "A4 — dir, complete, missing, ici sont là" 'js "process.exit(d.dir===\"recipes/secrets-trousseau.md\"&&d.complete===true&&d.missing.length===0&&typeof d.ici===\"boolean\"?0:1)" < "$TMP/show.json"'
check "A5 — dix sections, dans l'ordre du gabarit, chacune avec son titre et son texte" 'js "const t=d.sections.map(s=>s.titre);process.exit(d.sections.length===10&&t[0]===\"En clair\"&&t[9].startsWith(\"Statut\")&&d.sections.every(s=>s.texte.length>0)?0:1)" < "$TMP/show.json"'

# D : lecture seule.
check "D — rien n'est écrit dans le projet" '[ "$before" = "$(tree_hash "$PROJ")" ]'

# B : id inconnu.
code=0; ezk recipes show inconnu --json > "$TMP/b.out" 2> "$TMP/b.err" || code=$?
check "B1 — id inconnu : code non nul" '[ $code -ne 0 ]'
check "B2 — le message nomme l'id" 'grep -q "inconnu" "$TMP/b.err"'
check "B3 — jamais un JSON deviné : la sortie standard est vide" '[ ! -s "$TMP/b.out" ]'

# C : usage.
code=0; ezk recipes show --json > "$TMP/c.out" 2> "$TMP/c.err" || code=$?
check "C1 — sans id : usage et code 2" '[ $code -eq 2 ] && grep -q "usage" "$TMP/c.err"'
code=0; ezk recipes show "$ID" > "$TMP/c.out" 2> "$TMP/c.err" || code=$?
check "C2 — sans --json : code 2 et il dit d'ajouter --json" '[ $code -eq 2 ] && grep -q -- "--json" "$TMP/c.err" && [ ! -s "$TMP/c.out" ]'
code=0; ezk recipes show "$ID" autre --json > "$TMP/c.out" 2> "$TMP/c.err" || code=$?
check "C3 — un mot en trop : code 2" '[ $code -eq 2 ]'

# E : la liste.
ezk recipes --json > "$TMP/list.json"
check "E1 — chaque recette de la liste porte source_resolue" 'js "process.exit(d.catalogue.every(r=>\"source_resolue\" in r)?0:1)" < "$TMP/list.json"'
check "E2 — comptes : total, par statut, complètes, incomplètes — d'accord avec la liste" 'js "const c=d.comptes.catalogue;const s=Object.values(c.par_statut).reduce((a,b)=>a+b,0);process.exit(c.total===d.catalogue.length&&s===c.total&&c.completes+c.incompletes===c.total&&c.completes===d.catalogue.filter(r=>r.complete).length&&d.comptes.projet.total===0?0:1)" < "$TMP/list.json"'
check "E3 — le contrat reste en schema_version 1" 'js "process.exit(d.schema_version===1?0:1)" < "$TMP/list.json"'
check "E4 — sans verbe, la sortie texte est la liste d'avant" 'ezk recipes | grep -q "^# Recettes découvrables depuis"'

# F : le routeur et l'aide.
check "F1 — « ezk help recipes » nomme le verbe show" '(cd "$MEGA" && pnpm exec tsx "$EZK" help recipes 2>/dev/null) | grep -q "recipes show"'
code=0; out="$(ezk recipes shw "$ID" 2>&1)" || code=$?
check "F2 — un verbe mal tapé reste refusé (code 2), sans lecture à la place" '[ $code -eq 2 ] && echo "$out" | grep -q "argument inattendu"'

# G : la source résolue ne dépend pas du dossier d'où l'on lit ; « ici » oui.
OTHER="$TMP/autre"
mkdir -p "$OTHER"
(cd "$MEGA" && pnpm exec tsx "$EZK" --root "$OTHER" recipes show "$ID" --json) > "$TMP/other.json"
check "G — même source_resolue depuis un autre dossier, et ici: false" 'js "const a=JSON.parse(require(\"fs\").readFileSync(\"$TMP/show.json\",\"utf8\"));process.exit(a.source_resolue===d.source_resolue&&a.ici===false&&d.ici===false?0:1)" < "$TMP/other.json"'

if (( FAIL )); then echo "FAIL"; exit 1; fi
echo "PASS"
