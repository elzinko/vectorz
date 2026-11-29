#!/usr/bin/env bash
# ezk-archive — LE PORTIER : diagnostics de clôture READ-ONLY.
#
# Deux modes, UNE SEULE collecte (c'est ce qui empêche les deux vues de diverger) :
#   --gate (défaut) : bloc machine borné, consommé par le skill `/ezk-archive`. Le skill
#                     lit `VERDICT:` et décide s'il traite la clôture lui-même (CLEAN) ou
#                     s'il délègue au sous-agent, scopé aux points signalés (DIRTY).
#   --full          : le rapport humain lisible — mêmes faits, autre rendu.
#
# CONTRAT DU GATE v1 (cf. fiche mega-city 0088) :
#   VERDICT: CLEAN                ⟺ P1..P5 tous CLEAN ET MAINSYNC ∈ {IN_SYNC,BEHIND,AHEAD_ABSORBED,NA}
#   VERDICT: DIRTY points=<n,…>   sous-ensemble croissant de {1,2,3,4,5}
#   Aucune ligne de fait `[Pn]` n'est émise pour un point CLEAN → ~12 lignes sur
#   une session disciplinée, au lieu des 120 de la version précédente.
#   FASTPATH: EMPTY               rien à sauver : verdict CLEAN + `--shipped none` + `--worked none`
#                                 + pas de SPRINT.md avec du contenu → le skill répond « rien à
#                                 archiver » en une ligne (fiche 20260904091853948).
#                                 Si d'AUTRES worktrees portent du travail non commité (un agent, une autre
#                                 session), la ligne le dit : `FASTPATH: EMPTY other_worktrees_dirty=N`.
#   FASTPATH: NO reason=<a,b,…>   sinon : verdict · shipped · shipped_undeclared · worked ·
#                                 worked_undeclared · sprint. Une session sale déroule la clôture complète.
#   Un compteur de la ligne P2_PENDING dit `affichées/total` quand le plafond MAX_FACTS coupe sa liste.
#   HANDOFF … durable=0|1         1 seulement si la note vit sous `<git-common-dir>/ezk/` (elle survit à
#                                 la suppression du worktree) ET que la machine n'est pas jetable.
#                                 0 = machine jetable (CLAUDE_CODE_REMOTE=true, ou EZK_EPHEMERAL=1) :
#                                 la note locale ne survivra pas, `handoff.sh durable` en écrit une copie.
#   Les libellés du gate sont ASCII (aucun piège d'encodage au `grep`) ; seules les
#   DONNÉES citées (chemins, titres de PR) gardent leurs accents. Les accents de
#   présentation sont réservés à `--full`.
#
#   ⚠ Exit 0 pour CLEAN COMME pour DIRTY ; exit 2 uniquement « pas un dépôt git ».
#     Le verdict passe par stdout, jamais par le code retour : un exit ≠ 0 serait rendu
#     comme une *erreur* par l'outil Bash et inviterait le LLM à enquêter — exactement
#     le gaspillage que ce portier supprime.
#
# RÈGLE CENTRALE — CLEAN uniquement sur PREUVE POSITIVE :
#   tout UNKNOWN, toute sonde en erreur, tout dépassement de borne ⇒ DIRTY.
#   Un faux CLEAN ferait sauter la délégation ET son rattrapage : c'est le seul risque grave.
#
# Usage : bash check.sh [--gate|--full|--cleanup] [--base <ref>] [--shipped <ids>] [--worked <ids>] [--point <n>] [base]
#
# Strictement read-only : lectures git/gh uniquement. Ne commite, push, merge — ni
# **fetch** — JAMAIS : un fetch écrirait des refs et casserait la propriété que le DoD
# assert (test-check-gate.sh G7). Rafraîchir les refs est au skill ou à l'humain.

set -uo pipefail

# --- options ------------------------------------------------------------------
MODE="gate"; BASE=""; SHIPPED=""; WORKED=""; ONLY_POINT=""
usage() {
  cat <<'USAGE'
check.sh — portier de clôture ezk-archive (read-only)

  --gate            bloc machine (DÉFAUT) : VERDICT + compteurs + faits des points DIRTY
  --full            rapport humain lisible
  --inventory       inventaire du ménage : worktrees et branches sûrs à retirer, avec la
                    commande exacte de chacun. Ne supprime RIEN (le PO valide, puis on lance).
                    READ-ONLY — nom de lecture pour que le mode auto ne le prenne pas pour un
                    geste destructif (fiche 20261003105820099). Alias historique : --cleanup.
  --cleanup         alias de --inventory (conservé pour rétro-compatibilité).
  --base <ref>      base de comparaison (défaut : main → master → HEAD)
  --shipped <ids>   ids de fiches livrées DÉCLARÉS par l'appelant (ex. 0089,0097)
                    « none » = déclaration explicite de « rien livré cette session ».
                    ABSENT ⇒ P3_BACKLOG: UNKNOWN ⇒ VERDICT: DIRTY (non-régression :
                    une session qui n'a pas tenu ses comptes ne peut pas déclarer,
                    donc elle tombe toujours dans la clôture complète).
  --worked <ids>    ids de fiches TRAVAILLÉES (livrées ou non) ; « none » = aucune.
                    Recopié sur la ligne P3_BACKLOG : l'agent délégué pose l'en-tête
                    `fiches:` d'après lui, pas d'après --shipped. ABSENT ⇒ worked=-.
  --point <n>       n'émet que les faits du point n (1..4) — usage du sous-agent
  -h, --help        cette aide
USAGE
}
while (( $# )); do
  case "$1" in
    --gate)    MODE="gate" ;;
    --full)    MODE="full" ;;
    --inventory|--cleanup) MODE="cleanup" ;; # --inventory : nom de lecture (fiche 20261003105820099)
    --base)    BASE="${2:-}"; shift ;;
    --shipped) SHIPPED="${2:-}"; shift ;;
    --worked)  WORKED="${2:-}"; shift ;;
    --point)   ONLY_POINT="${2:-}"; shift ;;
    -h|--help) usage; exit 0 ;;
    --*)       echo "check.sh : option inconnue « $1 »" >&2; usage >&2; exit 2 ;;
    *)         [[ -z "$BASE" ]] && BASE="$1" ;;   # positionnel legacy conservé
  esac
  shift
done

# --- localiser le dépôt -------------------------------------------------------
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "✗ pas dans un dépôt git." >&2
  exit 2
fi
HANDOFF_SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/handoff.sh"
# Résolu comme les frères (BASH_SOURCE, AVANT le `cd` ligne 104) : `$0` après le cd casserait pour une
# invocation en chemin relatif, et le statut vide qui s'ensuit ferait rater un run incomplet EN SILENCE
# (revue v0.14). Le marqueur de progression du run de clôture vit à côté de ce script.
AP_SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/archive-progress.sh"
# La règle « copie voisine sans risque » (classify_ref / absorbed_by_any / wt_proof_bases) vit dans une
# lib partagée, définie UNE fois et sourcée ici en dur comme par ezk-sprint/check.sh (fiche 20261003011750521).
# Dépendance DURE (archive ne sait pas prouver sans elle) : sous `set -uo pipefail` sans `-e`, un source
# silencieusement raté laisserait classify_ref en « command not found » → classification faussée. On
# refuse franchement plutôt que de dégrader en douce.
SAFETY_LIB="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib-worktree-safety.sh"
[[ -r "$SAFETY_LIB" ]] || { echo "✗ lib introuvable : $SAFETY_LIB" >&2; exit 2; }
. "$SAFETY_LIB"
cd "$(git rev-parse --show-toplevel)" || exit 2
REPO="$(pwd)"

# --- branche de base + branche courante --------------------------------------
if [[ -z "$BASE" ]]; then
  for b in main master; do
    if git show-ref --verify --quiet "refs/heads/$b"; then BASE="$b"; break; fi
  done
fi
[[ -z "$BASE" ]] && BASE="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || echo HEAD)"
CUR="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || git rev-parse --short HEAD)"

# `github: false` dans .vectorz/config.yml coupe GitHub (ADR-0061, fiche 20261013074251767) : le
# guichet dit « sans objet », et surtout AUCUN appel gh — PAS MÊME `gh auth status`. La config prime
# sur la présence d'un remote. On ne gère ici que le « déconnecter » franc (`github: false`) ; le
# réglage granulaire passe par le guichet `ezk forge`. Lecture seule, sans sous-processus (portier léger).
P2_GITHUB_OFF=0
_ezk_top="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [[ -n "$_ezk_top" ]]; then
  _ezk_cfg="$_ezk_top/.vectorz/config.yml"; [[ -f "$_ezk_cfg" ]] || _ezk_cfg="$_ezk_top/.vectorz/config.yaml"
  if [[ -f "$_ezk_cfg" ]] && grep -qE '^[[:space:]]*github:[[:space:]]*false[[:space:]]*$' "$_ezk_cfg"; then
    P2_GITHUB_OFF=1
  fi
fi

