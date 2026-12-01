---
id: "20261201120000301"
title: Un test de navigateur relit les écrans de mission control et les compare à la méthode
type: feature
priority: P2
product: cop1
milestone: donnees-justes
version:
labels: [theme:mission-control, theme:qualite]
status: idea
pr:
evidence: none # un test de plus, aucun écran modifié
created: 2026-12-01
---

# 20261201120000301 — Un test de navigateur relit les écrans de mission control

**En clair.** La commande `cop1:verifier` prouve que le serveur de mission control sert ce que la
méthode publie. Elle ne prouve pas que l'écran l'affiche. Ce test ouvre les écrans dans un navigateur
sans fenêtre, relit un compteur visible par vue, et le compare à la même source.

## Contexte / Problème

- Fiche née du découpage de
  [Une commande vérifie que le serveur de mission control sert ce que la méthode publie](done/20261104204526516_controle-auto-des-ecrans-mission-control.md),
  le 2026-12-01 : le contrôle du serveur part d'abord, l'écran ensuite.
- cop1 n'a aucune dépendance de navigateur (Playwright). L'ajouter demande une décision d'architecte :
  où vit la configuration, comment la gate la joue sans ralentir.

## Proposition

- Un test Playwright sur les vues Vue d'ensemble, Fiches, Process et Recettes, sur le projet témoin
  de `cop1:verifier`.
- Pour chaque vue, un compteur visible comparé à la réponse du serveur.

## Critères d'acceptation

- [ ] Le test couvre les quatre vues sur le projet témoin.
- [ ] Un écart entre l'écran et la réponse du serveur le fait échouer, en nommant la vue et les deux
  valeurs.

## Comment vérifier

- Lancer le test : il passe. Casser un compteur dans un composant : il échoue.

## Notes

- À groomer : décision d'architecte sur Playwright dans cop1, coût dans la gate.
