---
type: retro
date: 2026-12-09
theme: "Rétro légère du run « Process et Règles » : les outils qui mentent ou laissent du ménage à la main"
scope: "Les sprints 106 à 108 du 9 décembre (trois fiches mission control, toutes GO et poussées) et deux notes de rétro déposées hors de git"
participants: [architecture, qualite, dev, produit, juge]
sprints: [process-un-compte-par-phase-le-detail-au-zoom, une-seule-page-regles, le-panneau-d-une-etape-mene-aux-definitions]
actions:
  - proposition: "Le compte rendu JSON que la clôture de sprint écrit sort déjà formaté comme le veut le lint du dépôt. Aujourd'hui, chaque clôture rend le lint rouge et oblige à un commit de formatage à part."
    kind: feature
    by: [qualite, dev]
    mesure: "Sur les 5 prochaines clôtures de sprint, 0 lint rouge dû au JSON du compte rendu."
    promesse:
      metrique: formatage-json-compte-rendu
      seuil: { max: 0 }
      fenetre: { n: 5, horloge: clotures }
      depart: { livraison: "20261209213344236" }
      juge: sonde
    status: ✅
    decision: "Retenue par le PO : fiche « le compte rendu de sprint sort formaté » au backlog."
    date: 2026-12-09
  - proposition: "L'enregistrement d'une revue accepte le chemin d'une fiche autant que son numéro, et range toujours la revue sous le numéro. Les deux revues d'octobre déjà rangées dans le mauvais dossier rejoignent leur bonne place."
    kind: feature
    by: [architecture, qualite]
    mesure: "0 dossier « features/reviews/features/ » dans le dépôt, et 0 nouveau dossier de ce nom sur les 5 prochaines revues."
    promesse:
      metrique: revue-dans-mauvais-dossier
      seuil: { max: 0 }
      fenetre: { n: 5, horloge: clotures }
      depart: { livraison: "20261209213344327" }
      juge: sonde
    status: ✅
    decision: "Retenue par le PO : fiche « une revue se range toujours sous le numéro de sa fiche » au backlog."
    date: 2026-12-09
  - proposition: "L'intégration d'une story ne supprime plus la branche de session sur laquelle vit le journal du sprint ouvert. Aujourd'hui, il faut la recréer à la main avant chaque clôture, sinon la clôture ne retrouve pas son journal."
    kind: feature
    by: [architecture, dev]
    mesure: "Sur les 5 prochains runs, 0 branche de session recréée à la main avant une clôture."
    status: ✅
    decision: "Retenue par le PO : fiche « l'intégration garde la branche du journal de sprint » au backlog."
    date: 2026-12-09
  - proposition: "Le rangement d'un document sur la branche principale ne crie plus « échec » quand le commit est bien arrivé : il compare la seule première ligne du sujet, et il accepte un corps de message à part."
    kind: feature
    by: [qualite, produit]
    mesure: "0 annonce « LOCAL-FAILED » alors que le commit est sur la branche principale, sur les 5 prochains rangements."
    status: ✅
    decision: "Retenue par le PO : fiche « plus de faux échec au rangement d'un document » au backlog."
    date: 2026-12-09
  - proposition: "Ajouter le cas de ce run à la fiche existante « Le portier retient pour le run un passage outre déjà accordé » : la même alerte sur le même ancien dossier de travail est revenue aux trois ouvertures de sprint, contournée trois fois à la main. Puis la groomer, puisqu'elle se répète."
    kind: action
    by: [produit, dev]
    mesure: "La fiche porte le cas daté du 2026-12-09 et passe « prête » avant le prochain run autonome."
    status: ✅
    decision: "Retenue par le PO : cas du 2026-12-09 ajouté à la fiche du portier, à groomer avant le prochain run autonome."
    date: 2026-12-09
---

**En clair :** les trois fiches du run sont livrées et poussées ; rien n'a cassé à l'écran. Ce qui a coûté, ce sont des outils de la méthode qui laissent du ménage à la main ou annoncent un faux résultat. Cette rétro propose quatre corrections d'outil et un ajout à une fiche déjà ouverte, toutes en attente de ta décision.

> Rétro légère : un seul agent a porté les quatre lentilles et le juge, depuis le contexte du run. Les lentilles ne sont donc pas indépendantes (round-robin dégradé). Tiens-en compte en tranchant.

## 1 · Les faits de départ

- Après chaque clôture de sprint, le lint du dépôt est rouge. Le fichier JSON du compte rendu sort mal formaté. Deux commits de formatage à part ont été nécessaires (sprints 107 et 108).
- L'enregistrement de la revue du sprint 107 a reçu le chemin de la fiche au lieu de son numéro. Il a créé un dossier au mauvais nom. Ce dossier existait déjà dans la branche principale avec deux revues d'octobre. En rangeant, l'agent les a supprimées, puis restaurées avant l'intégration.
- Après la livraison d'une fiche, un `git add` sur tout le dossier des fiches a échoué sur un fichier ignoré. La chaîne de commandes s'est arrêtée sans message visible, parce que la sortie était filtrée. La livraison du sprint 108 a dû être rejouée.
- L'intégration d'une story supprime la branche de session. Or le journal du sprint est rangé sous le nom de cette branche. Il a fallu la recréer à la main avant chaque clôture.
- À chaque ouverture de sprint, le portier a levé la même alerte sur un ancien dossier de travail, sans rapport avec le run. L'agent est passé outre trois fois, en journalisant la raison.
- Note déposée le 9 décembre : le rangement d'un document sur la branche principale annonce « LOCAL-FAILED » alors que le commit est bien arrivé.
- Note déposée le 1er décembre : deux données fausses sur la vue d'ensemble d'un autre projet.