HAS_REMOTE=0; [[ -n "$(git remote 2>/dev/null)" ]] && HAS_REMOTE=1
# En `github: false`, on ne touche jamais gh — même pas `gh auth status` (critère « aucun appel gh »).
HAS_GH=0; [[ "$P2_GITHUB_OFF" -eq 0 ]] && command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1 && HAS_GH=1
# Le ménage ne regarde que les branches et les worktrees : inutile de payer l'aller-retour GitHub.
[[ "$MODE" == "cleanup" ]] && HAS_GH=0
# Le main LOCAL peut avoir des dizaines de commits de retard (un squash-merge n'avance pas le main
# local) : tout serait « réel », et chaque preuve de contenu coûterait des minutes. Le ménage prouve
# donc contre origin/<base> quand elle existe ; la base locale reste protégée de toute suppression.
BASE_LOCAL="$BASE"
if [[ "$MODE" == "cleanup" ]] && git show-ref --verify --quiet "refs/remotes/origin/$BASE"; then
  BASE="origin/$BASE"
fi
# Bases de preuve d'une branche : la base ET sa jumelle, quand elle existe (origin/<base> d'abord, la plus
# à jour). À la clôture comme au ménage, une branche dont le contenu est arrivé sur l'une d'elles est
# absorbée : un main local en retard ne fait plus crier « REAL » (fiche 20261002155911250). Le portier
# ne fetch jamais : c'est le skill qui rafraîchit origin/<base> avant de l'appeler.
if [[ "$BASE" != "$BASE_LOCAL" ]]; then
  PROOF_BASES="$BASE"
  git show-ref --verify --quiet "refs/heads/$BASE_LOCAL" && PROOF_BASES="$BASE $BASE_LOCAL"
elif git show-ref --verify --quiet "refs/remotes/origin/$BASE"; then
  PROOF_BASES="origin/$BASE $BASE"
else
  PROOF_BASES="$BASE"
fi
# La ref où LIRE l'état livré — fiche en done/ (point 3), ADR fusionné (point 4) : la plus à jour des
# bases de preuve, soit origin/<base> quand elle existe (le worktree peut être EN RETARD), sinon la base
# locale. Même garantie que PROOF_BASES : aucun fetch (le skill rafraîchit avant). Miroir, pour les
# points 3 et 4, de ce que la PR #345 a fait pour le point 2 (fiche 20261003201035168).
BASE_REF="${PROOF_BASES%% *}"
# Un remote n'implique PAS des pull requests : un bare local (`file://`), un serveur git
# perso ou un GitLab n'en ont aucune que `gh` puisse lire. Sans cette distinction, on
# confond « je ne peux pas lire les PRs » (⇒ UNKNOWN, prudent) et « il n'y a pas de PRs
# à lire » (⇒ rien à prouver), et tout dépôt à remote non-GitHub tombe en DIRTY perpétuel.
HAS_PR_HOST=0
[[ "$HAS_REMOTE" -eq 1 ]] && git remote -v 2>/dev/null | grep -qE 'github\.com|github\.' && HAS_PR_HOST=1

# GitHub coupé par la config : aucune PR à lire (la détection est faite plus haut, avant tout gh).
[[ "$P2_GITHUB_OFF" -eq 1 ]] && HAS_PR_HOST=0

# --- helpers d'accumulation ---------------------------------------------------
# Deux bornes, car une seule ne suffit pas : celle par point empêche un point bavard de
# noyer les autres, la globale garantit la taille totale de la sortie (4 points × 25
# feraient 100 lignes). Une sortie tronquée le DIT — un portier qui masque silencieusement
# ce qu'il a vu produirait exactement le faux CLEAN qu'on cherche à rendre impossible.
MAX_FACTS=25                  # borne par point
MAX_TOTAL_FACTS=45            # borne globale (+ 14 d'en-tête + 1 de troncature = 60 max)
add_fact() { # $1=tag (P1/P2/P3/P4/P5/MAINSYNC) $2=texte
  local var="FACTS_$1"
  printf -v "$var" '%s%s\n' "${!var:-}" "[$1] $2"
}
bounded() { # $1=texte multi-lignes → tronqué à MAX_FACTS avec un compteur du reste
  local txt="$1" n
  [[ -z "$txt" ]] && return 0
  n="$(printf '%s' "$txt" | grep -c '' )"
  if (( n > MAX_FACTS )); then
    printf '%s' "$txt" | head -n "$MAX_FACTS"
    echo "[...] +$(( n - MAX_FACTS )) autres faits omis (borne MAX_FACTS=$MAX_FACTS)"
  else
    printf '%s' "$txt"
  fi
}

FACTS_P1=""; FACTS_P2=""; FACTS_P3=""; FACTS_P4=""; FACTS_P5=""; FACTS_MAINSYNC=""

# ==============================================================================
# COLLECTE
# ==============================================================================

# --- 1. working tree ----------------------------------------------------------
# -uall : déplie les dossiers untracked (un ADR dans un dossier neuf reste visible
# fichier-par-fichier, pas replié en `?? dir/`) — cohérent avec « ne rien perdre ».
PORC="$(git status --porcelain -uall 2>/dev/null)"
STASH="$(git stash list 2>/dev/null)"
P1_MOD="$(printf '%s' "$PORC" | grep -cv '^??' 2>/dev/null || true)"
P1_UNTRACKED="$(printf '%s' "$PORC" | grep -c '^??' 2>/dev/null || true)"
[[ -z "$PORC" ]] && { P1_MOD=0; P1_UNTRACKED=0; }
P1_STASH="$(printf '%s' "$STASH" | grep -c '' 2>/dev/null || true)"
[[ -z "$STASH" ]] && P1_STASH=0
if (( P1_MOD == 0 && P1_UNTRACKED == 0 && P1_STASH == 0 )); then P1_STATE="CLEAN"; else P1_STATE="DIRTY"; fi
if [[ "$P1_STATE" == "DIRTY" ]]; then
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P1 "worktree $l"; done <<< "$PORC"
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P1 "stash $l"; done <<< "$STASH"
fi

# --- 2. PRs & branches non-mergées -------------------------------------------
# Sur un repo à convention SQUASH-MERGE, `git branch --no-merged` MENT : les commits
# de branche ne sont jamais ancêtres de la base, donc les branches restent signalées
# « non-mergées » alors que 100 % de leur contenu est livré (fiche 0076). Classification
# DÉTERMINISTE (le script prouve, le LLM ne devine pas — ADR-0001) :
#   ABSORBÉE si (a) merger la ref ne changerait RIEN à la base (merge-tree), ou
#   (b) chaque fichier touché a son contenu exact (blob) INTRODUIT dans la base APRÈS
#   le point de fourche (= le squash a atterri, même si la base a évolué depuis), les
#   suppressions étant absentes de la base. Sinon RÉELLE.
#   ⚠ La preuve (b) est bornée à la fenêtre post-fourche mb..base ET exige qu'un commit
#   trouvé CONTIENNE le blob (finding Codex PR #31) : un blob réutilisé depuis le vieil
#   historique (revert, rename pur, contenu dupliqué) ne prouve RIEN — sans ces bornes,
#   une branche de revert serait « absorbée » à tort et sa purge perdrait du travail réel.
#
# `classify_ref <base> <ref>` → "ABSORBEE" | "REELLE …" vit désormais dans la lib partagée
# `lib-worktree-safety.sh` (sourcée en tête) : une seule définition de la preuve d'absorption, lue par
# les deux portiers (fiche 20261003011750521). PARAMÉTRÉE en <base> <ref> : réutilisée telle quelle pour
# la garde `main` vs `origin/main` ci-dessous — pas du code neuf, un 2ᵉ appel.

P2_PR_OPEN=0; P2_REAL=0; P2_ABSORBED=0; P2_WT_PRUNABLE=0
# Deux accumulateurs pour la MÊME collecte : `*_LIST` = rendu humain multi-lignes
# (--full, dont les libellés sont assertés par test-check-branches.sh), `*_FACTS` =
# une ligne par branche pour le gate, avec `unproven=` inline (contrat v1).
PR_LIST=""; REAL_LIST=""; ABSORBED_LIST=""; P2_NOTE=""
REAL_FACTS=""; ABSORBED_FACTS=""
P2_UNVERIFIABLE=0        # 1 = des PRs peuvent exister et on ne peut pas les lire
# headRefName → numéro PR (fiche 0185) : TSV en mémoire (pas de tableau asso — bash 3).
# Jointure nominale (nom de branche == headRefName), pas une preuve de contenu/SHA.
PR_HEAD_MAP_TSV=""

