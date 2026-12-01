> 🗎 Rendu de la fiche [features/20261130184138720_qui-a-livre-verdict-ancien-gestes-recette.md](../done/20261130184138720_qui-a-livre-verdict-ancien-gestes-recette.md)

# 20261130184138720 — Quatre données de plus à l'écran : qui a livré une version, le verdict des anciennes revues, les gestes d'une recette

**En clair.** Quatre endroits disent encore « non publié » ou restent sans bouton, alors que l'information existe. Une version ne dit pas qui l'a livrée. Une vieille revue approuvée n'affiche pas son verdict. Une recette n'a ni « Vérifier la recette » ni « Ouvrir le dossier ». On les ferme.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Il ne change rien lui-même : pour un réglage, il
MONTRE la commande de la méthode à lancer. Un bouton n'existe que si cette commande existe et aboutit.

## Contexte / Problème

- **Version, « Qui l'a livrée »** : la page dit « non publié ». La méthode publie pourtant les sprints et les
  sessions, avec les fiches que chacun a livrées ou citées. Les fiches d'une version sont connues.
- **Revue adverse d'une fiche ancienne** : les revues écrites avant le 29 novembre portent `status: approved` ou
  `changes-requested`, sans champ `verdict`. La méthode impose elle-même l'accord entre les deux (`approved` va
  avec GO, `changes-requested` avec NO-GO). L'écran dit pourtant « verdict : non publié ».
- **Recette** : la maquette pose « Vérifier la recette » (`/ezk-chef check <id>`) et « Ouvrir le dossier » ;
  le catalogue pose « Proposer une recette » (`/ezk-chef suggest`). L'app n'en montre aucun.

## Proposition

1. **Version** : le bloc liste les sprints et les sessions qui ont livré des fiches de cette version, par
   recoupement des données publiées. Chaque ligne ouvre son sprint ou sa session. Si le recoupement ne couvre
   qu'une partie des fiches, le bloc le dit (« N fiches sur M reliées à un sprint »). Aucune ligne n'est inventée.
2. **Verdict ancien** : `ezk backlog show --json` publie `verdict: GO` pour une revue `approved` sans verdict, et
   `NO-GO` pour `changes-requested`. Un champ dit que le verdict est déduit du statut. L'écran affiche la pastille
   et le dit au survol. Relecteur et date restent « non publié ». Un autre statut ne donne aucun verdict.
3. **Recette** : « Vérifier la recette » montre `/ezk-chef check <id>` ; « Ouvrir le dossier » montre la commande
   d'ouverture du dossier, comme « Ouvrir dans l'éditeur » le fait pour un fichier, seulement si la recette est
   implémentée ici. « Proposer une recette » montre `/ezk-chef suggest <rapport.json> <récit.md>`.
   Chaque commande est vérifiée dans le texte du skill avant d'être montrée.

## Critères d'acceptation

- [x] La page d'une version liste les sprints et sessions qui l'ont livrée, par recoupement ; un compte partiel
  est dit ; un test avec des données où une fiche n'est reliée à aucun sprint.
- [x] Une revue `approved` sans verdict affiche GO, « déduit du statut » au survol ; `ready-for-review` n'affiche
  aucun verdict ; un test par cas, côté méthode et côté écran ; le contrat et son exemple sont à jour.
- [x] La page d'une recette montre « Vérifier la recette » avec son identifiant, et « Ouvrir le dossier » si elle
  est implémentée ici ; le catalogue montre « Proposer une recette ».
- [x] Chaque commande montrée existe dans le skill ou la méthode ; la note de livraison cite la ligne qui le prouve.
- [x] Gate complète de la méthode verte ; tests du serveur local verts.
- [x] Capture avant / après : une version, une fiche à vieille revue, une recette, le catalogue.

## Comment vérifier

