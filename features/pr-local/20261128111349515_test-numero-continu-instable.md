> 🗎 Rendu de la fiche [features/20261128111349515_test-numero-continu-instable.md](../done/20261128111349515_test-numero-continu-instable.md)

# 20261128111349515 — Le test du numéro continu de sprint échoue une fois sur cinq

**En clair.** Un test du cycle de sprint vérifie que le compte rendu porte le bon numéro. Il a échoué une
fois sur cinq passages, sans changement de code. Un test instable fausse la gate de chaque story : on
trouve la cause et on la corrige.

**Si tu arrives frais.** À la clôture d'un sprint, `sprint.sh close` écrit un compte rendu et lui donne un
numéro continu : le nombre de comptes rendus connus, plus un. L'écriture du compte rendu est « au mieux » :
si elle échoue, le sprint reste clos et la clôture ne dit rien de plus qu'un avertissement.

## Contexte / Problème

Constaté le 28 novembre, à l'intégration de la fiche « Le sprint se publie avec son numéro continu, son but
et sa branche ». Dans `skills/ezk-sprint/scripts/test-sprint-lifecycle.sh`, le cas S14 attend « compte
rendu du sprint 6 ». Un passage sur cinq, la ligne manque. Hypothèse du pilote : sous charge, un compte
rendu d'un cas précédent ne s'écrit pas, et le compte se décale d'un cran. La revue adverse avait déjà noté
que la lecture fait confiance au numéro écrit, sans le recalculer.

## Proposition

1. Reproduire l'échec : rejouer la suite en boucle, sous charge, jusqu'à l'obtenir, et lire pourquoi le
   compte rendu attendu manque.
2. Corriger la cause, pas le test : si un compte rendu « au mieux » peut ne pas s'écrire, la clôture le dit
   clairement et le numéro suivant ne réutilise pas un numéro déjà donné.
3. Si la cause est dans le test lui-même (ordre, horloge, dossier partagé), le rendre déterministe.

## Critères d'acceptation

- [x] La cause de l'échec est écrite dans cette fiche, avec la preuve.
- [x] La suite `test-sprint-lifecycle.sh` passe vingt fois de suite, dont dix sous charge.
- [x] Un compte rendu qui ne s'écrit pas laisse une ligne d'avertissement lisible à la clôture.
- [x] Aucun verdict de `close` ne change.

## Comment vérifier

- `for i in $(seq 1 20); do bash products/mega-city/skills/ezk-sprint/scripts/test-sprint-lifecycle.sh >/dev/null || echo "échec $i"; done`
- `pnpm --dir products/mega-city gate`

## Notes / décisions

- 2026-11-28 — Cause trouvée : l'hypothèse du pilote était fausse. Le compte rendu « sprint 6 — ancien-format » était bien écrit ; c'est le test qui se trompait. Le script tourne en `pipefail` et vérifiait `git log | grep -q`. Dès que `grep -q` trouve sa ligne, il sort ; si `git log` écrivait encore, il reçoit un signal de coupure (code 141) et le pipeline entier compte comme raté.
- 2026-11-28 — Preuve : rejouée sous charge (8 suites en parallèle), la suite a échoué 3 fois sur 24 puis 3 fois sur 16, toujours sur ce cas. Une copie instrumentée a affiché, au moment de l'échec, le journal git avec le commit « compte rendu du sprint 6 — ancien-format » bien présent. Un petit essai isolé (`git log | grep -q` en boucle, `pipefail` actif) rate 1492 fois sur 1500 alors que la ligne y est.
- 2026-11-28 — Correction : le test ne passe plus par un tuyau. Quinze lectures `git log | grep -q`, `git show | grep -q` et `git log | head -1` lisent maintenant la sortie par `grep -q … < <(git …)` ou `git log -1`. Aucune assertion n'est affaiblie. `sprint.sh` ne change pas : ses lignes d'avertissement existaient, et un nouveau cas S27 prouve qu'une clôture dont le compte rendu ne s'écrit pas dit `SPRINT-REPORT: commit non intégré … sprint scellé`, sans changer `CLOSE: SEALED`.
- 2026-11-28 — Demandée par ezk-pm au checkpoint du sprint 29, à tirer en tête du sprint suivant : un test
  instable fausse la gate de chaque story.
- 2026-11-29 — Revue adverse (ezk-reviewer) : GO. Le relecteur a reproduit la panne lui-même, puis vérifié qu'elle a disparu. Aucune assertion n'est affaiblie. À surveiller : une lecture de git par substitution de processus ne remonte pas le code de sortie de git ; ici chaque assertion négative est gardée par une assertion positive sur la même lecture.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ mega-city 2622 tests · 51 suites bash · tsc |
| Revue adverse | ✅ GO (ezk-reviewer · panne reproduite 100 fois sur 100 puis 0 sur 100) |
| Before / after (UI) | N.A. — un test et un script, aucun écran |
