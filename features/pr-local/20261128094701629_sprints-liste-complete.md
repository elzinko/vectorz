> 🗎 Rendu de la fiche [features/20261128094701629_sprints-liste-complete.md](../done/20261128094701629_sprints-liste-complete.md)

# 20261128094701629 — La page Sprints liste tous les sprints, avec leur numéro, leur but, leur session et leur rétro

**En clair.** La page Sprints ne montre que 5 sprints sur 92, sous un nom technique. La maquette les liste
tous : « Sprint 32 — son but », sa session, et s'il a eu sa rétro. Dès que la méthode publie la liste
complète, l'écran la lit.

**Si tu arrives frais.** Mission control est l'écran de cop1. Il lit ce que la méthode publie et n'invente
rien (ADR-086). Un sprint est un lot de fiches construit d'une traite ; son titre est son but. La maquette
est la référence d'écran du PO : page « Sprints ».

## Contexte / Problème

La page dit elle-même « La méthode ne publie que les 5 derniers sprints sur 92 ». La fiche « Le sprint se
publie avec son numéro continu, son but et sa branche » ajoute au board publié un champ `sprints[]` : la
liste complète, avec numéro, but, début, fin, branche, fichier et fiches livrées. L'écran doit la lire.

## Proposition

1. **La liste** lit `sprints[]` quand la méthode le publie, sinon les 5 derniers comme aujourd'hui. La
   phrase « ne publie que les N derniers » disparaît quand la liste est complète.
2. **Chaque ligne** : « Sprint N — but », date et heure, durée, nombre de fiches, « session ‹branche› »
   (lien vers la page de la session), puce « rétro » ou « sans rétro ».
3. **La rétro d'un sprint** se déduit des captures publiées qui nomment ses sprints. Tant que les captures
   ne nomment pas leurs sprints, la puce dit « rétro : non publié ».
4. **« Afficher plus »** charge la suite ; le compteur dit « N sur M sprints ».

## Critères d'acceptation

- [x] Avec `sprints[]` publié, la page liste tous les sprints, le plus récent d'abord, et le compteur dit
  le vrai total.
- [x] Une ligne affiche « Sprint N — but » et « session ‹branche› » quand ces champs sont publiés ; un
  ancien sprint sans ces champs garde son nom et « session non publiée ».
- [x] La recherche et les filtres portent sur la liste complète.
- [x] Sans `sprints[]` (méthode plus ancienne), l'affichage d'avant est conservé.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Sprints : http://localhost:5274 → Sprints
- `pnpm --dir products/cop1/packages/web exec vitest run`
- `pnpm --dir products/cop1/packages/app exec vitest run`
- Preuve avant / après (sprints) : [avant](../../docs/pr-evidence/20261128094701629/sprints-before.jpg) → [après](../../docs/pr-evidence/20261128094701629/sprints-after.jpg)

## Notes / décisions

- 2026-11-28 — Fiche née de la comparaison maquette ↔ app demandée par le PO.
- 2026-11-28 — Contrôle « prête » (ezk-pm) : GO. Repli sur les 5 derniers sprints quand la liste complète n'est pas publiée.
- 2026-11-28 — Revue adverse (ezk-reviewer) : GO. Sur vectorz, la page liste 93 sprints. Un ancien sprint sans but garde son nom : « Sprint 92 — nom ». La puce de rétro d'un sprint reste « rétro : non publié » : les captures ne nomment pas encore leurs sprints.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web 450 tests · daemon 445 tests · tsc |
| Revue adverse | ✅ GO (ezk-reviewer) |
| Before / after (UI) | docs/pr-evidence/20261128094701629/sprints-before.jpg → docs/pr-evidence/20261128094701629/sprints-after.jpg |
