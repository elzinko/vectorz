> 🗎 Rendu de la fiche [features/20261209070145541_process-vue-d-ensemble-compte-par-phase.md](../done/20261209070145541_process-vue-d-ensemble-compte-par-phase.md)

# 20261209070145541 — Process : un compte par phase, le détail au zoom

**En clair.** L'onglet « Le déroulé » de la page Process empile un schéma et cinq blocs. Le PO le
trouve devenu un fourre-tout. La proposition : chaque phase du schéma dit seulement « 4 étapes ·
60 fiches » ; ses étapes et ses flèches internes n'apparaissent qu'au zoom. Les cinq blocs partent,
parce que leur contenu existe déjà sur une autre page. On lit le flux d'un coup d'œil, et on creuse
en cliquant.

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`). Le
schéma est `ProcessMap.tsx` ; l'onglet « Le déroulé » est rendu par `ProcessView.tsx`. Une **phase**
est une boîte du schéma : le backlog, le sprint, la rétro. Une **étape** est une case dans une phase.

## Contexte / Problème

- Constaté le 2026-12-01 sur la maquette, puis à l'écran le 2026-12-08. Sous le schéma, l'onglet
  montre « Mes fiches par statut », « Qui appelle qui », « Livrer une version », « Équipe — niveau »
  et « Étapes de chaque compétence ».
- Chacun de ces blocs redit une autre page. Les statuts sont sur la page Fiches. Qui appelle qui est
  dans l'Annuaire et la Carte de la méthode. La livraison est sur la page Versions. Les niveaux sont
  dans Configuration › Niveaux. La liste des étapes est le schéma lui-même.
- À la vue d'ensemble, chaque phase dessine déjà ses petites cases numérotées et ses boucles. Le PO :
  « inutile de montrer les 4 petits carrés, il suffit de dire qu'il y a 4 étapes et le nombre de
  fiches ».
- Retour du PO à l'écran, le 2026-12-08 : « on ne doit pas garder les flèches internes quand il n'y a
  pas de cases affichées dans un bloc ».

## Valeur

L'onglet répond à une seule question : où en est le flux ? Le lecteur voit le stock de chaque phase
sans compter les cases. Il garde une seule place pour chaque information, au lieu de deux qui
peuvent diverger. C'est l'objectif « Mission control lisible ».

## Proposition

- **Vue d'ensemble.** Chaque phase montre « N étapes · M fiches ». Le backlog compte les fiches
  idée et prêtes. Le sprint compte les fiches en sprint et en revue. La rétro montre ses étapes
  seules : la méthode ne rattache aucune fiche à cette phase. L'archive n'est plus dessinée.
- **Zoom.** Un clic sur une phase montre ses étapes et ses boucles internes, ensemble. Rien de cela
  n'est dessiné avant le zoom.
- **Retrait.** Les cinq blocs listés plus haut quittent l'onglet. Le texte d'ouverture reste.
- **Pas d'invention.** Fiches non lues, ou plan illisible : le compte de fiches disparaît, il ne
  devient jamais 0.
- Une première version est commitée, jamais relue ni poussée, sur la branche locale
  `feat/20261209070145541-process-compte-par-phase` (commit `59338ffd`). Elle date d'avant les
  onglets de Process : elle se reporte sur `main` dans l'onglet « Le déroulé », en gardant l'onglet
  « L'annuaire » intact. On part de ce brouillon, on ne recode pas tout.

## Critères d'acceptation

- [x] À la vue d'ensemble, chaque phase du flux montre « N étapes · M fiches ». M égale le nombre de
  fiches que montre la page Fiches filtrée sur les étapes de cette phase, fiches parkées exclues.
- [x] La rétro montre son nombre d'étapes, sans compte de fiches.
- Hors de cette fiche : l'archive n'est plus dessinée. C'est l'objet de la fiche
  [L'archive sort du schéma du process](../done/20261209202801520_archive-hors-du-schema-process.md) ; ici,
  l'archive reste dessinée comme outil (scission demandée par la revue adverse du 2026-12-09).
- [x] À la vue d'ensemble, aucune case d'étape ni boucle interne n'est dessinée. Au zoom sur une
  phase, ses cases et ses boucles internes apparaissent ensemble.
- [x] L'onglet « Le déroulé » ne montre plus les cinq blocs retirés. L'onglet « L'annuaire » est
  inchangé.
- [x] Sans fiches lues, une phase montre « N étapes » seul, jamais « 0 fiche ».
- [x] Les tests du web couvrent ces points et la gate de cop1 est verte.

## Comment vérifier

```bash
pnpm --dir products/cop1/packages/web typecheck
pnpm --dir products/cop1/packages/web test -- ProcessMap ProcessView ProcessTabs
pnpm cop1:dev   # puis Process d'un projet, onglet « Le déroulé »
```

- À l'écran : compare le compte du backlog avec la page Fiches filtrée sur « idée » et « prête ».
- Clique sur « Le sprint » : les cases et les boucles d'échec apparaissent. Reviens à la vue
  d'ensemble : elles disparaissent ensemble.
- Captures avant / après dans `docs/pr-evidence/20261209070145541/` :
  - Avant : ![Le déroulé avec ses cinq blocs et les cases à la vue d'ensemble](../../docs/pr-evidence/20261209070145541/process-before.png)
  - Après : ![Le déroulé réduit au schéma, un compte par phase](../../docs/pr-evidence/20261209070145541/process-after.png)
  - Après, zoom sur « Le sprint » : ![Les cases et les boucles du sprint au zoom](../../docs/pr-evidence/20261209070145541/process-zoom-after.png)

## Données affichées et leur source

| donnée affichée | commande et champ publiés | statut |
|---|---|---|
| phases, étapes, liens et boucles | `ezk process show --json` → `skills[].etapes[]`, `skills[].outil`, `liens[]`, `boucles[]` | publié |
| nombre d'étapes d'une phase | `ezk process show --json` → `skills[].etapes[]` (leur nombre) | publié |
| nombre de fiches d'une phase | `ezk board show --json` → `actives[].status`, `actives[].enCours` | publié |
| fiches par étape fine | aucun : la méthode ne suit pas une fiche au grain de l'étape | retiré |
| les cinq blocs | Fiches, Annuaire, Carte, Versions, Configuration › Niveaux | retiré |

## Notes / décisions

- 2026-12-08 : le PO a validé ce modèle de zoom à l'écran ; la maquette est le canevas « Process et
  Règles » (`https://claude.ai/artifact/LQT7WeMUZrP38X49ojq1T7`).
- Un compte par étape fine demanderait à la méthode de suivre la position d'une fiche dans le
  sprint. C'est une autre fiche, côté méthode, pas un réglage d'écran.
- Taille : une surface (l'écran), six critères. Tient dans un sprint.
- 2026-12-09 : priorité P1 confirmée par le PO ; première du lot Process et Règles (ordre 1, 2, 3).


## Validation

| Modalité | Statut |
|---|---|
| Gate locale (typecheck + tests web + lint) | ✅ |
| Revue adverse ezk-reviewer | ✅ GO |
| Before / after (UI) | ✅ docs/pr-evidence/20261209070145541/ |
