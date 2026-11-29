> 🗎 Rendu de la fiche [features/20261128094956152_fiches-gestes-en-mots.md](../done/20261128094956152_fiches-gestes-en-mots.md)

# 20261128094956152 — Fiches : le menu d'une fiche propose ses gestes en mots — Groomer, Marquer prête, Parker

**En clair.** Dans la liste des fiches, le menu « ⋯ » d'une ligne ne propose que d'ouvrir la fiche. La
maquette y met les gestes utiles à l'étape de la fiche : « Groomer », « Marquer prête », « Parker ». On les
ajoute. Le clic montre la commande, mission control ne lance rien.

**Si tu arrives frais.** Groomer, c'est faire mûrir une idée jusqu'à ce qu'elle soit prête. Parker, c'est
mettre de côté une fiche qu'on ne peut pas construire maintenant. `CommandHint` est le composant qui
montre une commande sans l'exécuter. La maquette est la référence d'écran du PO : page « Fiches ».

## Contexte / Problème

Décision du PO en relecture de maquette (5 novembre) : des boutons en mots et un menu contextuel par fiche,
jamais une commande affichée comme action. L'app a le menu, mais sans les gestes : il faut connaître la
commande par cœur.

## Proposition

1. Le menu d'une fiche propose, selon son étape : pour une idée libre, « Groomer » et « Marquer prête » ;
   pour une idée ou une fiche prête bloquée, « Parker » avec la raison de son blocage ; pour toutes,
   « Ouvrir la fiche ».
2. Le clic sur un geste montre la commande exacte avec `CommandHint`, sans rien exécuter.
3. Un geste sans commande côté méthode n'apparaît pas : « Lever le blocage » reste absent tant qu'aucune
   commande ne le fait.
4. La même liste de gestes sert à la carte « Gestes selon l'étape » de la page d'une fiche.

## Critères d'acceptation

- [x] Le menu d'une idée libre propose « Groomer », « Marquer prête » et « Ouvrir la fiche » ; celui d'une
  fiche bloquée propose « Parker » et « Ouvrir la fiche ».
- [x] Le menu d'une fiche livrée ne propose que « Ouvrir la fiche ».
- [x] Le clic sur un geste montre sa commande, sans rien exécuter.
- [x] Un test vérifie que chaque commande montrée existe côté méthode, et qu'aucun geste refusé par la
  méthode n'est offert.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Fiches : http://localhost:5273 → Fiches → le menu « ⋯ » d'une idée
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuve d'écran : `docs/pr-evidence/20261128094956152/gestes-before.jpg` → `gestes-after.jpg` (menu d'une fiche bloquée, « Parker » montre sa commande)

## Notes / décisions

- 2026-11-28 — Fiche née de la comparaison maquette ↔ app demandée par le PO.
- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. La carte « Gestes selon l'étape » se livre avec la page d'une fiche, si elle n'existe pas encore.
- 2026-11-29 — Décision du pilote après revue adverse : « Parker » n'est offert qu'à une fiche bloquée. La
  méthode refuse de parker une idée jamais groomée ou une fiche prête (règle « tenter avant de parker »).
  La maquette le montrait sur toute idée, avec une commande que la méthode rejette. Prouvé sur une copie
  jetable du dépôt : idée bloquée, code 0 ; idée libre, code 1 ; fiche prête, code 1. Si le PO veut parker
  d'un clic une idée libre, c'est la méthode qui doit l'accepter : une story à part.
- 2026-11-29 — Livrée. « Groomer » est offert à toute idée libre, avec ou sans objectif. Il paraît deux fois pour une idée libre : en bouton de ligne et dans le menu, comme dans la maquette. La carte « Gestes selon l'étape » de la page d'une fiche lit la même liste.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 625 tests (après fusion du main) |
| Revue adverse | ✅ ezk-reviewer GO (2 passes : NO-GO sur « Parker », corrigé) |
| Before / after (UI) | ✅ [avant](../../docs/pr-evidence/20261128094956152/gestes-before.jpg) → [après](../../docs/pr-evidence/20261128094956152/gestes-after.jpg) |