# Remplit PR_LIST + PR_HEAD_MAP_TSV depuis un TSV : headRefName<TAB>number<TAB>title[<TAB>draft]
# (fixture hermétique — pas de jq système).
ingest_pr_tsv() {
  local tsv="$1" line head num title draft
  PR_LIST=""
  PR_HEAD_MAP_TSV=""
  P2_PR_OPEN=0
  [[ -z "$tsv" ]] && return 0
  while IFS=$'\t' read -r head num title draft || [[ -n "$head" ]]; do
    [[ -z "$head" || -z "$num" ]] && continue
    PR_HEAD_MAP_TSV="${PR_HEAD_MAP_TSV}${head}"$'\t'"${num}"$'\n'
    if [[ "$draft" == "true" || "$draft" == "1" ]]; then
      PR_LIST="${PR_LIST}#${num} ${head} — ${title} [draft]"$'\n'
    else
      PR_LIST="${PR_LIST}#${num} ${head} — ${title}"$'\n'
    fi
  done <<< "$tsv"
  PR_LIST="${PR_LIST%$'\n'}"
  PR_HEAD_MAP_TSV="${PR_HEAD_MAP_TSV%$'\n'}"
  [[ -n "$PR_LIST" ]] && P2_PR_OPEN="$(printf '%s' "$PR_LIST" | grep -c '' || true)"
  return 0
}

pr_number_for_head() { # $1=branch name → stdout number or empty
  local head="$1"
  [[ -n "$PR_HEAD_MAP_TSV" ]] || return 0
  printf '%s\n' "$PR_HEAD_MAP_TSV" | awk -F '\t' -v h="$head" '$1 == h { print $2; exit }'
}

if [[ "${EZK_ARCHIVE_TEST:-}" == "1" && -n "${EZK_ARCHIVE_TEST_PRS:-}" ]]; then
  # Fixture hermétique (fiche 0185) — exige EZK_ARCHIVE_TEST=1 (pas un override prod silencieux).
  # Format TSV : headRefName<TAB>number<TAB>title[<TAB>draft] — sans jq système.
  ingest_pr_tsv "$EZK_ARCHIVE_TEST_PRS"
  P2_NOTE="FIXTURE EZK_ARCHIVE_TEST=1 — donnees PR NON reelles (gh non consulte)"
elif [[ "$P2_GITHUB_OFF" -eq 1 ]]; then
  # GitHub coupé par la config : aucune PR à lire, aucun appel gh (fiche 20261013074251767).
  P2_NOTE="PR sans objet : GitHub coupé par la config (.vectorz/config.yml)"
elif [[ "$HAS_PR_HOST" -eq 1 && "$HAS_GH" -eq 1 ]]; then
  # ⚠ Le CODE RETOUR compte autant que la sortie (finding Codex PR #56).
  # jq EMBARQUÉ de `gh` (--jq / gojq) — JAMAIS de `jq` système (sinon faux CLEAN
  # silencieux si jq absent : finding revue 0185 / PR #117).
  _pr_bundle=""
  if _pr_bundle="$(gh pr list --state open --json number,title,headRefName,isDraft \
        --jq '.[] | "LIST\t#\(.number) \(.headRefName) — \(.title)\(if .isDraft then " [draft]" else "" end)", "MAP\t\(.headRefName)\t\(.number)"' \
        2>/dev/null)"; then
    PR_LIST=""
    PR_HEAD_MAP_TSV=""
    P2_PR_OPEN=0
    while IFS=$'\t' read -r kind a b c || [[ -n "$kind" ]]; do
      [[ -z "$kind" ]] && continue
      case "$kind" in
        LIST) PR_LIST="${PR_LIST}${a}"$'\n' ;;
        MAP)  PR_HEAD_MAP_TSV="${PR_HEAD_MAP_TSV}${a}"$'\t'"${b}"$'\n' ;;
      esac
    done <<< "$_pr_bundle"
    PR_LIST="${PR_LIST%$'\n'}"
    PR_HEAD_MAP_TSV="${PR_HEAD_MAP_TSV%$'\n'}"
    [[ -n "$PR_LIST" ]] && P2_PR_OPEN="$(printf '%s' "$PR_LIST" | grep -c '' || true)"
  else
    PR_LIST=""
    PR_HEAD_MAP_TSV=""
    P2_UNVERIFIABLE=1
    P2_NOTE="gh pr list a ECHOUE (reseau / droits / remote non resolvable) — PRs NON verifiees"
  fi
elif [[ "$HAS_PR_HOST" -eq 1 ]]; then
  # Seul cas réellement indécidable : l'hôte a des PRs, mais on n'a pas de quoi les lire.
  P2_UNVERIFIABLE=1
  P2_NOTE="remote GitHub mais gh indisponible/non authentifie — PRs NON verifiees — NE PAS proposer d'ouvrir une PR sans verif humaine"
elif [[ "$HAS_REMOTE" -eq 1 ]]; then
  P2_NOTE="remote non-GitHub — aucune PR a verifier ; on s'appuie sur les branches locales"
else
  P2_NOTE="repo local-only (pas de remote) — pas de PRs ; on s'appuie sur les branches locales"
fi

# NB `+` = branche tenue par un AUTRE worktree (git branch la préfixe ainsi) : on la
# classe comme les autres, mais sa suppression exige d'abord `git worktree remove`.
UNMERGED="$(git branch --no-merged "$BASE" 2>/dev/null | sed 's/^[*+ ] *//' | grep -v "^$BASE$" || true)"
WT_HELD="$(git branch --no-merged "$BASE" 2>/dev/null | grep '^+' | sed 's/^+ *//' || true)"
if [[ -n "$UNMERGED" ]]; then
  while IFS= read -r b; do
    [[ -z "$b" ]] && continue
    # Absorbée dès qu'UNE base de preuve contient son contenu ; sinon, les fichiers non prouvés sont
    # ceux de la première base (origin/<base> quand elle existe : la plus à jour). Coût borné : une
    # absorbée s'arrête à sa première preuve ; seule une branche réelle est classée contre les deux bases.
    verdict=""; unproven_in=""; proved_by=""
    for pb in $PROOF_BASES; do
      v="$(classify_ref "$pb" "$b")"
      if [[ "$v" == "ABSORBEE" ]]; then verdict="ABSORBEE"; proved_by="$pb"; break; fi
      [[ -z "$verdict" ]] && { verdict="$v"; unproven_in="$pb"; }
    done
    last="$(git log -1 --format='%h %s (%cr)' "$b" 2>/dev/null)"
    wtmark=""
    grep -qx "$b" <<< "$WT_HELD" && wtmark=" [worktree — remove d'abord]"
    wtflag=""; [[ -n "$wtmark" ]] && wtflag=" worktree_held=1"
    if [[ "$verdict" == "ABSORBEE" ]]; then
      P2_ABSORBED=$(( P2_ABSORBED + 1 ))
      ABSORBED_LIST="${ABSORBED_LIST}    $b${wtmark} — $last"$'\n'
      ABSORBED_FACTS="${ABSORBED_FACTS}branch ABSORBED $b $last${wtflag} safe_delete=1 proof=$proved_by"$'\n'
    else
      P2_REAL=$(( P2_REAL + 1 ))
      pr_n="$(pr_number_for_head "$b")"
      pr_human=""; pr_fact=""
      if [[ -n "$pr_n" ]]; then
        pr_human=" → PR #$pr_n"
        pr_fact=" pr=#$pr_n"
      fi
      REAL_LIST="${REAL_LIST}    $b${wtmark}${pr_human} — $last"$'\n'
      unproven_csv=""
      [[ "$verdict" != "REELLE" ]] && {
        REAL_LIST="${REAL_LIST}        non prouvé dans $unproven_in :${verdict#REELLE}"$'\n'
        unproven_csv=" unproven=$(echo ${verdict#REELLE} | tr ' ' ',')"
      }
      REAL_FACTS="${REAL_FACTS}branch REAL $b $last${wtflag}${pr_fact}${unproven_csv}"$'\n'
    fi
  done <<< "$UNMERGED"
fi

# worktrees orphelins (read-only : --dry-run n'écrit rien)
WT_PRUNE="$(git worktree prune --dry-run -v 2>/dev/null)"
[[ -n "$WT_PRUNE" ]] && P2_WT_PRUNABLE="$(printf '%s' "$WT_PRUNE" | grep -c '')"

# Une PR ouverte ou une branche RÉELLE = du pending à ne pas perdre ⇒ DIRTY.
# Une branche ABSORBÉE n'est PAS du pending (c'est la fausse alerte que la fiche 0076
# a tuée) : elle est signalée pour purge, mais ne dégrade pas le verdict.
if (( P2_UNVERIFIABLE == 1 )); then
  P2_STATE="UNKNOWN"          # des PRs peuvent exister sans qu'on puisse les lire ⇒ pas de preuve
elif (( P2_PR_OPEN == 0 && P2_REAL == 0 )); then
  P2_STATE="CLEAN"
else
  P2_STATE="DIRTY"
fi
if [[ "$P2_STATE" != "CLEAN" ]]; then
  [[ -n "$P2_NOTE" ]] && add_fact P2 "note $P2_NOTE"
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P2 "pr $l"; done <<< "$PR_LIST"
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P2 "$l"; done <<< "$REAL_FACTS"
  # Absorbées et worktrees orphelins : ce ne sont PAS du pending (c'est la fausse alerte
  # que la fiche 0076 a tuée, elles ne dégradent pas le verdict) — mais puisqu'on délègue
  # de toute façon, autant donner au sous-agent les purges sûres qu'il peut faire.
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P2 "$l"; done <<< "$ABSORBED_FACTS"
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P2 "worktree PRUNABLE $l"; done <<< "$WT_PRUNE"
fi
# Si P2 est CLEAN, les compteurs `branch_absorbed=` / `worktree_prunable=` de la ligne
# P2_PENDING suffisent : le contrat interdit toute ligne de fait pour un point CLEAN.

