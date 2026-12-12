---
id: 0052
title: Socle vertical — port de métrique + 1er adaptateur (couverture) + remontée build PR + silo
type: feature
priority: P2
product: vectorz
epic:
milestone: parked
labels: [observabilite]
status: idea
pr:
created: 2026-07-22
---

# 0052 — Socle vertical qualité (MVP end-to-end)

## Contexte / Problème

L'épic [0051](done/0051-observabilite-qualite-produit.md) tient sur une hypothèse à prouver le
moins cher possible : **capter → garder → lire** une métrique de qualité **réelle**, sur une
**vraie PR**, sans toucher au relicat `@cop1/quality-intelligence` (portes jetables, promis à
résorption) ni au coût tokens (hors sujet ici). Tant que cette tranche verticale n'existe pas,
tout le reste est du papier.

## Proposition

Tranche mince de bout en bout :

1. **`MetricPort`** — port **abstrait, language/outil-agnostic** : « donne-moi la valeur de la
   métrique M pour ce commit/PR ». Testé d'abord avec un **adaptateur stub**.
2. **1ᵉʳ adaptateur réel : couverture, en LOCAL** — lit le **`lcov.info` produit par le
   test-runner du projet** (vitest) au build : format standard, **zéro compte, zéro secret**
   (doctrine local-first, PO 2026-07-24). Codecov (variante SaaS) part au catalogue
   [0054](0054-catalogue-adaptateurs-outils.md).
3. **Remontée au build de PR — writer = tiers** — la méthode **exécute l'outil** en CI et produit
   un **artefact déterministe** (`lcov` / `cobertura`) ; un **mesureur tiers** le **lit** et **appende**
   `quality.measured { metric, value, tool, commit, pr, ts, schema_version }` derrière une
   **interface d'écriture `MetricSink`** (unique porte d'écriture) — dans un **cahier frère
   `.quality/`** (Q2 tranché, ADR-033 : Option B), **isolé du silo 0044** ; **miroir tamper-évident
   hors POC**. *La méthode auditée n'écrit jamais son propre chiffre.*
4. **Lire 1 KPI** — la couverture de la PR, relue depuis le journal.
5. **Afficher (minimal)** — la valeur relue est postée en **commentaire de la PR** (une ligne,
   ex. « couverture : 78 % »), par le **mesureur tiers**, avec le token CI standard — zéro compte
   (tranché PO 2026-07-24 ; le rapport riche reste la fiche
   [0058](0058-rapport-qualite-pr.md)).

## Critères d'acceptation

- [ ] `MetricPort` défini et testé avec un adaptateur **stub** (indépendance à l'outil prouvée)
- [ ] Un **adaptateur couverture réel** produit un chiffre — prouvé **sur une CI réelle** (hook
      GitHub Actions, artefact `lcov` réel produit par le build), **sans secret ni compte
      externe**, pas seulement sur fixture locale
- [ ] `quality.measured` est **écrit par le mesureur tiers** derrière l'interface **`MetricSink`**
      (dans le **cahier frère `.quality/`**, isolé du silo 0044), **indexé commit + PR**, append-only
- [ ] `quality.measured` porte une **version de schéma** (`schema_version`) — condition Q2 (ADR-033)
- [ ] **`MetricSink` est l'unique porte d'écriture** — test « aucune écriture hors du sink »
- [ ] **1 KPI** (couverture de la PR) est **relu** depuis le journal
- [ ] La valeur relue est postée en **commentaire de la PR** (une ligne), par le **mesureur tiers** —
      le gate ne lit **jamais** ce commentaire ; **zéro compte externe**
- [ ] Le relicat `@cop1/quality-intelligence` **n'est pas touché**
- [ ] Gate locale verte (typecheck/lint/tests)

## Notes / décisions

- **Destination = cahier frère `.quality/`** (Q2 tranché le 2026-07-22,
  [ADR-033](../docs/adr/ADR-033-port-metrique-qualite-produit.md) Option B), écrit derrière
  `MetricSink`. Le **writer append (+ futur miroir) est pensé réutilisable/partagé avec 0044**
  (« deux cahiers, un seul stylo »), pas spécifique à `.quality/`. **Miroir tamper-évident : hors
  POC.** Convergence future vers un silo unifié (Option A) laissée ouverte.
- **Local-first (PO 2026-07-24)** : 1ᵉʳ adaptateur = lecture locale du `lcov` (zéro compte).
  **Codecov → 0054** (1ᵉʳ adaptateur SaaS). **Risque n°1 à trancher au grooming** : comment le
  mesureur tiers **écrit `.quality/` depuis la CI** (commit sur la branche ? artefact de workflow ?
  droits du token par défaut ?) — même famille de question que le spike mega-city 0083.
- Remontée **minimale** ici (un chemin PUSH qui marche) ; la remontée **générique multi-outils**
  et l'ajout d'autres outils = [0054](0054-catalogue-adaptateurs-outils.md).
- **Tête buildable de l'épic** — à groomer puis `ready` en premier.
- 2026-12-12 — Revue du backlog (PO : « challenger les anciennes idées »). Gardée, passée en P2. Rien n'est construit et l'ADR-033 reste proposé. À réécrire au groom : la méthode tourne en local, sans PR (`github.pr: off`), donc plus de commentaire de PR. À trancher avec la mesure des jetons : la mesure fait-elle partie du cœur, ou d'un module activable ?
- 2026-12-12 — Le port de métrique commun est posé par la fiche
  [Une métrique se déclare, et sa sonde se prouve par un cas rouge](done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md)
  ([ADR-091](../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md), point 7). La couverture
  s'y branchera comme une sonde.
