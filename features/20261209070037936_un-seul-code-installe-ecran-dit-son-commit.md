---
id: "20261209070037936"
title: "Le mission control et ezk exécutent un seul code installé, et l'écran dit quel commit il lit"
type: feature
priority: P2
product: mega-city
milestone: qualite
version:
labels: [theme:mission-control]
status: idea
blocked:
depends: []
pr:
created: 2026-12-09
---

# 20261209070037936 — Le mission control et ezk exécutent un seul code installé, et l'écran dit quel commit il lit

**En clair.** Le service du mission control et la commande `ezk` exécutent le code du dossier où
on les lance. Lancés depuis le worktree d'une autre session, en retard sur `main`, ils affichent
des chiffres que `main` ne produit plus. On veut un seul code installé pour les deux, et un écran
qui dit quel commit il lit et s'il est en retard.

**Si tu arrives frais.** Le mission control est l'écran qui montre l'état des projets. Son service
appelle `ezk` pour lire chaque projet. Aujourd'hui, `ezk` lancé depuis un dossier vectorz exécute
le code de ce dossier, worktree compris, et pas celui de `main`.

## Contexte / Problème

Vécu le 2026-12-01 sur samplerz. Le mission control affichait 79 fiches livrées depuis v0.9.5,
pour 76 réelles. La méthode comptait les fiches closes ; c'était déjà corrigé sur `main`
(fc1931b1). L'écran a pourtant gardé l'ancien chiffre : son service tournait dans le worktree
d'une autre session, en retard d'un commit. Une demi-heure a été perdue à chercher une donnée
fausse qui était du code en retard.

Source : rétro samplerz du 2026-12-01, proposition 4
(`docs/captures/2026-12-01-retro-run-goal-sprints-7-8.md` dans le dépôt samplerz).

## Proposition

1. **Un seul code installé.** Le service et la commande `ezk` exécutent une installation unique,
   jamais le code du dossier courant. Où vit cette installation se tranche au grooming.
2. **L'écran dit ce qu'il lit.** Il affiche le commit du code qui le sert, et un signal clair
   quand ce commit est en retard sur `main`.
3. **Le développeur garde la main.** Lancer le code d'un worktree reste possible, mais seulement
   de façon explicite, et l'écran le montre.

## Critères d'acceptation

- [ ] Le même chiffre s'affiche, quel que soit le dossier d'où la commande est lancée.
- [ ] L'écran montre le commit du code qui le sert.
- [ ] Un code en retard sur `main` est signalé à l'écran, en mots simples.
- [ ] Lancer le code d'un worktree reste possible, seulement de façon explicite, et l'écran le dit.

## Comment vérifier

- Lancer `ezk --root <projet> board show --json` depuis le checkout principal, puis depuis un
  worktree en retard d'un commit : les deux sorties sont identiques.
- Démarrer le service du mission control depuis un worktree en retard : l'écran sert le code
  installé, ou signale le retard.

## Notes

- Voisine de [Garde-fou --root](20261201101157403_garde-fou-root-commandes-ecriture.md) : l'une
  vise le projet qu'on lit, l'autre le code qui lit.
- Priorité P2 posée par l'agent, sur délégation du PO le 2026-12-09 ; à revoir au grooming.
