> 🗎 Rendu de la fiche [features/20261128094701643_un-sprint-journal-session-retro.md](../done/20261128094701643_un-sprint-journal-session-retro.md)

# 20261128094701643 — La page d'un sprint montre son journal, sa session et sa rétro

**En clair.** Sur la page d'un sprint, trois cartes disent « non publié » : Session, Dans le journal, Rétro.
Le journal de supervision et les captures de rétro existent pourtant. On branche ces trois cartes.

**Si tu arrives frais.** Le journal de supervision note les moments d'un lancement : démarrage, fin de
sprint, reprise, fin. Le daemon de mission control le lit déjà. Une rétro laisse une capture datée.
Mission control n'invente rien (ADR-086). La maquette est la référence d'écran du PO : page « Un sprint ».

## Contexte / Problème

La maquette montre, pour un sprint : sa session (branche, type de lancement), quatre lignes de journal
(« 11:41 Lancement », « 11:44 Fin de sprint », « Reprise », « Fin du lancement »), et sa rétro (faite ou
non, la précédente). L'app affiche « non publié » aux trois endroits.

## Proposition

1. **Dans le journal** : les moments du lancement qui tombent dans la fenêtre du sprint, heure, nom en
   français et détail. Source : le journal de supervision que le daemon lit déjà. Hors fenêtre publiée,
   la carte dit « non publié ».
2. **Session** : la branche publiée du sprint, avec un lien vers la page de la session.
3. **Rétro** : « faite » avec un lien vers la rétro quand une capture nomme ce sprint ; sinon « pas encore
   de rétro ». La ligne « Précédente » nomme la capture précédente.
4. **Compte rendu** : le bouton « Afficher » ouvre le fichier du compte rendu (page « Un fichier
   Markdown »).

## Critères d'acceptation

- [x] La carte « Dans le journal » liste les moments du lancement dans la fenêtre du sprint, dans l'ordre.
- [x] La carte « Session » nomme la branche publiée et mène à la page de la session.
- [x] La carte « Rétro » dit si une capture couvre ce sprint, d'après les captures publiées.
- [x] Un sprint ancien, sans fenêtre ni branche publiées, garde « non publié ».
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Un sprint : http://localhost:5274 → Sprints → le sprint le plus récent
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuve d'écran : `docs/pr-evidence/20261128094701643/sprint-before.jpg` → `sprint-after.jpg` (sprint 85, qui a des moments de journal)

## Notes / décisions

- 2026-11-28 — Fiche née de la comparaison maquette ↔ app demandée par le PO.
- 2026-11-28 — Contrôle « prête » (ezk-pm) : GO. Le bouton « Afficher » attend la page « Un fichier Markdown » ; sans elle, il est masqué.
- 2026-11-29 — Livrée. Chaque moment du journal porte maintenant son instant (`at`), ajouté côté serveur local. Corrigé après revue : un jalon au nom plus long que celui du sprint nomme un autre sprint et sort du journal. Restent « non publié », faute de publication par la méthode : « faite » (aucune capture ne nomme ses sprints), la fin du lancement, le type de lancement. Les heures sont en temps universel, comme l'en-tête du sprint : à confirmer avec le PO. « Lancer une rétro » appartient à une autre fiche.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 685 tests ; serveur local : build 0 + 489 tests (après fusion du main) |
| Revue adverse | ✅ ezk-reviewer GO |
| Before / after (UI) | ✅ [avant](../../docs/pr-evidence/20261128094701643/sprint-before.jpg) → [après](../../docs/pr-evidence/20261128094701643/sprint-after.jpg) |