## 2 · Tour 1 — chaque lentille propose

- **Architecture** : le journal de sprint ne doit pas dépendre d'une branche qu'un autre outil supprime. L'enregistrement des revues doit ranger sous un seul nom, quel que soit ce qu'on lui donne.
- **Qualité** : un outil de la méthode ne doit jamais rendre le lint rouge tout seul. Un outil qui annonce un échec après un succès pousse à réessayer pour rien.
- **Dev** : formater le JSON au moment où on l'écrit. Ne plus supprimer la branche de session à l'intégration.
- **Produit** : l'alerte répétée du portier coûte une décision à chaque sprint. Une fiche existe déjà ; il faut la nourrir et la groomer, pas en créer une autre.

## 3 · Tour 2 — confrontation et convergence

- Les propositions « journal » et « branche supprimée » fusionnent : on garde la correction côté intégration, qui ne touche pas au format du journal.
- Le `git add` filtré est écarté comme proposition. C'est un cas de la règle déjà en vigueur « un tuyau garde le code de sortie » : la sortie filtrée a caché l'échec. La correction est la discipline déjà écrite, pas un outil de plus. Il est suivi au point 6.
- La note du 1er décembre est écartée : son second point est déjà corrigé (la coupe ne compte plus que les fiches livrées) et une fiche ouverte couvre le cas. Son premier point était un éclair d'affichage, pas une donnée fausse.
- Toutes les propositions sont des `feature` : chaque symptôme s'est répété dans le run, et une règle de discipline ne l'aurait pas éteint, car l'outil fait la faute lui-même.

## 4 · Le juge de cohérence

- Compte rendu formaté : cohérente, aucun doublon trouvé.
- Revue rangée sous le numéro : cohérente, aucun doublon trouvé.
- Branche de session gardée : cohérente avec la règle « une story dans un worktree dédié » ; aucun doublon trouvé.
- « LOCAL-FAILED » à tort : cohérente avec la règle « un tuyau garde le code de sortie », qu'elle prolonge du côté de l'outil.
- Fiche du portier : pas de nouvelle fiche, c'est un enrichissement d'une fiche ouverte. Cohérent.

## 5 · Ce qui est proposé au PO

1. **Compte rendu formaté.** Vécu : lint rouge après les clôtures 107 et 108. Proposition : la clôture écrit un JSON déjà formaté. Mesure : 0 lint rouge dû au compte rendu sur 5 clôtures.
2. **Revue rangée sous le numéro.** Vécu : un dossier au mauvais nom, deux revues d'octobre supprimées puis restaurées. Proposition : accepter un chemin, ranger sous le numéro, déplacer les deux revues d'octobre. Mesure : plus aucun dossier au mauvais nom.
3. **Branche de session gardée.** Vécu : branche recréée à la main trois fois. Proposition : l'intégration ne supprime pas la branche du journal ouvert. Mesure : 0 recréation à la main sur 5 runs.
4. **Plus de faux « échec ».** Vécu : note du 9 décembre. Proposition : comparer la première ligne du sujet, accepter un corps à part. Mesure : 0 faux « LOCAL-FAILED » sur 5 rangements.
5. **Fiche du portier nourrie.** Vécu : trois passages outre sur la même alerte. Proposition : ajouter le cas daté à la fiche ouverte, puis la groomer. Mesure : la fiche est « prête » avant le prochain run autonome.

Aucune règle n'est proposée : rien n'entre dans le catalogue ni dans la couche du projet.

## 6 · Suivi des décisions de la rétro précédente

La rétro du 1er décembre (« Mission control dit vrai ») a retenu une fiche et trois règles.

- **Fiche « le portier distingue les alertes des autres sessions »** : créée, encore à l'état d'idée. Le symptôme est revenu trois fois dans ce run. Il est temps de la construire (proposition 5).
- **Règle « ouvrir le sprint avant de lancer un développeur »** : a tenu. Chaque sprint a été ouvert avant sa branche.
- **Règle « un seul run construit à la fois »** : a tenu. Une autre session a seulement rangé des fiches pendant le run ; aucune gate rouge par surcharge.
- **Règle « arrêter une instance de preuve »** : a tenu. Le serveur d'aperçu et le navigateur ont été arrêtés en fin de run.
- **Règle déjà en vigueur « un tuyau garde le code de sortie »** : un quasi-incident. Une sortie filtrée a caché un `git add` en échec. Rien n'est parti de travers, car l'agent a relu l'historique. Trop tôt pour la retirer.

## 7 · Décisions du PO

| Proposition | Décision | Date |
|---|---|---|
| 1. Compte rendu formaté | ✅ Retenue : fiche au backlog | 2026-12-09 |
| 2. Revue rangée sous le numéro | ✅ Retenue : fiche au backlog | 2026-12-09 |
| 3. Branche de session gardée | ✅ Retenue : fiche au backlog | 2026-12-09 |
| 4. Plus de faux « échec » au rangement | ✅ Retenue : fiche au backlog | 2026-12-09 |
| 5. Fiche du portier nourrie puis groomée | ✅ Retenue : cas ajouté à la fiche, groom avant le prochain run | 2026-12-09 |

## 8 · Glossaire

- **Clôture de sprint** : la commande qui scelle un sprint et écrit son compte rendu (`sprint.sh close`).
- **Lint** : le contrôle automatique du format et du style du code (`pnpm lint`, outil biome).
- **Portier** : le contrôle qui inspecte le dépôt avant d'ouvrir un sprint et alerte sur le travail en cours d'autres sessions.
- **Journal de sprint** : le fichier hors du dépôt qui suit le lot du sprint ouvert, rangé sous le nom de la branche.
- **Round-robin dégradé** : le débat entre lentilles porté par un seul agent, faute d'agents indépendants.
