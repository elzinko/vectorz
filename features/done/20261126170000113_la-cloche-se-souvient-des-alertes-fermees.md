---
id: "20261126170000113"
title: "La cloche se souvient des alertes fermées"
type: feature
priority: P3
product: cop1
milestone: board
version:
labels: [theme:mission-control]
status: shipped
blocked:
depends: ["20261114131612944", "20261126170000112"]
pr: "local (9525009e)"
evidence: before-after
created: 2026-11-26
---

# 20261126170000113 — La cloche se souvient des alertes fermées

**En clair.** La cloche de mission control montre une alerte par élément, publiée par `ezk now --json`.
On ne peut pas encore fermer une alerte : il faut un geste d'écriture, côté méthode et côté daemon. Cette
fiche ajoute la croix de fermeture et la mémoire des alertes fermées, pour qu'une alerte fermée ne revienne pas.

**Si tu arrives frais.** Mission control lit ce que la méthode publie et n'écrit rien de lui-même (ADR-086).
Fermer une alerte est une écriture : elle doit passer par une commande de la méthode, que le daemon lance.

## Contexte / Problème

Le POC des alertes (fiche 20261114131612944) publie la liste en lecture seule. Son contrôle « prête »
du 2026-11-26 a sorti la fermeture du périmètre, faute de geste d'écriture dans le daemon.

## Proposition

1. Une commande de la méthode ferme une alerte et la range dans `fermees[]` (fichier local du projet).
2. `ezk now --json` ne republie pas une alerte fermée.
3. Le daemon expose ce geste ; la cloche porte une croix par alerte.

## Critères d'acceptation

- [x] Fermer une alerte l'enlève de `alertes[]` au prochain `ezk now --json`.
- [x] La fermeture survit à un redémarrage du daemon.
- [x] La croix de la cloche lance ce geste, et l'alerte disparaît de l'écran.

## Comment vérifier

- vue Cloche : http://localhost:5273 → cloche de l'en-tête
- preuves d'écran : `docs/pr-evidence/20261126170000113/` (cloche avant, confirmation, après)

## Hors périmètre

- Une alerte qui revient après fermeture parce que son élément a changé (à décider plus tard).

## Notes / décisions

- 2026-11-28 — Contrôle « prête » (ezk-pm) : GO. La commande de fermeture est nommée au build. Une alerte fermée le reste tant que son identifiant existe. Le fichier des fermetures est local, hors git.
- 2026-11-29 — Livrée. C'est la deuxième écriture de mission control, après le pouce de revue. Elle passe par `ezk now close <type> <id>`, montrée à l'écran puis confirmée ; rien ne part avant « Confirmer ». La fermeture est rangée hors de git, dans le dossier git commun du projet : jamais committée ni poussée, partagée par les dossiers de travail du projet. Elle se défait par `ezk now reopen`. Corrigé après revue : `ezk now` publie le nombre d'alertes fermées et la cloche le dit en pied ; deux fermetures simultanées ne se perdent plus (verrou) ; une fermeture ne compte qu'une fois. Limites : une alerte fermée reste masquée si son élément change de raison (hors périmètre de la fiche) ; une alerte rouverte ailleurs reste masquée dans une cloche déjà ouverte jusqu'au rechargement.