# --- MAINSYNC : la garde anti-faux-positif `main` vs `origin/main` -------------
# Deux occurrences en deux jours d'un verdict « main diverge RÉELLEMENT, ne pas resync »
# qui était faux (fiche 0088). Cause : sur un repo 100 % squash-merge, toute ref livrée
# diverge TEXTUELLEMENT par construction. On applique donc à `main` le test de contenu
# déjà écrit et déjà testé pour les branches (classify_ref) :
#   volet A — position  : ahead=0 ⇒ le mot « diverge » est structurellement impossible.
#   volet B — contenu   : ahead>0 ⇒ le contenu local a-t-il ATTERRI dans origin ?
MS_AHEAD=0; MS_BEHIND=0; MS_STALE=0; MAINSYNC_STATE="NA"
if [[ "$HAS_REMOTE" -eq 1 ]] && git rev-parse --verify --quiet "origin/$BASE" >/dev/null 2>&1 \
   && git show-ref --verify --quiet "refs/heads/$BASE"; then
  read -r MS_BEHIND MS_AHEAD < <(git rev-list --left-right --count "origin/$BASE...$BASE" 2>/dev/null || echo "0 0")
  # fraîcheur de la ref : sans fetch récent, « ahead » peut n'être qu'un retard de vue.
  GITCOMMON="$(git rev-parse --git-common-dir 2>/dev/null)"
  if [[ ! -f "$GITCOMMON/FETCH_HEAD" ]] \
     || [[ -n "$(find "$GITCOMMON" -maxdepth 1 -name FETCH_HEAD -mtime +0 2>/dev/null)" ]]; then
    MS_STALE=1
  fi
  if (( MS_AHEAD == 0 && MS_BEHIND == 0 )); then
    MAINSYNC_STATE="IN_SYNC"
  elif (( MS_AHEAD == 0 )); then
    MAINSYNC_STATE="BEHIND"          # jamais « diverge » : rien de local à perdre
  elif (( MS_STALE == 1 )); then
    MAINSYNC_STATE="UNKNOWN"         # ahead sur une vue périmée ⇒ on ne conclut pas
    add_fact MAINSYNC "stale_ref=1 (FETCH_HEAD absent ou > 24 h) — fetch avant de conclure"
  elif (( MS_AHEAD > 50 )); then
    MAINSYNC_STATE="UNKNOWN"
    add_fact MAINSYNC "too_large ahead=$MS_AHEAD (> 50) — preuve de contenu non tentee"
  else
    MS_MB="$(git merge-base "origin/$BASE" "$BASE" 2>/dev/null)"
    MS_NFILES="$(git diff --name-only -M "$MS_MB" "$BASE" 2>/dev/null | grep -c '' || true)"
    if (( MS_NFILES > 200 )); then
      MAINSYNC_STATE="UNKNOWN"
      add_fact MAINSYNC "too_large files=$MS_NFILES (> 200) — preuve de contenu non tentee"
    else
      MS_VERDICT="$(classify_ref "origin/$BASE" "$BASE")"
      if [[ "$MS_VERDICT" == "ABSORBEE" ]]; then
        MAINSYNC_STATE="AHEAD_ABSORBED"
        add_fact MAINSYNC "resync_safe=1 — tout le contenu local a atterri dans origin/$BASE"
      else
        MAINSYNC_STATE="DIVERGED_UNPROVEN"
        MS_UNPROVEN="${MS_VERDICT#REELLE}"
        add_fact MAINSYNC "unproven=$(echo $MS_UNPROVEN | tr ' ' ',')"
        # Corroboration two-dot, émise comme FAIT et jamais comme décision :
        # le diffstat est une HEURISTIQUE (mise en défaut par un changement qui ajoute
        # ET supprime) ; seule la preuve blob-landed ci-dessus décide.
        MS_STAT="$(git diff --shortstat "origin/$BASE" "$BASE" -- $MS_UNPROVEN 2>/dev/null)"
        [[ -n "$MS_STAT" ]] && add_fact MAINSYNC "diffstat(heuristique, ne decide pas) :$MS_STAT"
      fi
    fi
  fi
fi

# --- 3. Backlog : les fiches DÉCLARÉES livrées le sont-elles vraiment ? --------
# Le portier ne DÉCOUVRE pas ce qui aurait dû être shippé (ça, c'est du jugement, et
# c'est le travail d'ezk-backlog) : il VÉRIFIE ce que l'appelant AFFIRME. Sans
# déclaration, il n'a aucune preuve ⇒ UNKNOWN ⇒ DIRTY (fiche 0088, piste 1).
# `declared=-` (rien déclaré) est distinct de `declared=none` (« rien livré », déclaré).
P3_STATE="UNKNOWN"; P3_DECLARED="${SHIPPED:--}"; P3_WORKED="${WORKED:--}"
if [[ -z "$SHIPPED" ]]; then
  add_fact P3 "aucun --shipped fourni : impossible de prouver la coherence du backlog"
elif [[ "$SHIPPED" == "none" ]]; then
  P3_STATE="CLEAN"; P3_DECLARED="none"
