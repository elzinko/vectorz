---
id: "20261128121934478"
title: "La lecture des fichiers de la méthode se limite au dossier de la méthode"
type: feature
priority: P3
product: cop1
milestone: qualite
version:
labels: [theme:mission-control, fichiers, securite]
status: idea
blocked:
depends: []
pr:
evidence: none # une garde du serveur local, aucun écran modifié
created: 2026-11-28
---

# 20261128121934478 — La lecture des fichiers de la méthode se limite au dossier de la méthode

**En clair.** Mission control sait afficher un fichier Markdown de la méthode, par exemple la fiche d'un
agent. Aujourd'hui cette lecture couvre tout le dépôt qui porte la méthode, pas seulement son dossier. On
la limite au dossier de la méthode.

**Si tu arrives frais.** Le daemon est le petit serveur local de mission control. Il lit un fichier
Markdown par une route gardée : seuls les fichiers `.md` sous la racine du projet ou sous « la méthode » se
lisent. Il n'écoute qu'en local, et aucune page web tierce ne peut lire sa réponse.

## Contexte / Problème

Relevé par la revue adverse du 28 novembre sur la fiche « Un fichier Markdown du projet ou de la méthode se
lit dans mission control ». Le daemon prend pour « la méthode » la racine du dépôt git qui porte la commande
`ezk`. Tout fichier `.md` de ce dépôt se lit donc : des notes de travail d'autres sessions, des captures
de rétro, les fichiers d'aide des dépendances. Le risque est faible : la lecture est locale et en lecture
seule. Mais la porte est plus large que son nom.

## Proposition

Le daemon repère le dossier de la méthode lui-même : le dossier qui porte son registre de commandes. La
lecture « méthode » ne sort plus de ce dossier. Les chemins publiés par la méthode restent lisibles tels
quels.

## Critères d'acceptation

- [ ] Le fichier d'un agent ou d'une compétence publié par la méthode se lit toujours.
- [ ] Un fichier `.md` du même dépôt, hors du dossier de la méthode, est refusé ; un test le prouve avec de
  vrais fichiers.
- [ ] La limite du lien dur est écrite dans le commentaire de la garde : le poser demande déjà un accès en
  écriture au disque.

## Comment vérifier

- `npx vitest run products/cop1/packages/app`

## Notes / décisions

- 2026-11-28 — Fiche de suite de la revue adverse. Non bloquante : la revue a rendu GO.
