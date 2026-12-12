---
id: 0077
title: "Émettre les événements de supervision via des hooks Claude Code"
type: feature
priority: P2
product: mega-city
labels: [supervision]
milestone: parked
epic:
status: idea
pr:
created: 2026-07-18
---

## Contexte / Problème

Suite de la fiche 0050 (kit émetteur de supervisabilité, 1ʳᵉ PR livrée en classe B :
lib append + serveur MCP 5 outils + consignes de skill). En classe B, l'émission repose
sur la discipline du LLM — il peut « oublier » d'émettre. La proposition d'origine
(fiche 0050, point 3) prévoyait des **hooks Claude Code en renfort** (~20 l.) pour une
émission **déterministe** (classe de conformité A) : le hook émet, le LLM ne peut pas
l'omettre. Sortie de la 1ʳᵉ PR par décision journalisée du 2026-07-14 (« hors 1ʳᵉ PR »).

**Valeur** : en classe B, un run peut franchir un gate sans le journaliser — l'audit du
matin a alors un **trou silencieux**, invisible. La classe A rend l'émission des moments
mécaniques **impossible à oublier** : le journal ne peut plus mentir par omission. C'est
le cran qui fait passer la supervisabilité de « best-effort » à « garantie » là où ça
compte le plus (démarrage, gate, reprise, fin).

## Proposition

- Hooks Claude Code (config `settings.json` du projet supervisé) qui émettent les
  événements du contrat v0.1 aux moments mécaniques (fin de tour au gate, reprise).
- Passe par le noyau **`SupervisionRuntime`** (`src/supervision/runtime.ts`), **jamais `journal.ts`
  en direct** : le runtime porte les invariants (un seul gate ouvert, matching du resume, refus
  d'append après `run.finished`) qu'un append brut ne garantit pas (ADR-036) ; `journal.ts` reste
  interne au noyau. Matérialisation vers les projets via cap/bind comme le reste du kit.
- Documenter la complémentarité classe A (hooks) / classe B (MCP + consignes) dans
  `src/supervision/README.md`.

## Critères d'acceptation

- [ ] Un hook Claude Code émet un événement du contrat **sans aucune action du LLM** :
      sur un tour où le LLM n'émet rien, l'événement apparaît quand même dans
      `<projet>/.supervision/runs/<run_id>/events.jsonl`.
- [ ] **Zéro duplication + invariants runtime** : le hook passe par **`SupervisionRuntime`**
      (qui encapsule `journal.ts`), **pas** `journal.ts` en direct ; vérifiable en revue — aucun
      calcul d'`event_id`/`seq`/`ts` ni append direct dans le hook, et les invariants runtime
      (gate unique, matching resume, no-append-après-`run.finished`) tiennent.
- [ ] Le journal produit par la voie hook **passe le validateur** cop1 (mêmes invariants
      que la classe B — un run mixte hooks + MCP reste valide).
- [ ] `src/supervision/README.md` documente **quand choisir A vs B** (déterministe des
      moments mécaniques vs best-effort du sémantique) et **comment brancher** les hooks
      (config `settings.json` du projet supervisé).
- [ ] Matérialisation via **cap/bind** comme le reste du kit (pas d'installation manuelle
      ad hoc).

## Notes

- Priorité **héritée de la fiche mère 0050 (P1)** — à re-prioriser au prochain review si
  la classe B suffit en pratique.
- **Groom 2026-07-18** : DoR complétée (valeur explicitée, critères rendus observables :
  émission sans LLM prouvée par le journal, passage au validateur, non-duplication en
  revue) en vue du gate `ready` — candidate au run de recette vz-product-builder (fiche
  0060). Statut/`ready:` inchangés (le gate reste au PO).
- Réfs : fiche 0050 (Notes 2026-07-14 et 2026-07-17), capture cop1
  `docs/captures/2026-07-13-contrat-methode-et-versions.md` §7 (classes de conformité).
- **Couture partagée ([ADR-036](../docs/adr/ADR-036-transport-emission-separable-du-runtime.md), 2026-08-10)** :
  ces hooks (classe A, déterministe) et un futur **transport CLI shell-host (classe B, appelé par le
  LLM)** sont **frères** sur la même couture d'émission — même noyau `runtime.ts`, déclencheur
  différent. Cette fiche **reste « hooks classe A »** (ne pas élargir son scope) ; le CLI se situe
  **à côté**, nommé par ADR-036 (le MCP n'est qu'un transport parmi ces trois).


## 🔄 Rescope — 2026-09-30 (audit de rationalisation du backlog)

> **Fiche EVOLVE** : partiellement livrée ou cadrage périmé — à rescoper au reliquat réel avant de la tirer.
>
> **Constat de l'audit** : Hooks classe A hors train ; classe B shippée peut suffire ; recadré ADR-036.
>
> **Action** : au moment de groomer, réécrire l'« En clair » et les critères sur ce qui RESTE ;
> ne pas reconstruire ce qui est déjà livré. Note issue de la passe du 2026-09-30 (PR #263).
- 2026-12-12 — Revue du backlog. Gardée, passée en P2. Les hooks ne sont toujours pas construits (`src/supervision/README.md` dit « à suivre »). Moins urgent qu'en juillet : la durée d'un sprint ne dépend plus de la supervision, `ezk sprint start` note l'heure d'ouverture.