else
  P3_STATE="CLEAN"
  # Les numéros ne sont PAS uniques dans un monorepo à plusieurs backlogs : 62 numéros
  # existent des DEUX côtés ici (`features/0005-…` et `products/mega-city/features/0005-…`).
  # Jeter le préfixe et prendre le premier match global validait donc potentiellement la
  # MAUVAISE fiche — et déclarait CLEAN un backlog non réparé (finding Codex PR #56).
  #
  # Convention du dépôt (miroir de bin/plan-head.ts, ADR-0017 A13) : l'EMPLACEMENT fait le
  # produit, le préfixe distingue l'id. Sans préfixe ⇒ backlog racine ; `xx-` ⇒ le backlog
  # produit dont les initiales du nom donnent `xx` (mega-city → mc). Toute résolution
  # ambiguë ou inconnue est refusée plutôt que devinée.
  # Layout v2+ : BACKLOG.md = index généré ; README.md = guide (ou index legacy v1).
  _has_root_backlog() {
    { git ls-files 'features/BACKLOG.md' 2>/dev/null | grep -q . && [[ -f features/BACKLOG.md ]]; } \
      || { git ls-files 'features/README.md' 2>/dev/null | grep -q . && [[ -f features/README.md ]]; }
  }
  backlog_dir_for() { # $1=préfixe sans tiret ("" = racine) → chemin, ou "" si non résolu
    local want="$1" d name init hits="" seen="|"
    if [[ -z "$want" ]]; then
      _has_root_backlog && { echo "features"; return; }
      echo ""; return
    fi
    while IFS= read -r d; do
      [[ -z "$d" ]] && continue
      d="${d%/BACKLOG.md}"; d="${d%/README.md}"
      [[ "$d" == "features" ]] && continue                 # la racine n'a pas de préfixe
      [[ "$seen" == *"|$d|"* ]] && continue                # BACKLOG+README même dossier
      seen="${seen}${d}|"
      name="$(basename "$(dirname "$d")")"                 # products/<name>/features → <name>
      init="$(printf '%s' "$name" | awk -F- '{for(i=1;i<=NF;i++) printf substr($i,1,1)}')"
      [[ "$init" == "$want" ]] && hits="$hits $d"
    done < <(git ls-files '*features/BACKLOG.md' '*features/README.md' 2>/dev/null)
    set -- $hits
    (( $# == 1 )) && { echo "$1"; return; }                # non ambigu uniquement
    echo ""
  }
  IFS=',' read -ra _IDS <<< "$SHIPPED"
  for raw in "${_IDS[@]}"; do
    id="$(printf '%s' "$raw" | tr -d '[:space:]')"
    [[ -z "$id" ]] && continue
    num="${id##*-}"
    pfx=""; [[ "$id" == *-* ]] && pfx="${id%-*}"
    dir="$(backlog_dir_for "$pfx")"
    if [[ -z "$dir" ]]; then
      P3_STATE="DIRTY"
      add_fact P3 "declared $id : prefixe '${pfx:-<racine>}' non resolu en un backlog unique — id ambigu, verification impossible"
      continue
    fi
    # nom de fichier : `<num>-<slug>` (legacy) OU `<num>_<slug>` (horodaté, fiche 0180) → [-_]
    found="$(git ls-files "$dir/done/${num}[-_]*.md" 2>/dev/null | head -1)"
    st=""; pr=""
    if [[ -n "$found" ]]; then
      st="$(grep -m1 '^status:' "$found" 2>/dev/null | sed 's/^status: *//;s/ *#.*//')"
      pr="$(grep -m1 '^pr:' "$found" 2>/dev/null | sed 's/^pr: *//')"
    else
      # Worktree EN RETARD : la fiche peut être en done/ sur origin/<base> alors qu'elle n'est pas encore
      # dans le worktree (fiche 20261003201035168). On la lit sur BASE_REF — lecture LOCALE de la ref,
      # aucun fetch — plutôt que de crier « non livrée » à tort.
      ofound="$(git ls-tree -r --name-only "$BASE_REF" -- "$dir/done/" 2>/dev/null | grep -E "/${num}[-_][^/]*\.md$" | head -1)"
      if [[ -n "$ofound" ]]; then
        found="$ofound"
        ocontent="$(git show "$BASE_REF:$ofound" 2>/dev/null || true)"
        st="$(printf '%s\n' "$ocontent" | grep -m1 '^status:' | sed 's/^status: *//;s/ *#.*//')"
        pr="$(printf '%s\n' "$ocontent" | grep -m1 '^pr:' | sed 's/^pr: *//')"
      fi
    fi
    if [[ -z "$found" ]]; then
      stray="$(git ls-files "$dir/${num}[-_]*.md" 2>/dev/null | head -1)"
      P3_STATE="DIRTY"
      if [[ -n "$stray" ]]; then
        st="$(grep -m1 '^status:' "$stray" 2>/dev/null | sed 's/^status: *//;s/ *#.*//')"
        add_fact P3 "declared $id not shipped: found=$stray status=${st:-?} (attendu: $dir/done/ + status: shipped)"
      else
        add_fact P3 "declared $id introuvable dans $dir/ (ni en local ni sur $BASE_REF)"
      fi
    else
      if [[ "$st" != "shipped" ]]; then
        P3_STATE="DIRTY"; add_fact P3 "declared $id en done/ mais status=$st (attendu shipped) — $found"
      elif [[ -z "$pr" ]]; then
        P3_STATE="DIRTY"; add_fact P3 "declared $id shipped mais champ pr: vide — $found"
      fi
    fi
  done
fi

# --- 4. ADR de la session -----------------------------------------------------
# (les points 5/6/7 = jugement/écriture, hors du ressort de ce helper read-only)
adr_filter='(^|/)(adr|adrs|decisions)/|(^|/)adr[-_][^/]*\.md$|[-_]adr\.md$'
COMMITTED_ADR="$(git log "$BASE"..HEAD --name-only --pretty=format: 2>/dev/null \
                 | grep -Ei "$adr_filter" | sort -u || true)"
# Worktree EN RETARD : un ADR committé sur HEAD dont le CONTENU est déjà sur origin/<base> est fusionné,
# pas « pending-merge » (fiche 20261003201035168). On le retire des candidats : égalité de blob au même
# chemin sur BASE_REF (le squash conserve le contenu). Lecture LOCALE de la ref, aucun fetch. Un ADR
# RÉ-ÉDITÉ après fusion (blob différent) reste signalé — le doute reste une alerte.
if [[ -n "$COMMITTED_ADR" ]]; then
  _adr_pending=""
  while IFS= read -r _f; do
    [[ -z "$_f" ]] && continue
    _hb="$(git rev-parse --quiet --verify "HEAD:$_f" 2>/dev/null || true)"
    _ob="$(git rev-parse --quiet --verify "$BASE_REF:$_f" 2>/dev/null || true)"
    [[ -n "$_hb" && "$_hb" == "$_ob" ]] && continue   # même contenu sur BASE_REF ⇒ fusionné
    _adr_pending="${_adr_pending:+$_adr_pending$'\n'}$_f"
  done <<< "$COMMITTED_ADR"
  COMMITTED_ADR="$_adr_pending"
fi
WT_ADR="$( { git diff --name-only 2>/dev/null; \
             git diff --name-only --cached 2>/dev/null; \
             git ls-files --others --exclude-standard 2>/dev/null; } \
           | grep -Ei "$adr_filter" | sort -u || true)"
P4_COMMITTED=0; P4_UNCOMMITTED=0
[[ -n "$COMMITTED_ADR" ]] && P4_COMMITTED="$(printf '%s' "$COMMITTED_ADR" | grep -c '')"
[[ -n "$WT_ADR" ]] && P4_UNCOMMITTED="$(printf '%s' "$WT_ADR" | grep -c '')"
if (( P4_COMMITTED == 0 && P4_UNCOMMITTED == 0 )); then P4_STATE="CLEAN"; else P4_STATE="DIRTY"; fi
if [[ "$P4_STATE" == "DIRTY" ]]; then
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P4 "uncommitted $l"; done <<< "$WT_ADR"
  while IFS= read -r l; do [[ -n "$l" ]] && add_fact P4 "pending-merge $l (commite sur $CUR, pas dans $BASE)"; done <<< "$COMMITTED_ADR"
fi

# --- 5. Récits de session : un récit NEUF porte-t-il son en-tête structuré ? ----
# Fiche 20261114131614243. `ezk board show --json` publie la branche, la période et les sprints d'une
# session depuis le front-matter de son récit (`recit-template.md`). Un récit NEUF — ajouté sur la
# branche (absent de la base), indexé ou non suivi — sans bloc `---` en première ligne est signalé ;
# l'écran le publierait vide. Les récits déjà sur la base passent sans erreur (mode dégradé), de même
# que le README et les copies durables de handoff (`…-handoff-…`), qui ne sont pas des récits.
RECITS_NEW="$( { git diff --name-only --diff-filter=A "$BASE"...HEAD -- docs/sessions 2>/dev/null; \
                 git diff --name-only --cached --diff-filter=A -- docs/sessions 2>/dev/null; \
                 git ls-files --others --exclude-standard -- docs/sessions 2>/dev/null; } \
               | grep -E '^docs/sessions/[0-9]{4}-[0-9]{2}-[0-9]{2}-.+\.md$' | grep -v -- '-handoff-' | sort -u || true)"
P5_NEW=0; P5_BARE=0
while IFS= read -r recit; do
  [[ -n "$recit" && -f "$recit" ]] || continue
  P5_NEW=$((P5_NEW + 1))
  if [[ "$(head -n 1 "$recit" | tr -d '\r')" != "---" ]]; then
    P5_BARE=$((P5_BARE + 1))
    add_fact P5 "recit sans en-tete : $recit"
  fi
done <<< "$RECITS_NEW"
if (( P5_BARE == 0 )); then P5_STATE="CLEAN"; else P5_STATE="DIRTY"; fi

# --- Note de handoff (métadonnées seulement) ----------------------------------
# La version précédente dumpait ici toutes les « refs » du handoff via une regex : 96
# lignes sur 120 de bruit (`todo`, `main`, `run`, `INIT_CWD`…), proportionnel à la
# taille du fichier. Sa seule raison d'être — alimenter la purge « entrée entièrement
# résolue » — disparaît avec l'anneau FIFO de handoff.sh. On n'émet plus que le compte.
# Le chemin vient de handoff.sh lui-même (`where`, read-only) : le portier décrit la note que
# `add` écrira, pas un chemin recopié ici.
HANDOFF_FILE="$(bash "$HANDOFF_SCRIPT" where 2>/dev/null)"
H_COMMON="$(cd "$(git rev-parse --path-format=absolute --git-common-dir)" && pwd -P)"
H_ENTRIES=0; H_LINES=0; H_BYTES=0; H_ROTATE=0
if [[ -f "$HANDOFF_FILE" ]]; then
  H_ENTRIES="$(grep -c '^## ' "$HANDOFF_FILE" 2>/dev/null || true)"
  H_LINES="$(grep -c '' "$HANDOFF_FILE" 2>/dev/null || true)"
  H_BYTES="$(wc -c < "$HANDOFF_FILE" 2>/dev/null | tr -d ' ')"
  (( H_ENTRIES >= ${EZK_HANDOFF_KEEP:-3} )) && H_ROTATE=1
fi

# La machine garde-t-elle la note locale d'une session à l'autre ? Une session cloud tourne dans un
# conteneur jetable : tout fichier non poussé disparaît avec lui (fiche 0189). EZK_EPHEMERAL=1|0 force
# la réponse ; sinon CLAUDE_CODE_REMOTE=true dit « jetable ».
# Et la note survit-elle à la suppression du worktree courant ? Seulement si elle vit dans le dossier
# git commun à tous les worktrees (fiche 20261003105820077) : l'app supprime ou recycle les worktrees.
H_EPHEMERAL=0
case "${EZK_EPHEMERAL:-}" in
  1|true)  H_EPHEMERAL=1 ;;
  0|false) ;;
  *)       [[ "${CLAUDE_CODE_REMOTE:-}" == "true" ]] && H_EPHEMERAL=1 ;;
esac
H_IN_COMMON=0
[[ "$HANDOFF_FILE" == "$H_COMMON/"* ]] && H_IN_COMMON=1
H_DURABLE=$(( H_IN_COMMON == 1 && H_EPHEMERAL == 0 ? 1 : 0 ))

# ==============================================================================
# VERDICT
# ==============================================================================
POINTS=""
for n in 1 2 3 4 5; do
  eval "st=\$P${n}_STATE"
  [[ "$st" != "CLEAN" ]] && POINTS="${POINTS:+$POINTS,}$n"
