---
id: "20261214170235102"
title: "Mission control : un vrai état de chargement à la place de « non publié »"
type: bug
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, design-system, chargement, origine:revue-sprint-117]
status: ready
evidence: before-after
created: 2026-12-14
---

# 20261214170235102 — Mission control : un vrai état de chargement à la place de « non publié »

**En clair.** À l'ouverture de mission control, la version du projet affiche « non publié »
pendant une ou deux secondes. C'est faux : la donnée existe, elle n'est pas encore arrivée. On
remplace ce texte par un état de chargement moderne, dessiné avec le design system de mission
control.

**Si tu arrives frais.** Mission control est l'écran web de la méthode (`products/cop1`). Le
**sélecteur de projet** est le bouton en haut à gauche ; la version s'affiche juste à sa droite.
Le **design system** est l'ensemble des couleurs, polices et rayons partagés de l'application : des
variables CSS en tête de `products/cop1/packages/web/src/board/board.css` (`--surface-2`, `--line`,
`--r`, `--font-data`…), avec leur version sombre.

## Contexte / Problème

Relevé par la revue du sprint 117, comme constat non bloquant et antérieur à la story
(`features/reviews/20261213181623703-selecteur-derniere-version/REVIEW.md`, ligne 49).

`latestTaggedVersion` (`products/cop1/packages/web/src/board/Chrome.tsx`) rend « non publié » dès
que le plan n'est pas `ok`, donc aussi pendant `loading`. Trois états donnent deux mots, dont un faux :

```
plan en chargement   → « non publié »   (faux : il arrive)
plan indisponible    → « non publié »   (juste)
plan publié          → la version       (juste)
```

Le numéro s'affiche à deux endroits (`products/cop1/packages/web/src/board/Board.tsx`) :

- l'en-tête, à droite du bouton de projet (`<span className="bv">`) ;
- chaque carte de la fenêtre de choix du projet (`<span className="pv">`).

Décision du PO (2026-12-14) : un état de chargement, « avec un design moderne adapté à
l'application (au system design) ».

## Valeur

Le PO ne lit plus jamais une fausse alerte à l'ouverture. « non publié » redevient un vrai signal :
la méthode ne donne pas la donnée. Et l'attente se voit comme une attente, dans le style de l'écran.

## Proposition

1. `latestTaggedVersion` distingue le chargement de l'absence. Il rend un état « en chargement »
   que l'écran dessine ; « non publié » reste réservé au plan indisponible.
2. Un petit composant squelette : un bloc de la largeur d'un numéro (`v0.00.0`), qui pulse
   doucement. Il prend ses couleurs, son rayon et sa hauteur de ligne dans les variables du design
   system, donc il suit le thème clair et le thème sombre. La largeur réservée évite que l'en-tête
   saute quand le numéro arrive.
3. Sous `prefers-reduced-motion`, le bloc reste fixe, sans pulsation. Le fichier suit déjà ce
   modèle pour le point « live » (`board.css`, ligne 110).
4. Le même composant sert dans l'en-tête et dans les cartes de la fenêtre de choix. Il porte un
   libellé pour les lecteurs d'écran : « version en cours de chargement ».

## Critères d'acceptation

- [ ] Plan en `loading` : l'en-tête et les cartes affichent le squelette, jamais « non publié » ;
      un test le prouve.
- [ ] Plan indisponible : « non publié » s'affiche toujours ; un test le prouve.
- [ ] Le squelette n'utilise que des variables du design system (aucune couleur en dur) et s'arrête
      sous `prefers-reduced-motion`.
- [ ] Le squelette est annoncé aux lecteurs d'écran (`role="status"` ou libellé équivalent).
- [ ] Captures avant / après de l'en-tête pendant le chargement, en thème clair.

## Dépendances

Aucune hors du monorepo. Indépendante de la fiche
[la version du projet vient toujours de la méthode](20261214170235101_version-du-projet-lue-par-la-methode.md) :
les deux touchent `latestTaggedVersion`, donc à construire l'une après l'autre, pas en parallèle.

## Taille

5 critères, 1 surface (l'écran). Tient dans un sprint.

## Comment vérifier

- vue selecteur : http://localhost:5273 → recharger la page et regarder la version à droite du
  bouton de projet. Pour ralentir l'arrivée du plan, couper le réseau dans les outils du navigateur.
- `pnpm --dir products/cop1/packages/web test`
