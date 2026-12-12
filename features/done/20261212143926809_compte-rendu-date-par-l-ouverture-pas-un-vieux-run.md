---
id: "20261212143926809"
title: "Le compte rendu d'un sprint compte depuis son ouverture, pas depuis le run d'une autre session"
type: bug
priority: P1
product: vectorz
milestone:
labels: [observabilite]
status: shipped
blocked:
pr: "local (cd488416)"
evidence: none # plomberie de mesure, aucun écran touché
created: 2026-12-12
---

# 20261212143926809 — Le compte rendu d'un sprint compte depuis son ouverture

## En clair

Le compte rendu d'un sprint peut afficher la durée et les jetons d'une autre soirée. Il prend le
dernier point de passage de supervision du dépôt, même quand ce point date d'avant l'ouverture du
sprint. Le correctif écarte ce point périmé, date le sprint par son ouverture et compte ses jetons
dans cette fenêtre.

## Contexte

Le sprint 110, ouvert le 12 décembre à 13:55, a reçu la fenêtre du 9 décembre, 21:38 → 22:43. Ce
point de passage vient du run de supervision d'une autre session. Le compte rendu a donc annoncé
65 minutes et 5,8 millions de jetons qui ne sont pas les siens.

Le calcul de la fenêtre cherche d'abord un point de passage au nom du sprint. Faute de nom, il prend
le dernier point du run le plus récent. Il ne vérifie pas que ce point suit l'ouverture du sprint.

Quand aucun point ne date le sprint, le compte rendu se date par l'ouverture. Mais il ne lit pas
les transcripts : les jetons restent « non mesurés », alors que la fiche
[Les jetons d'un sprint sont vraiment mesurés](20261008182705779_adaptateur-cout-tokens-observabilite.md)
sait maintenant les trouver.

## Proposition

1. Un point de passage pris faute de nom, qui se termine avant l'ouverture du sprint, n'est pas le
   sien : la fenêtre part alors de l'ouverture.
2. Un point de passage au nom du sprint garde la priorité, comme avant.
3. Daté par l'ouverture, le compte rendu compte les jetons des transcripts dans cette fenêtre. Sans
   relevé dans la fenêtre, il garde la mention « jetons non mesurés ».
4. Le compte rendu du sprint 110 est régénéré avec la bonne fenêtre.

## Critères d'acceptation

- [x] Un test : le dernier point du run courant, sans le nom du sprint et antérieur à l'ouverture, ne date plus le sprint ; la fenêtre va de l'ouverture à la clôture.
- [x] Le test existant « un checkpoint de supervision garde la priorité sur l'heure d'ouverture » reste vert, inchangé.
- [x] Un test : daté par l'ouverture, avec des relevés dans la fenêtre, le compte rendu donne leurs jetons au grain `sprint` et dit en clair qu'ils sont mesurés.
- [x] Un test : daté par l'ouverture, sans relevé dans la fenêtre, le compte rendu dit « jetons non mesurés », sans faux zéro.
- [x] Le compte rendu du sprint 110 dans `docs/sprints/` ne porte plus la fenêtre du 9 décembre.
- [x] La gate locale est verte.

## Comment vérifier

```bash
pnpm --dir products/mega-city exec vitest run src/sprint-metrics
```

Puis lire `window` et `tokens` dans
`docs/sprints/2026-12-12-sprint-les-jetons-d-un-sprint-sont-vraiment-mesures.json` : la fenêtre
commence le 12 décembre à 13:55.

## Notes

- 2026-12-12 — Trouvé à la clôture du sprint 110. Le PO a dit « Oui, corrige-la ». Fiche écrite
  et passée prête dans la foulée (soupape PO journalisée), sans grooming séparé.
- 2026-12-12 — Livrée. Le sprint 110 est daté du 12 décembre, 13:55 → 14:13, au lieu du 9 décembre. Revue ezk-reviewer : GO. Gate : 2911 tests verts.
