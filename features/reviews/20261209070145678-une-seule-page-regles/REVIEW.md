---
schema: method-review@0.2
fiche: "20261209070145678"
branch: "feat/20261209070145678-une-seule-page-regles"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-09"
criteres:
  - n: 1
    prouve: true
    preuve: "menu label Règles, PageHead Règles, fil Projets › vectorz › Règles › Une règle (ObjetPages.board.test)"
  - n: 2
    prouve: true
    preuve: "initialScope ici par défaut, contenu Loi inchangé ; LawView.test « s’ouvre sur En vigueur ici »"
  - n: 3
    prouve: true
    preuve: "RulesCatalogue + EFFET_LABEL en mots ; RulesCatalogue.test"
  - n: 4
    prouve: true
    preuve: "comptes lus dans law.comptes ; test 10+20 → 30, total 99 ; ezk law show live 30/99"
  - n: 5
    prouve: true
    preuve: "Annuaire à cinq onglets ; santé → openRules(), recette → openRules(catégorie) ; Board.test"
  - n: 6
    prouve: true
    preuve: "typecheck 0 ; vitest web 1171/1171 ; lint racine vert"
created: "2026-12-09"
---

# Review — 20261209070145678

## Résumé

La page Loi devient Règles : un bouton En vigueur ici · N / Tout le catalogue · M, comptes publiés par la méthode. L'onglet Règles de l'Annuaire disparaît ; ses liens mènent au catalogue. P2 traité : avertissement de santé aligné sur les mots du catalogue.

## Rendus

N.A.

## Matrice de validation

typecheck web ✅ · tests web 1171/1171 ✅ · lint racine ✅ · captures avant/après ✅

## À tester

Menu Règles : vérifier 30 / 99 contre ezk law show --json ; basculer sur Tout le catalogue ; Process › L'annuaire sans onglet Règles ; une recette › N règles de la catégorie recette

## Qualité

N.A.

## Provisioning / preview

aucun : app web cop1, lancer pnpm cop1:dev

## Trouvailles

N.A.
