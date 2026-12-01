---
id: "20261201102628522"
title: "L'intégration locale marche quand main est la branche ouverte du dossier principal"
type: feature
priority: P2
product: mega-city
milestone: qualite
version:
labels: [dette]
status: idea
blocked:
depends: []
pr:
created: 2026-12-01
---

# 20261201102628522 — L'intégration locale marche quand main est la branche ouverte

**En clair.** Dans un projet sans GitHub, `ezk forge integrate` pose une story sur `main` par un
squash. Il échoue quand `main` est la branche ouverte du dossier principal, ce qui est l'état
normal d'un projet hôte. Deux fois déjà, à samplerz, l'agent a fait le squash à la main. Cette
fiche fait marcher ce cas, et fait nommer le fichier qui gêne quand le dossier n'est pas propre.

**Si tu arrives frais.** Un « squash » réunit les commits d'une branche en un seul, posé sur
`main`. Git refuse d'ouvrir `main` dans un deuxième dossier de travail quand un premier l'a déjà
ouverte : c'est le message « 'main' is already used by worktree ».

## Contexte / Problème

- 2026-11-03, samplerz : `ezk forge integrate` échoue avec « 'main' is already used by worktree ».
  Squash fait à la main (note du carnet de rétro samplerz, rangée le 2026-12-01).
- 2026-11-30, samplerz : même échec au run autonome, même contournement.
- Au même run, un compte rendu de sprint est resté « LOCAL-DEFERRED » parce qu'un fichier n'était
  pas committé. Il a fallu le reprendre à la main avec `ship-merge.sh`.

## Proposition

1. Quand `main` est la branche ouverte du dossier principal et que ce dossier est propre,
   l'intégration fait le squash là, en avance rapide, au lieu d'échouer.
2. Quand le dossier n'est pas propre, l'intégration nomme le ou les fichiers qui gênent, au lieu de
   différer en silence.

## Critères d'acceptation

- [ ] Sur un dépôt de test où `main` est ouverte dans le dossier principal, `ezk forge integrate`
      pose le squash sur `main`.
- [ ] Sur le même dépôt avec un fichier modifié non committé, la commande échoue et cite ce
      fichier.
- [ ] Le cas d'une autre session qui travaille sur `main` reste protégé : rien n'est écrasé.

## Comment vérifier

```bash
pnpm --dir products/mega-city gate
```

Les tests de l'intégration couvrent les trois cas ci-dessus sur un dépôt jetable.

## Notes

- Origine : rétro légère samplerz du 2026-12-01, capture
  `docs/captures/2026-12-01-retro-run-autonome-3-sprints.md` du dépôt samplerz (proposition 5).
  Retenue par le PO le 2026-12-01, priorité P2.
- Voisine, sans recouvrement : l'exploration
  [20261128120000210](20261128120000210_exploration-simulation-integration-dit-vrai.md) vise la
  simulation `--dry-run` de la même commande.
