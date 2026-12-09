---
id: "20261209070145678"
title: "Une seule page Règles : « Loi » change de nom et réunit les règles en vigueur et le catalogue"
type: feature
priority: P1
product: cop1
milestone: board
version:
labels: [theme:mission-control]
status: ready
pr:
evidence: before-after
created: 2026-12-09
---

# 20261209070145678 — Une seule page Règles

**En clair.** Mission control liste les règles à deux endroits. La page Loi montre les 29 règles qui
s'appliquent au projet. L'onglet Règles de l'Annuaire montre les 98 règles du catalogue. Le PO a
demandé trois fois la différence entre les deux. La proposition : une seule page, nommée « Règles »,
avec un bouton à deux positions, « En vigueur ici · 29 » et « Tout le catalogue · 98 ». Une liste,
deux filtres : la question ne se pose plus.

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`). La
page Loi est `LawView.tsx` ; l'onglet Règles de l'Annuaire vit dans `AnnuaireTabs.tsx` ; le menu est
dans `Board.tsx`. Une règle **en vigueur** s'applique au projet : installée par son profil, lue au
démarrage par un skill, ou propre au projet.

## Contexte / Problème

- Constaté le 2026-12-08 sur vectorz : 98 règles au catalogue, dont 29 en vigueur (10 installées et
  19 lues au démarrage). Les 69 autres sont dans un paquet que le profil ne prend pas (50) ou dans
  aucun paquet (19).
- Les deux listes montrent les mêmes règles sous deux angles. L'en-tête de l'onglet Règles explique
  déjà l'écart. Le PO a pourtant reposé la question le 11 novembre, deux fois, puis le 8 décembre :
  le problème est la double liste, pas l'explication.
- Le PO, le 2026-12-08 : la Loi du projet « devrait plutôt s'appeler Règles ».

## Valeur

Une règle se cherche à un seul endroit. Le lecteur voit d'abord ce qui le concerne, et ouvre le
catalogue d'un clic quand il veut savoir ce qu'il pourrait activer. Le mot « Loi », qui demandait
une définition, disparaît du menu. C'est l'objectif « Mission control lisible ».

## Proposition

- Le menu du projet dit « Règles » au lieu de « Loi ». Le fil d'Ariane suit.
- La page s'ouvre sur « En vigueur ici » : le contenu actuel de la page Loi, inchangé.
- « Tout le catalogue » montre toutes les règles. Chaque ligne dit en mots son effet sur le projet :
  s'applique, paquet non pris, ou dans aucun paquet. Les filtres d'effet de l'onglet actuel suivent.
- L'onglet Règles de l'Annuaire disparaît. L'Annuaire garde ses cinq autres onglets.
- Tout lien qui ouvrait cet onglet ouvre la page Règles sur « Tout le catalogue ». Une catégorie
  d'ouverture reste appliquée comme filtre.
- La table des paquets reste en bas de la page.

## Critères d'acceptation

- [ ] Le menu du projet et le fil d'Ariane disent « Règles » ; « Loi » n'apparaît plus comme titre de
  page ni comme entrée de menu.
- [ ] La page s'ouvre sur « En vigueur ici · N » et montre les mêmes règles que la page Loi d'avant.
- [ ] « Tout le catalogue · M » montre toutes les règles publiées, chacune avec son effet sur le
  projet en mots.
- [ ] N et M sont les comptes que publie la méthode, pas un recomptage de l'écran.
- [ ] L'Annuaire n'a plus d'onglet Règles. Chaque lien qui l'ouvrait mène à la page Règles sur le
  catalogue, filtré sur sa catégorie quand il en porte une.
- [ ] Les tests du web couvrent ces points et la gate de cop1 est verte.

## Comment vérifier

```bash
ezk law show --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).comptes))'
pnpm --dir products/cop1/packages/web typecheck
pnpm --dir products/cop1/packages/web test -- LawView AnnuaireView ProcessTabs ObjetPages Board
pnpm cop1:dev   # puis Règles d'un projet
```

- À l'écran : les deux compteurs du bouton égalent les comptes imprimés par la première commande.
- Process › L'annuaire : plus d'onglet Règles. Depuis la page d'une règle, le retour mène à Règles.
- Captures avant / après dans `docs/pr-evidence/20261209070145678/`.

## Données affichées et leur source

| donnée affichée | commande et champ publiés | statut |
|---|---|---|
| compteur « En vigueur ici » | `ezk law show --json` → `comptes.partout` + `comptes.demarrage` + `comptes.projet` | publié |
| compteur « Tout le catalogue » | `ezk law show --json` → `comptes.total` | publié |
| règle : titre, niveau, catégorie | `ezk law show --json` → `regles[].titre`, `.niveau`, `.categorie` | publié |
| effet sur le projet | `ezk law show --json` → `regles[].portee` | publié |
| paquet d'une règle, table des paquets | `ezk law show --json` → `regles[].bundles`, `objets[]` de type `bundle` | publié |

## Glossaire

- `paquet` — un groupe de règles de la méthode (un « bundle »). Un profil choisit ses paquets.
- `profil` — la sélection de paquets, de skills et d'agents qu'un projet installe.

## Notes / décisions

- 2026-12-08 : piste proposée au PO, maquette « Règles » du canevas « Process et Règles »
  (`https://claude.ai/artifact/LQT7WeMUZrP38X49ojq1T7`). Validée le 2026-12-09 (« Oui, les fiches »).
- L'identifiant interne de la vue (`law`) peut rester : seul le libellé change pour le lecteur.
- Voisine, pas doublon : la fiche « Un seul lecteur de la loi du projet » réunit deux commandes de la
  méthode ; celle-ci réunit deux écrans.
- Taille : une surface (l'écran), six critères. Tient dans un sprint.
- 2026-12-09 : priorité P1 confirmée par le PO ; deuxième du lot Process et Règles.