done
# MAINSYNC n'est pas un point numéroté : une divergence non prouvée est du pending de
# ref, donc elle dégrade le point 2 (« ne rien perdre »). Les faits restent sous [MAINSYNC].
case "$MAINSYNC_STATE" in
  IN_SYNC|BEHIND|AHEAD_ABSORBED|NA) ;;
  *) [[ ",$POINTS," != *",2,"* ]] && POINTS="$(printf '%s\n' "${POINTS:+$POINTS,}2" | tr ',' '\n' | sort -n | paste -sd, -)" ;;
esac
if [[ -z "$POINTS" ]]; then VERDICT="CLEAN"; else VERDICT="DIRTY"; fi

# --- Voie rapide : rien à sauver => une ligne, pas de note, pas de sous-agent ------------
# Même règle centrale que le verdict : EMPTY seulement sur PREUVE POSITIVE. Un obstacle suffit
# à refuser, et une déclaration absente en est un (on ne devine pas qu'une session n'a rien fait).
FP_REASONS=""
fp_reason() { FP_REASONS="${FP_REASONS:+$FP_REASONS,}$1"; }
[[ "$VERDICT" != "CLEAN" ]] && fp_reason verdict
if [[ -z "$SHIPPED" ]]; then fp_reason shipped_undeclared; elif [[ "$SHIPPED" != "none" ]]; then fp_reason shipped; fi
if [[ -z "$WORKED" ]]; then fp_reason worked_undeclared; elif [[ "$WORKED" != "none" ]]; then fp_reason worked; fi
# Le journal de sprint vit HORS du worktree, un fichier par BRANCHE, dans le dossier git commun
# (fiche 20261004181110201 ; même lieu que la note de passation). On lit CELUI de la branche de la
# session — jamais un SPRINT.md étranger qu'un worktree recyclé aurait laissé à la racine. Un journal
# qui porte autre chose que des titres, des lignes vides et des commentaires est du contenu à archiver
# (docs/sessions/). Dans le doute, on déroule la clôture. La résolution du chemin est la même que
# sprint.sh (sinon le portier lirait un autre fichier que celui que `ezk-sprint` écrit).
SPRINT_BRANCH="$(git branch --show-current 2>/dev/null)"
[[ -n "$SPRINT_BRANCH" ]] || SPRINT_BRANCH="_detached"  # clé STABLE (même choix que sprint.sh, revue v0.14)
SPRINT_BRANCH="$(printf '%s' "$SPRINT_BRANCH" | LC_ALL=C sed 's#[^A-Za-z0-9._/-]#-#g')"
SPRINT_JOURNAL="$H_COMMON/ezk/sprints/$SPRINT_BRANCH.md"
if [[ -f "$SPRINT_JOURNAL" ]] && grep -qvE '^[[:space:]]*($|#|<!--)' "$SPRINT_JOURNAL" 2>/dev/null; then fp_reason sprint; fi
# Un run ezk-archive PRÉCÉDENT laissé incomplet (fiche 20261002155911264 ; coupé en plein travail) :
# il reste des points de clôture à finir → on refuse la voie rapide et on le dit (ci-dessous). READ-ONLY.
ARCHIVE_RUN_STATUS="$(bash "$AP_SCRIPT" status 2>/dev/null || true)"
case "$ARCHIVE_RUN_STATUS" in
  "ARCHIVE_RUN: INCOMPLETE"*) fp_reason archive_incomplete ;;
esac
if [[ -z "$FP_REASONS" ]]; then
  FASTPATH_LINE="FASTPATH: EMPTY"
  # Le travail non commité d'un AUTRE worktree (un agent, une autre session) n'est vu ni par P1, qui lit
  # le worktree courant, ni par le verdict. La voie rapide ne le tait pas : elle le dit sur sa ligne.
  OTHER_DIRTY=0
  here_real="$(pwd -P)"
  while IFS= read -r wl; do
    case "$wl" in
      "worktree "*)
        w="${wl#worktree }"
        [[ -d "$w" ]] || continue
        [[ "$(cd "$w" 2>/dev/null && pwd -P)" == "$here_real" ]] && continue
        [[ -n "$(git --no-optional-locks -C "$w" status --porcelain 2>/dev/null | head -n 1)" ]] && OTHER_DIRTY=$((OTHER_DIRTY + 1)) ;;
    esac
  done < <(git worktree list --porcelain 2>/dev/null)
  (( OTHER_DIRTY > 0 )) && FASTPATH_LINE="FASTPATH: EMPTY other_worktrees_dirty=$OTHER_DIRTY"
else
  FASTPATH_LINE="FASTPATH: NO reason=$FP_REASONS"
fi

