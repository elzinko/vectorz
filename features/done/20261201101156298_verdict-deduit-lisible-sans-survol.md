---
id: "20261201101156298"
title: "Le verdict déduit d'une revue se lit sans survol (lecteur d'écran, clavier, tactile)"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, dette]
status: shipped
blocked:
depends: []
pr: "local (da9ef1c2)"
created: 2026-12-01
---

# 20261201101156298 — Le verdict déduit d'une revue se lit sans survol (lecteur d'écran, clavier, tactile)

**En clair.** Sur la page d'une fiche, le verdict d'une vieille revue affiche « GO », et l'info-bulle au survol dit qu'il est déduit du statut. Un lecteur d'écran, le clavier et le tactile ne voient pas cette info-bulle : ils entendent « GO » comme un verdict écrit. On rend la distinction lisible sans survol.

**Si tu arrives frais.** Mission control n'invente aucune donnée (ADR-086). Une vieille revue (schéma 0.1, avant le verdict structuré) porte un statut « approved » ; la méthode en déduit « GO » et le marque « déduit du statut ». Aujourd'hui cette provenance ne vit que dans le `title` de la pastille.

## Contexte / Problème

Relevé par le product-owner virtuel à la recette du sprint 39 (fiche 20261130184138720 livrée). La pastille du verdict déduit porte sa provenance dans son `title` seulement. Un `title` ne se lit ni au clavier, ni par un lecteur d'écran, ni au toucher.

## Valeur

Un « GO » déduit d'un statut n'a pas le poids d'un « GO » écrit par un relecteur. Si l'écran les montre pareil au clavier et au lecteur d'écran, il dit une chose fausse à ces lecteurs. C'est aussi « Mission control lisible ».

## Proposition

La pastille d'un verdict déduit porte sa provenance dans son texte lu : un nom accessible (`aria-label`) qui dit « GO, déduit du statut de la revue », ou une mention visible à côté de la pastille. Un verdict écrit garde sa pastille simple. Rien n'est inventé : la provenance vient du champ `verdictSource` déjà publié.

## Critères d'acceptation

- [x] La pastille d'un verdict déduit a un nom accessible qui dit qu'il est déduit ; un test le vérifie.
- [x] Un verdict écrit n'a pas cette mention.
- [x] La distinction se perçoit sans survol (visible ou lue), vérifiée sur la page d'une fiche et la page Revue adverse.
- [ ] Capture avant / après.

## Comment vérifier

- `pnpm --dir products/cop1/packages/web exec vitest run`
- l'adresse de l'instance de mission control → Fiches → une fiche à vieille revue → Revue adverse

## Notes / décisions

- 2026-12-01 — Dette notée à la recette du sprint 39. La fiche mère 20261130184138720 posait la distinction au survol, conforme à ce qu'elle demandait ; cette fiche la rend accessible.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Quatre critères, une surface (l'écran) : tient dans un sprint.
