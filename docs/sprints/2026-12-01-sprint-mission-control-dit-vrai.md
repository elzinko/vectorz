# Rapport de sprint — mission-control-dit-vrai

## En clair

Le sprint **mission-control-dit-vrai** n'est pas daté : aucun point de passage `sprint-mission-control-dit-vrai-checkpoint` ne le borne dans le journal de supervision. Durée, jetons et fiches livrées sont donc non mesurés ; son lot scellé suit.

> Un seul gate_reached par sprint dans le journal — pas de ventilation par étape (BDD/archi/TDD/gate/revue/PR) dans ce MVP : total du sprint seulement.

## En-tête

- **Numéro** : 105
- **But** : Mission control dit vrai
- **Branche** : claude/ezk-backlog-list-1886f5

## Lot scellé

- `20261201120000303` — Lancé depuis un worktree, mission control lit quand même le dossier principal du projet (local 2c4078f3) — **livrée**
- `20261201120000304` — Quand la méthode tarde à répondre, mission control garde les dernières fiches lues ou dit « indisponible », jamais « 0 fiche » (local ba9c7111) — **livrée**
- `20261104204526516` — Une commande vérifie que le serveur de mission control sert ce que la méthode publie, projet par projet (local f502bca0) — **livrée**
- `20261129191420785` — `ezk board show --json` sépare le titre d'une fiche livrée de sa référence d'intégration (local 3a40da75) — **livrée**
- `20261128120000209` — Le compte rendu de sprint compte les intégrations locales au lieu d'écrire « 0 PR mergée » (local 5a5c3faa) — **livrée**
- `20261201102628614` — Chaque sprint est daté par l'outil lui-même, même sans serveur de supervision (local c98f0e6c) — **livrée**
- `20261129191418574` — `ezk retro captures --json` publie la mesure de chaque proposition (local e0d0a17e) — **livrée**
- `20261201101156298` — Le verdict déduit d'une revue se lit sans survol (lecteur d'écran, clavier, tactile) (local da9ef1c2) — **livrée**
- `20261128120000206` — Au grooming d'une fiche d'écran, chaque donnée dessinée est reliée au champ publié qui la fournit (local 6ea00014) — **livrée**
- `20261128120000201` — La vérification des fiches refuse une fiche livrée sans sa section « Critères d'acceptation » (local a0372b50) — **livrée**
- `20261201120000302` — L'Annuaire de la méthode se lit dans la page Process, à côté du déroulé (local 8abdd042) — **livrée**
- `20261128111349544` — Le lint racine est rouge sur main : 34 erreurs dans le serveur local de mission control (local df543278) — **livrée**

## Détail

- **Mesures** : non mesurées — durée, jetons, fiches livrées, blocages et retouches demandent un point de passage de supervision.

_Rapport généré le 2026-12-01T16:40:37.414Z — schéma `sprint-report@0.1`._