# ==============================================================================
# MÉNAGE (--cleanup) : l'inventaire de ce qui se range sans risque. NE SUPPRIME RIEN.
# ==============================================================================
# Le script prouve, l'humain valide, puis chaque commande se lance seule (ADR-0001). Un worktree
# est SÛR quand les cinq conditions tiennent ensemble :
#   - ce n'est pas le principal, ni celui d'où l'on lance ;
#   - il n'est pas verrouillé (le verrou, c'est la session qui dit « je suis vivante ») ;
#   - son activité git (HEAD, index, reflog) date de plus de EZK_CLEANUP_IDLE_HOURS (24 h) ;
#   - son arbre est propre ;
#   - son contenu est déjà dans la base (même preuve que pour les branches absorbées).
# `git worktree remove` (sans --force) refuse de toute façon un arbre non propre : un filet de plus.
if [[ "$MODE" == "cleanup" ]]; then
  IDLE_MIN_H="${EZK_CLEANUP_IDLE_HOURS:-24}"
  MAX_CLEAN=40                       # borne par liste ; au-delà, le compte dit « affichées/total »
  NOW="$(date +%s)"
  CUR_TOP="$(pwd -P)"
  if stat -c %Y . >/dev/null 2>&1; then mtime_of() { stat -c %Y "$1"; }   # GNU coreutils
  else                                  mtime_of() { stat -f %m "$1"; }   # BSD / macOS
  fi
  # Une commande affichée est une commande que l'opérateur lance : un nom de branche ou un chemin peut
  # contenir `;`, `$( )`, une apostrophe. Tout ce qui entre dans un `cmd=` passe par printf %q.
  shq() { printf '%q' "$1"; }
  # `absorbed_by_any <ref> <bases…>` est dans la lib partagée (appelée ici avec $PROOF_BASES).

  K_CUR=0; K_LOCK=0; K_RECENT=0; K_DIRTY=0; K_UNMERGED=0; K_PRUNABLE=0; K_RESERVE=0
  WT_SAFE_LINES=""; WT_SAFE_N=0; AFTER_LINES=""; AFTER_N=0; SAFE_AFTER="|"
  wt_first=1; wt_path=""; wt_head=""; wt_branch=""; wt_locked=0; wt_prunable=0

  process_worktree() {
    [[ -z "$wt_path" ]] && return 0
    if (( wt_first )); then wt_first=0; return 0; fi          # le premier enregistrement est le principal
    local real gd f m last idle_h ref head7 label
    real="$(cd "$wt_path" 2>/dev/null && pwd -P)" || real=""
    if (( wt_prunable )) || [[ -z "$real" ]]; then K_PRUNABLE=$((K_PRUNABLE + 1)); return 0; fi
    if [[ "$real" == "$CUR_TOP" ]]; then K_CUR=$((K_CUR + 1)); return 0; fi
    if (( wt_locked )); then K_LOCK=$((K_LOCK + 1)); return 0; fi
    # Activité AVANT toute lecture d'état : `git status` peut rafraîchir l'index et rajeunir le worktree.
    gd="$(git -C "$real" rev-parse --absolute-git-dir 2>/dev/null)" || gd=""
    last=0
    for f in "$gd/HEAD" "$gd/index" "$gd/logs/HEAD"; do
      [[ -f "$f" ]] && { m="$(mtime_of "$f")"; (( m > last )) && last="$m"; }
    done
    idle_h=$(( (NOW - last) / 3600 ))
    if (( idle_h < IDLE_MIN_H )); then K_RECENT=$((K_RECENT + 1)); return 0; fi
    if [[ -n "$(git --no-optional-locks -C "$real" status --porcelain 2>/dev/null)" ]]; then
      K_DIRTY=$((K_DIRTY + 1)); return 0
    fi
    ref="$wt_head"; [[ -n "$wt_branch" ]] && ref="$wt_branch"
    if ! absorbed_by_any "$ref" $PROOF_BASES; then K_UNMERGED=$((K_UNMERGED + 1)); return 0; fi
    # Copie de RÉSERVE de l'app : propre, contenu absorbé, en HEAD détaché. On ne la retire JAMAIS
    # (la retirer à la main casse la réserve que l'app recycle) — on la compte à part (fiche 20261003011750521).
    if [[ -z "$wt_branch" ]]; then K_RESERVE=$((K_RESERVE + 1)); return 0; fi
    head7="$(printf '%s' "$wt_head" | cut -c1-7)"
    label="${wt_branch:-detached}"
    WT_SAFE_N=$((WT_SAFE_N + 1))
    (( WT_SAFE_N <= MAX_CLEAN )) && \
      WT_SAFE_LINES="${WT_SAFE_LINES}WORKTREE_SAFE: $real head=$head7 branch=$label idle_h=$idle_h cmd=git worktree remove $(shq "$real")"$'\n'
    if [[ -n "$wt_branch" ]]; then
      SAFE_AFTER="${SAFE_AFTER}${wt_branch}|"
      AFTER_N=$((AFTER_N + 1))
      AFTER_LINES="${AFTER_LINES}BRANCH_AFTER_WORKTREE: $wt_branch after=$real cmd=git branch -D $(shq "$wt_branch")"$'\n'
    fi
  }

  while IFS= read -r line; do
    case "$line" in
      "worktree "*) wt_path="${line#worktree }"; wt_head=""; wt_branch=""; wt_locked=0; wt_prunable=0 ;;
      "HEAD "*)     wt_head="${line#HEAD }" ;;
      "branch "*)   wt_branch="${line#branch refs/heads/}" ;;
      locked*)      wt_locked=1 ;;
      prunable*)    wt_prunable=1 ;;
      "")           process_worktree; wt_path="" ;;
    esac
  done < <(git worktree list --porcelain 2>/dev/null; echo)

  # Branches : absorbées (squash-merge, preuve de contenu) et mergées (ancêtres de la base).
  BR_SAFE_LINES=""; BR_SAFE_N=0
  add_safe_branch() { # $1=nom $2=-d|-D $3=preuve (citée avec chaque -D)
    BR_SAFE_N=$((BR_SAFE_N + 1))
    (( BR_SAFE_N <= MAX_CLEAN )) && BR_SAFE_LINES="${BR_SAFE_LINES}BRANCH_SAFE: $1${3:+ proof=$3} cmd=git branch $2 $(shq "$1")"$'\n'
  }
  # `git branch -d` ne compare pas à la base de preuve : il compare à l'upstream de la branche, sinon au
  # HEAD du worktree courant. Depuis un worktree en retard, il refuse une branche pourtant fusionnée sur
  # origin/<base> (« not fully merged », muti 2026-10-03). On ne propose -d que s'il réussira.
  d_accepts() { # $1=branche → 0 si `git branch -d` l'accepterait d'ici
    local up
    if up="$(git rev-parse --verify --quiet "$1@{upstream}" 2>/dev/null)"; then
      git merge-base --is-ancestor "$1" "$up"
    else
      git merge-base --is-ancestor "$1" HEAD
    fi
  }
  while IFS= read -r l; do
    [[ -z "$l" ]] && continue
    b="$(printf '%s' "$l" | awk '{print $3}')"
    [[ "$b" == "$CUR" || "$b" == "$BASE_LOCAL" || "$b" == "main" || "$b" == "master" ]] && continue
    case "$l" in
      *"worktree_held=1"*) continue ;;                 # tenue par un worktree : voir BRANCH_AFTER_WORKTREE
      *) pf="$(printf '%s' "$l" | sed -n 's/.* proof=\([^ ]*\).*/\1/p')"
         add_safe_branch "$b" -D "${pf:+content:$pf}" ;;   # jamais une preuve vide affichée
    esac
  done <<< "$ABSORBED_FACTS"
  MERGED="$(git branch --merged "$BASE" 2>/dev/null | grep -v '^[*+]' | sed 's/^ *//' || true)"
  while IFS= read -r b; do
    [[ -z "$b" || "$b" == "$CUR" || "$b" == "$BASE_LOCAL" || "$b" == "main" || "$b" == "master" ]] && continue
    if d_accepts "$b"; then add_safe_branch "$b" -d
    else add_safe_branch "$b" -D "merged:$BASE"; fi
  done <<< "$MERGED"
  # Une branche tenue par un worktree GARDÉ n'est pas listée du tout (elle reste tenue).
  # Une branche tenue par un worktree SÛR n'est proposée qu'après lui (AFTER_LINES) : son contenu
  # est déjà prouvé dans la base, par la preuve même qui a rendu le worktree sûr.

  shown_of() { # $1=affichées $2=total → total nu, ou affichées/total quand le plafond coupe
    if (( $1 < $2 )); then echo "$1/$2"; else echo "$2"; fi
  }
  WT_SHOWN=$WT_SAFE_N; (( WT_SHOWN > MAX_CLEAN )) && WT_SHOWN=$MAX_CLEAN
  BR_SHOWN=$BR_SAFE_N; (( BR_SHOWN > MAX_CLEAN )) && BR_SHOWN=$MAX_CLEAN

  echo "# ezk-archive cleanup v1 (read-only)"
  echo "BASE: $BASE"
  printf '%s' "$WT_SAFE_LINES"
  printf '%s' "$BR_SAFE_LINES"
  printf "%s" "$AFTER_LINES"
  echo "KEPT: current=$K_CUR locked=$K_LOCK recent=$K_RECENT dirty=$K_DIRTY unmerged=$K_UNMERGED prunable=$K_PRUNABLE reserve=$K_RESERVE"
  echo "CLEANUP: worktrees_safe=$(shown_of "$WT_SHOWN" "$WT_SAFE_N") branches_safe=$(shown_of "$BR_SHOWN" "$BR_SAFE_N") branches_after_worktree=$AFTER_N"
  echo "NOTE: rien n'a ete supprime ; chaque commande se lance seule, apres accord du PO ; les orphelins se purgent par git worktree prune"
  echo "--- END ---"
  exit 0
fi

# ==============================================================================
# ÉMISSION
# ==============================================================================
if [[ "$MODE" == "gate" ]]; then
  # Les faits d'abord : les compteurs de l'en-tête doivent dire ce que la liste montre vraiment.
  ALL_FACTS=""
  for tag in P1 P2 P3 P4 P5 MAINSYNC; do
    [[ -n "$ONLY_POINT" && "$tag" != "P$ONLY_POINT" ]] && continue
    eval "f=\$FACTS_$tag"
    [[ -n "$f" ]] && ALL_FACTS="${ALL_FACTS}$(bounded "$f")"$'\n'
  done
  FACT_OUT=""
  if [[ -n "$ALL_FACTS" ]]; then
    N_ALL="$(printf '%s' "$ALL_FACTS" | grep -c '')"
    if (( N_ALL > MAX_TOTAL_FACTS )); then
      FACT_OUT="$(printf '%s' "$ALL_FACTS" | head -n "$MAX_TOTAL_FACTS")"$'\n'"[...] +$(( N_ALL - MAX_TOTAL_FACTS )) lignes omises (borne MAX_TOTAL_FACTS=$MAX_TOTAL_FACTS) — relancer avec --point <n> pour le detail"
    else
      FACT_OUT="$(printf '%s' "$ALL_FACTS")"
    fi
  fi
  # Un compte à côté d'une liste tronquée ment (règle human-facing-lisibility, fiche 20260923220631498) :
  # quand le plafond coupe les faits du point 2, le compteur dit `affichées/total`. Un point propre
  # n'émet aucune liste : son compteur nu n'a rien à côté de lui, il reste nu.
  p2_count() { # $1=motif des lignes de fait  $2=total
    local shown
    if [[ -z "$FACTS_P2" ]] || { [[ -n "$ONLY_POINT" ]] && [[ "$ONLY_POINT" != "2" ]]; }; then echo "$2"; return; fi
    shown="$(printf '%s\n' "$FACT_OUT" | grep -c -E "$1" || true)"
    if (( shown < $2 )); then echo "$shown/$2"; else echo "$2"; fi
  }
  C_PR="$(p2_count '^\[P2\] pr ' "$P2_PR_OPEN")"
  C_REAL="$(p2_count '^\[P2\] branch REAL ' "$P2_REAL")"
  C_ABS="$(p2_count '^\[P2\] branch ABSORBED ' "$P2_ABSORBED")"
  C_WTP="$(p2_count '^\[P2\] worktree PRUNABLE ' "$P2_WT_PRUNABLE")"

  echo "# ezk-archive gate v1"
  if [[ "$VERDICT" == "CLEAN" ]]; then echo "VERDICT: CLEAN"; else echo "VERDICT: DIRTY points=$POINTS"; fi
  echo "$FASTPATH_LINE"
  echo "REPO: $REPO"
  echo "BRANCH: $CUR   BASE: $BASE"
  echo "P1_TREE: $P1_STATE modified=$P1_MOD untracked=$P1_UNTRACKED stash=$P1_STASH"
  echo "P2_PENDING: $P2_STATE pr_open=$C_PR branch_real=$C_REAL branch_absorbed=$C_ABS worktree_prunable=$C_WTP"
  P3_TAIL=""; [[ "$P3_STATE" == "CLEAN" ]] && P3_TAIL=" all_shipped=1"
  echo "P3_BACKLOG: $P3_STATE declared=${P3_DECLARED:-none}$P3_TAIL worked=$P3_WORKED"
  echo "P4_ADR: $P4_STATE committed=$P4_COMMITTED uncommitted=$P4_UNCOMMITTED"
  echo "P5_RECIT: $P5_STATE new=$P5_NEW sans_entete=$P5_BARE"
  echo "MAINSYNC: $MAINSYNC_STATE ahead=$MS_AHEAD behind=$MS_BEHIND stale_ref=$MS_STALE"
  echo "HANDOFF: entries=$H_ENTRIES lines=$H_LINES bytes=$H_BYTES rotate=$H_ROTATE durable=$H_DURABLE"
  # Silencieux dans le cas courant (NONE) : on ne surcharge le bloc que lorsqu'un run reste à finir.
  # `-n` d'abord : une valeur VIDE (archive-progress.sh absent/en échec) vaut NONE, pas une ligne vide parasite.
  if [[ -n "$ARCHIVE_RUN_STATUS" && "$ARCHIVE_RUN_STATUS" != "ARCHIVE_RUN: NONE" ]]; then echo "$ARCHIVE_RUN_STATUS"; fi
  echo "NOTE: points 5/6/7 non dérivés ; si un run précédent reste à finir, ARCHIVE_RUN le dit (fiche 20261002155911264)"
  [[ -n "$FACT_OUT" ]] && printf '%s\n' "$FACT_OUT"
  echo "--- END ---"
  exit 0