- `pnpm --dir products/mega-city gate` puis `pnpm build` et `npx vitest run products/cop1/packages/app`
- `ezk backlog show 20261104103403956 --json` (revue `approved` du 4 novembre)
- l'adresse de l'instance de mission control → Versions → v0.23.0 ; Fiches → une fiche du 4 novembre → Revue adverse ; Recettes → une recette
- Preuves d'écran : version [avant](../../docs/pr-evidence/20261130184138720/version-avant.png) / [après](../../docs/pr-evidence/20261130184138720/version-apres.png) · fiche à vieille revue [avant](../../docs/pr-evidence/20261130184138720/fiche-avant.png) / [après](../../docs/pr-evidence/20261130184138720/fiche-apres.png) · page Revue adverse [avant](../../docs/pr-evidence/20261130184138720/revue-avant.png) / [après](../../docs/pr-evidence/20261130184138720/revue-apres.png) · recette [avant](../../docs/pr-evidence/20261130184138720/recette-avant.png) / [après](../../docs/pr-evidence/20261130184138720/recette-apres.png) · catalogue [après](../../docs/pr-evidence/20261130184138720/catalogue-apres.png)

## Notes / décisions

- 2026-11-30 — Fiche née de l'inventaire des boutons et des données de la maquette. Au sprint 33, l'écran refusait
  de tirer un GO d'un statut : on déplace la déduction dans la méthode, qui porte déjà la règle, et on la dit
  à l'écran. À confirmer par le PO.
- 2026-11-30 — Réserves du product-owner virtuel (DoR, GO). Avant de figer la déduction, échantillonner les anciennes revues `approved` et vérifier que l'accord statut / verdict valait déjà à leur date ; sinon la limiter aux revues où il vaut. « Ouvrir le dossier » : une commande réelle, ou pas de bouton, décidé avant de coder. Si le sprint déborde, le volet recette se coupe en premier.
2026-12-01 — Livrée, trois volets. La méthode déduit le verdict d'une vieille revue (schéma 0.1) de son statut : approved donne GO, changes-requested donne NO-GO ; un champ dit que le verdict est déduit. Le relecteur a relu les 68 anciennes revues approved : aucune ne conclut à un refus. L'écran affiche la pastille et dit « déduit du statut » au survol ; relecteur et date restent « non publié ». La page d'une version dit qui l'a livrée : les sprints et les sessions reliés aux fiches de la version, par recoupement des données publiées, avec un compte partiel en clair (« 88 fiches sur 118 reliées à un sprint ») et le repli à cinq sprints. Une recette montre « Vérifier la recette » (/ezk-chef check), « Ouvrir le dossier » (si implémentée ici) et le catalogue « Proposer une recette » (/ezk-chef suggest), chacune vérifiée dans le texte du skill ; mission control les montre, ne les lance pas. Écart assumé : « Proposer une recette » liste des candidats depuis un rapport de sprint, elle ne lit pas le code du projet comme le promet la maquette ; l'écran ne fait pas cette promesse.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ sur l'état fusionné avec main : écran 1167 tests, serveur local 729, gate complète de la méthode 2844 tests et 52 suites |
| Revue adverse | ✅ ezk-reviewer GO ; trois retouches après revue (corps de fiche gardé si sa revue est mal formée, chemin de dossier échappé, accord du nombre) |
| Before / after (UI) | version [avant](../../docs/pr-evidence/20261130184138720/version-avant.png) / [après](../../docs/pr-evidence/20261130184138720/version-apres.png) · fiche à vieille revue [avant](../../docs/pr-evidence/20261130184138720/fiche-avant.png) / [après](../../docs/pr-evidence/20261130184138720/fiche-apres.png) · revue [avant](../../docs/pr-evidence/20261130184138720/revue-avant.png) / [après](../../docs/pr-evidence/20261130184138720/revue-apres.png) · recette [avant](../../docs/pr-evidence/20261130184138720/recette-avant.png) / [après](../../docs/pr-evidence/20261130184138720/recette-apres.png) · catalogue [après](../../docs/pr-evidence/20261130184138720/catalogue-apres.png) |
