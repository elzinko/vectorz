---
id: "20261201102628614"
title: "Chaque sprint est daté par l'outil lui-même, même sans serveur de supervision"
type: feature
priority: P2
product: mega-city
milestone: donnees-justes
version:
labels: [dette]
status: shipped
blocked:
depends: []
pr: "local (c98f0e6c)"
created: 2026-12-01
---

# 20261201102628614 — Chaque sprint est daté par l'outil lui-même

**En clair.** Les trois sprints du run samplerz du 2026-11-30 ont un compte rendu « non daté » :
ni durée, ni jetons. Le skill demande à l'agent de poser un point de passage avant la clôture, mais
dans cette session aucun outil de supervision n'était branché, et la consigne a été sautée. Cette
fiche fait dater le sprint par `ezk sprint start` et `ezk sprint close` eux-mêmes.

**Si tu arrives frais.** Le compte rendu d'un sprint tire sa durée et ses jetons d'un « point de
passage » : une ligne datée que l'agent écrit dans le journal de supervision. Sans elle, le compte
rendu le dit, et ses mesures restent vides.

## Contexte / Problème

- Run autonome samplerz du 2026-11-30 : 3 comptes rendus sur 3 « non datés ». Le bilan de run ne
  connaît que les jetons des sous-agents, environ 534 000.
- La consigne « pose `sprint-<slug>-checkpoint` avant `close` » vit dans le texte de
  `ezk-product-build`. Elle dépend de la mémoire de l'agent et d'un serveur de supervision branché.
- Sans durée ni jetons, le PO ne peut pas piloter le coût d'un run.

## Valeur

Sans durée, mission control affiche « non mesuré » sur près d'un sprint sur deux : 42 sprints sur 104 publiés par `ezk board show --json` n'ont pas de durée (constaté le 2026-12-01). Le PO ne peut pas piloter le coût d'un run.

## Proposition

1. `ezk sprint start` note l'heure d'ouverture dans le journal du sprint.
2. `ezk sprint close` lit cette heure, pose lui-même le point de passage s'il manque, et donne au
   compte rendu sa durée.
3. Les jetons restent tirés de la supervision quand elle est branchée ; sinon le compte rendu le
   dit, sans faux zéro.

## Critères d'acceptation

- [x] Un sprint ouvert puis fermé sans aucun appel à la supervision a un compte rendu avec sa
      durée.
- [x] Quand la supervision est branchée, le compte rendu porte aussi les jetons, comme avant.
- [x] Le texte de `ezk-product-build` ne demande plus à l'agent de poser ce point de passage à la
      main.

## Comment vérifier

```bash
pnpm --dir products/mega-city gate
```

Sur un dépôt jetable : `sprint start`, puis `sprint close`, puis lire le compte rendu écrit sous
`docs/sprints/`. Il porte une durée.

## Notes

- Origine : rétro légère samplerz du 2026-12-01, capture
  `docs/captures/2026-12-01-retro-run-autonome-3-sprints.md` du dépôt samplerz (proposition 6).
  Retenue par le PO le 2026-12-01, priorité P2.
- Voisine : [20261117141828101](../20261117141828101_un-run-de-supervision-par-session.md) traite le
  cas de deux sessions sur le même dépôt, qui laissait aussi des sprints non datés.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Prémisse confrontée au code : 42 sprints sur 104 sans `dureeMs` dans `ezk board show --json`. Trois critères, deux surfaces (la commande, le texte du skill) : tient dans un sprint.
- 2026-12-01 — Revue adverse : NO-GO (le compte rendu affirmait « 0 fiche livrée, 0 PR »), corrigé, puis GO. Suite P1 : `ezk board show --json` publie `blocages: 0` au lieu de `null` pour un sprint daté par l'ouverture (`sprint-report-summary.ts`, `factsOfJson`).
