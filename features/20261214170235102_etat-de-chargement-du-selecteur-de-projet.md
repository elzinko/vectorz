---
id: "20261214170235102"
title: "Mission control : un vrai état de chargement à la place de « non publié »"
type: bug
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, design-system, chargement, origine:revue-sprint-117]
status: idea
evidence: before-after
created: 2026-12-14
---

# 20261214170235102 — Mission control : un vrai état de chargement à la place de « non publié »

**En clair.** À l'ouverture de mission control, le sélecteur de projet affiche « non publié »
pendant une ou deux secondes. C'est faux : la donnée existe, elle n'est pas encore arrivée. On
remplace ce texte par un état de chargement moderne, dessiné avec le design system de mission
control.

**Si tu arrives frais.** Mission control est l'écran web de la méthode (`products/cop1`). Le
**sélecteur de projet** est le bouton en haut à gauche. Le **design system** est l'ensemble des
couleurs, polices et composants partagés de l'application (`products/cop1/packages/web/src/board/board.css`).

## Contexte / Problème

Relevé par la revue du sprint 117, comme constat non bloquant et antérieur à la story
(`features/reviews/20261213181623703-selecteur-derniere-version/REVIEW.md`, ligne 49).

`latestTaggedVersion` (`products/cop1/packages/web/src/board/Chrome.tsx`) rend « non publié » dès
que le plan n'est pas `ok`, donc aussi pendant `loading`. Trois états différents donnent le même
mot :

```
plan en chargement   → « non publié »   (faux : il arrive)
plan indisponible    → « non publié »   (juste)
plan publié          → la version       (juste)
```

Décision du PO (2026-12-14) : un état de chargement, « avec un design moderne adapté à
l'application (au system design) ».

## Proposition

1. Distinguer le chargement de l'absence : en `loading`, le sélecteur montre un état de chargement ;
   « non publié » reste réservé au plan indisponible.
2. L'état de chargement suit le design system : un emplacement de la taille du numéro, qui pulse
   doucement (squelette), aux couleurs et rayons de l'application. Pas de texte qui saute.
3. Il respecte `prefers-reduced-motion` : sans animation, un gris fixe.
4. Le même composant sert partout où une donnée est attendue dans l'en-tête et la carte de projet,
   pour ne pas créer un second style.

## Critères d'acceptation

- [ ] Plan en `loading` : le sélecteur affiche l'état de chargement, jamais « non publié » ; un test
      le prouve.
- [ ] Plan indisponible : « non publié » s'affiche toujours ; un test le prouve.
- [ ] Le squelette utilise les variables du design system (aucune couleur en dur) et s'arrête sous
      `prefers-reduced-motion`.
- [ ] Le même composant sert dans l'en-tête et la carte de projet.
- [ ] Captures avant / après du sélecteur pendant le chargement.

## Comment vérifier

- vue selecteur : http://localhost:5273 → recharger la page et regarder le bouton de projet.
- `pnpm --dir products/cop1/packages/web test`