fi

# --- rendu humain (mêmes variables, autre présentation) -----------------------
echo "# ezk-archive — rapport de clôture (read-only)"
echo "branche courante : $CUR   ·   base : $BASE"
echo

echo "## 1. Working tree"
if (( P1_MOD == 0 && P1_UNTRACKED == 0 )); then
  echo "✓ propre (rien d'uncommitted/untracked)."
else
  echo "⚠ changements non commités / non suivis :"
  echo "$PORC" | sed 's/^/    /'
fi
if (( P1_STASH > 0 )); then
  echo "⚠ stash(es) en attente :"
  echo "$STASH" | sed 's/^/    /'
else
  echo "✓ aucun stash orphelin."
fi
echo

echo "## 2. PRs & branches en attente"
if [[ "$HAS_PR_HOST" -eq 1 && "$HAS_GH" -eq 1 ]]; then
  if [[ -n "$PR_LIST" ]]; then echo "⚠ PRs ouvertes :"; echo "$PR_LIST" | sed 's/^/    /'; else echo "✓ aucune PR ouverte."; fi
elif [[ "$HAS_PR_HOST" -eq 1 ]]; then
  echo "⚠ remote GitHub mais gh indisponible/non authentifié — PRs NON vérifiées, à voir à la main (ne pas proposer d'ouvrir une PR sans vérif)."
elif [[ "$HAS_REMOTE" -eq 1 ]]; then
  echo "ℹ remote non-GitHub — aucune PR à vérifier ; on s'appuie sur les branches locales."
else
  echo "ℹ repo local-only (pas de remote) — pas de PRs ; on s'appuie sur les branches locales."
fi
if [[ -n "$UNMERGED" ]]; then
  if [[ -n "$REAL_LIST" ]]; then
    echo "⚠ branches locales avec du contenu NON livré dans $BASE (le vrai pending) :"
    printf '%s' "$REAL_LIST"
  else
    echo "✓ aucune branche locale avec du contenu non livré."
  fi
  if [[ -n "$ABSORBED_LIST" ]]; then
    echo "ℹ branches locales ABSORBÉES (contenu prouvé dans $BASE — résidu squash-merge,"
    echo "  suppression sûre : \`git branch -D <nom>\`, récupérable via reflog ~90 j) :"
    printf '%s' "$ABSORBED_LIST"
  fi
else
  echo "✓ aucune branche locale non-mergée dans $BASE."
fi
if [[ -n "$WT_PRUNE" ]]; then
  echo "ℹ worktrees orphelins (purge sûre : \`git worktree prune\`) :"
  echo "$WT_PRUNE" | sed 's/^/    /'
fi
echo

echo "## Synchro de $BASE avec origin/$BASE"
case "$MAINSYNC_STATE" in
  NA)      echo "ℹ pas de remote ou pas d'origin/$BASE — sans objet." ;;
  IN_SYNC) echo "✓ à jour (ahead=0 behind=0)." ;;
  BEHIND)  echo "ℹ en retard de $MS_BEHIND commit(s), rien de local en avance — \`git merge --ff-only\` est sûr." ;;
  AHEAD_ABSORBED)
    echo "✓ $MS_AHEAD commit(s) locaux en avance, mais TOUT leur contenu a atterri dans origin/$BASE"
    echo "  (résidu squash-merge) — resync sûr. ⚠ Ne PAS rapporter « diverge réellement »." ;;
  DIVERGED_UNPROVEN)
    echo "⚠ $MS_AHEAD commit(s) locaux dont le contenu n'est PAS prouvé dans origin/$BASE :"
    printf '%s' "$FACTS_MAINSYNC" | sed 's/^\[MAINSYNC\] /    /' ;;
  UNKNOWN)
    echo "ℹ indéterminable en l'état :"
    printf '%s' "$FACTS_MAINSYNC" | sed 's/^\[MAINSYNC\] /    /' ;;
esac
echo

echo "## 3. Backlog (fiches déclarées livrées)"
case "$P3_STATE" in
  CLEAN)   echo "✓ déclaré : ${P3_DECLARED} — tout est en features/done/ avec status: shipped." ;;
  UNKNOWN) echo "ℹ aucun --shipped fourni : cohérence du backlog non vérifiable ici (délègue à ezk-backlog)." ;;
  *)       echo "⚠ écarts entre le déclaré et le backlog :"
           printf '%s' "$FACTS_P3" | sed 's/^\[P3\] /    /' ;;
esac
echo

echo "## 4. ADR de la session"
if (( P4_COMMITTED == 0 && P4_UNCOMMITTED == 0 )); then
  echo "✓ aucun ADR créé/modifié détecté sur $BASE..HEAD ni dans le working tree."
else
  if [[ -n "$WT_ADR" ]]; then
    echo "⚠ ADR non commités (working tree) — à committer :"
    echo "$WT_ADR" | sed 's/^/    /'
  fi
  if [[ -n "$COMMITTED_ADR" ]]; then
    echo "ℹ ADR commités sur $CUR mais pas encore dans $BASE — pending tant que la branche/PR n'est pas mergée :"
    echo "$COMMITTED_ADR" | sed 's/^/    /'
  fi
fi
echo

echo "## 5. Récits de session neufs"
if (( P5_BARE == 0 )); then
  echo "✓ $P5_NEW récit(s) neuf(s), tous avec leur en-tête structuré."
else
  echo "⚠ récit(s) neuf(s) sans en-tête structuré (\`recit:entete\`, gabarit recit-template.md) :"
  printf '%s' "$FACTS_P5" | sed 's/^\[P5\] /    /'
fi
echo

echo "## Note de handoff (fichier persistant)"
if (( H_EPHEMERAL == 1 )); then
  echo "⚠ machine jetable (session cloud) : la note locale ne survivra pas. \`handoff.sh durable\` en écrit une copie versionnée dans docs/sessions/ — à committer ET pousser avant de fermer."
elif (( H_IN_COMMON == 0 )); then
  echo "⚠ la note n'est pas dans le dossier git commun : elle partira avec ce worktree ($HANDOFF_FILE)."
else
  echo "✓ note rangée hors du worktree, dans le dossier git commun : elle survit à sa suppression."
fi
H_LEGACY="$(bash "$HANDOFF_SCRIPT" legacy 2>/dev/null)"
[[ -n "$H_LEGACY" ]] && echo "ℹ une ancienne note reste dans ce worktree ($H_LEGACY) : le prochain \`add\` la reprend."
if [[ -f "$HANDOFF_FILE" ]]; then
  echo "ℹ $H_ENTRIES entrée(s), $H_LINES lignes, $H_BYTES octets$( (( H_ROTATE == 1 )) && echo " — rotation au prochain \`add\`")."
else
  echo "ℹ $HANDOFF_FILE absent — sera créé au premier \`run\`."
fi
echo

if [[ "$VERDICT" == "CLEAN" ]]; then
  echo "— VERDICT : CLEAN. Aucun point de contrôle en suspens."
else
  echo "— VERDICT : DIRTY (points $POINTS). Voir ci-dessus."
fi
if [[ "$FASTPATH_LINE" == "FASTPATH: EMPTY"* ]]; then
  echo "— voie rapide : rien à archiver (rien livré, rien travaillé, rien en suspens)."
  [[ "$FASTPATH_LINE" == *other_worktrees_dirty=* ]] \
    && echo "  mais d'autres worktrees ont des changements non commités (${FASTPATH_LINE##* }) : à regarder."
else
  echo "— voie rapide : non (${FASTPATH_LINE#FASTPATH: NO reason=})."
fi
case "$ARCHIVE_RUN_STATUS" in
  "ARCHIVE_RUN: INCOMPLETE"*)
    echo "— run ezk-archive PRÉCÉDENT incomplet : ${ARCHIVE_RUN_STATUS#ARCHIVE_RUN: INCOMPLETE }."
    echo "  reprends les points manquants (ne refais pas ceux déjà faits), puis archive-progress.sh clear." ;;
esac
echo "— fin du rapport read-only. Aucune modification effectuée."
