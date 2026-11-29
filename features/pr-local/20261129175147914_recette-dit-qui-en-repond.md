> 🗎 Rendu de la fiche [features/20261129175147914_recette-dit-qui-en-repond.md](../done/20261129175147914_recette-dit-qui-en-repond.md)

# 20261129175147914 — La page d'une recette dit qui en répond

**En clair.** Sur la maquette, la page d'une recette a un bloc « Qui en répond » : l'agent qui la garde et les
règles qu'elle doit suivre. Ce bloc manque dans l'app. La méthode publie déjà ces deux informations. On pose
le bloc, et on met ingrédients et ustensiles côte à côte.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Une recette est une fiche de savoir-faire
réutilisable, rangée dans `recipes/`. Un agent, `ezk-chef`, vérifie qu'une recette est bien formée.

## Contexte / Problème

Relevé du contrôle final du 29 novembre. La page d'une recette montre « En-tête », « Le corps » et « Où elle
est implémentée » (`RecipePage.tsx`). Le bloc « Qui en répond » de la maquette est absent.

Ce que la méthode publie, vérifié par commande :

- `ezk law show --json` rend 7 règles de catégorie `recipe`. Chacune dit qui la vérifie :
  `verifieePar: ["ezk-chef"]`. Le gardien et les règles sont donc publiés. Le serveur local relaie déjà cette
  lecture (`/api/law/<projet>`).
- `ezk recipes show <id> --json` ne dit rien du gardien ni du point d'entrée.
- Le point d'entrée de la maquette est la compétence `/ezk-chef`. Aucune sortie de la méthode ne relie une
  recette à cette compétence : le lien n'existe que dans le texte de sa description.

Côté forme : le corps est rendu section par section, sur une colonne. La maquette met « Ingrédients » et
« Ustensiles » côte à côte. Dans `recipes/`, 8 recettes ont une section « Ingrédients » et 7 une section
« Ustensiles ».

La maquette pose aussi un bouton « Vérifier la recette ». Vérifier une recette est le travail de l'agent
`ezk-chef` dans une session. Aucune commande `ezk` ne le lance : le bouton n'est pas demandé.

## Proposition

1. **Le bloc « Qui en répond »**, entre « En-tête » et « Le corps », avec trois lignes :
   - **Gardien** : l'agent que la méthode nomme comme vérificateur des règles de la catégorie recette. Son nom
     ouvre la page de l'agent.
   - **Règles** : « 7 règles de la catégorie recette », compté sur la liste publiée. Le lien ouvre l'Annuaire,
     onglet Règles, filtré sur cette catégorie.
   - **Point d'entrée** : « non publié », avec une infobulle qui dit pourquoi.
2. Si la lecture de la loi échoue, le bloc dit « non publié » avec la raison. Le reste de la page s'affiche.
3. **Ingrédients et ustensiles côte à côte**, quand la recette porte les deux sections. Sinon le corps reste
   sur une colonne, dans l'ordre publié. Sur un écran étroit, les deux colonnes s'empilent.
4. Pas de bouton « Vérifier la recette ».

## Critères d'acceptation

- [x] La page d'une recette affiche « Qui en répond » avec le gardien lu dans la loi publiée ; un clic ouvre
  la page de l'agent. Un test le vérifie.
- [x] Le compte des règles égale le nombre de règles de catégorie `recipe` publiées ; le lien ouvre l'Annuaire
  filtré, qui en liste autant.
- [x] « Point d'entrée » affiche « non publié » : aucun nom de compétence n'est écrit en dur dans l'écran.
- [x] Loi illisible ou méthode plus ancienne : le bloc dit « non publié » avec la raison, la page reste lisible.
- [x] Une recette avec « Ingrédients » et « Ustensiles » les montre côte à côte ; une recette sans ces
  sections garde une colonne. Un test couvre les deux cas.
- [x] Capture avant / après jointe, sur une recette complète.

## Comment vérifier

- vue Recette : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Recettes → une recette « prête »
- `ezk law show --json` : les règles de catégorie `recipe` et leur `verifieePar`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : recette complète [avant](../../docs/pr-evidence/20261129175147914/complete-avant.png) / [après](../../docs/pr-evidence/20261129175147914/complete-apres.png) · [écran étroit](../../docs/pr-evidence/20261129175147914/complete-etroit.png) · [recette incomplète, après](../../docs/pr-evidence/20261129175147914/incomplete-apres.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Le gardien est déduit de `verifieePar`. Si un jour deux agents vérifient ces règles, le bloc les
  nomme tous les deux. Il n'en choisit pas un.
- 2026-11-29 — Incertitude : la ligne « Point d'entrée » restera « non publié » tant que la méthode ne relie
  pas la famille recette à sa compétence. La fiche
  [Le graphe de la méthode en un contrat compilé](../20261114131614982_graphe-de-la-methode-en-contrat-compile.md)
  note déjà que la recette n'est pas un nœud du graphe. Au pilote de dire si une ligne « non publié » vaut
  mieux qu'une ligne absente.
- 2026-11-29 — Les sept règles sont classées « orphelines » par la méthode : dans aucun paquet. Le bloc les
  compte quand même, c'est la vérité publiée.
- 2026-11-29 — Hors de cette fiche, réservé au PO : le schéma « Le concept » en cartes, le chemin du dossier
  de travail montré comme source.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE, après précision sur le lien « Règles ». Aujourd'hui le filtre de catégorie de l'Annuaire est un état local (`AnnuaireTabs.tsx`), personne ne peut l'ouvrir déjà réglé : la story ajoute cette catégorie de départ, c'est un petit changement de plus dans `AnnuaireTabs.tsx` / `AnnuaireView.tsx`.
- 2026-11-29 — [ezk-pm] Décision : la ligne « Point d'entrée » reste, écrite « non publié » avec son infobulle. Une ligne absente cacherait le trou ; la voir donne sa raison à la fiche du graphe de la méthode. À CONFIRMER PAR LE PO.
- 2026-11-29 — [ezk-pm] Vague 3, voie libre (aucun autre fichier partagé).
2026-11-29 — Livrée. Le gardien et le compte de règles viennent de la loi publiée (`ezk law show --json`, règles de catégorie `recipe`) ; le lien ouvre l'Annuaire, onglet Règles, filtré sur cette catégorie, et montre le nombre annoncé. « Point d'entrée » reste « non publié » : la méthode ne relie pas une recette à sa compétence. Écart entre la fiche et la maquette, à confirmer par le PO : le bloc est placé en dernier, comme la maquette, et non entre l'en-tête et le corps comme l'écrivait la fiche. Non repris de la maquette, faute de donnée ou de commande : le schéma « Le concept » en cartes, le bouton « Vérifier la recette », les étapes en cases à cocher.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, 980 tests (après fusion de main) |
| Revue adverse | ✅ ezk-reviewer GO (mutation rejouée : passer une autre catégorie au lien fait rougir deux tests) |
| Before / after (UI) | [recette complète, avant](../../docs/pr-evidence/20261129175147914/complete-avant.png) · [après](../../docs/pr-evidence/20261129175147914/complete-apres.png) · [écran étroit](../../docs/pr-evidence/20261129175147914/complete-etroit.png) · [recette incomplète, après](../../docs/pr-evidence/20261129175147914/incomplete-apres.png) |
