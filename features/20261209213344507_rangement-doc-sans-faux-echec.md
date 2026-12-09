---
id: "20261209213344507"
title: "Le rangement d'un document sur la branche principale ne crie plus « échec » quand le commit est arrivé"
type: bug
priority: P2
product: mega-city
milestone: qualite
version:
labels: [theme:outillage-methode, origine:retro-2026-12-09]
status: idea
blocked:
depends: []
pr:
evidence: none # outil de la méthode, aucun écran
created: 2026-12-09
---

# 20261209213344507 — Le rangement d'un document sur la branche principale ne crie plus « échec » quand le commit est arrivé

**En clair.** Ranger un document avec un sujet de commit sur plusieurs lignes réussit, puis annonce « LOCAL-FAILED ». Un agent qui croit la sortie réessaie et tombe sur « nothing to commit ». L'outil compare désormais la seule première ligne du sujet, et accepte un corps de message à part.

**Si tu arrives frais.** `bin/commit-doc-via-worktree.sh` range un document sur la branche principale par un dossier de travail jetable. Il appelle `skills/ezk-pr/scripts/ship-merge.sh`, qui vérifie ensuite que le commit est arrivé.

## Contexte / Problème

Note de rétro du 2026-12-09 : en rangeant deux fiches, un `--subject` sur deux lignes (sujet puis `Co-Authored-By`) a bien produit les commits 316aa63f et efbf02a7. Mais `ship-merge.sh` vérifie l'intégration par `awk -v s="$subject"` (ligne 192), qui refuse une chaîne avec un saut de ligne. Le helper imprime « LOCAL-FAILED : intégration refusée » et laisse la branche `docs/…`.

Origine : rétro du 2026-12-09, [capture](../docs/captures/2026-12-09-retro-run-process-et-regles.md), proposition retenue par le PO le 2026-12-09.

## Proposition

Comparer la première ligne du sujet seulement, ou passer la valeur par une variable d'environnement. Exposer `--body` dans `commit-doc-via-worktree.sh`, comme `ship-merge.sh` le fait déjà.

## Critères d'acceptation

- [ ] Un rangement dont le sujet tient sur plusieurs lignes annonce un succès quand le commit est sur la branche principale.
- [ ] `commit-doc-via-worktree.sh --body` écrit le corps du commit.
- [ ] Un test de script couvre le sujet sur plusieurs lignes, et les tests de mega-city sont verts.

## Comment vérifier

```bash
pnpm --dir products/mega-city test:scripts
```

## Notes / décisions

- 2026-12-09 : priorité P2 posée par l'agent, à confirmer par le PO.
