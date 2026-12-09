---
date: 2026-12-09
session: "claude/run-carte-methode-1117 / ezk-product-build-autonomy-060fc6"
type: problème
---

# commit-doc-via-worktree annonce LOCAL-FAILED alors que l'intégration a eu lieu

Constaté le 2026-12-09 en rangeant deux fiches sur main avec products/mega-city/bin/commit-doc-via-worktree.sh.
Un --subject sur plusieurs lignes (sujet + ligne Co-Authored-By) passe le commit et le squash sur main,
mais ship-merge.sh vérifie ensuite l'intégration avec awk -v s="$subject" (ligne 192), qui refuse une
chaîne contenant un saut de ligne. Le helper imprime alors « LOCAL-FAILED : intégration refusée » et
laisse la branche docs/… alors que le commit est bien sur main (316aa63f, efbf02a7).
Effet : un agent qui croit la sortie réessaie et obtient « nothing to commit » (code 1).
Pistes : ne comparer que la première ligne du sujet, ou passer la vérification par une variable
d'environnement ; et exposer --body dans commit-doc-via-worktree.sh (ship-merge l'a déjà).
