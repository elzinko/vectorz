---
schema: method-review@0.2
fiche: "20261212140709314"
branch: "feat/20261212140709314-mesure-a-la-cloture-et-cloche"
product: "mega-city"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-13"
criteres:
  - n: 1
    prouve: true
    preuve: "test-sprint-lifecycle S29 : un seul commit range le compte rendu .md, son .json et le releve docs/mesures ; ecoule 1 ; checkout principal propre"
  - n: 2
    prouve: true
    preuve: "test-commit-doc-via-worktree EXIT=0 : trois fichiers dans un commit ; .. sur la premiere ou la seconde paire, destination en double, option sans valeur : exit 2, rien committe"
  - n: 3
    prouve: true
    preuve: "S30 : mesureur absent, en erreur, hors delai ou muet : CLOSE SEALED, ligne MESURE, compte rendu sans releve"
  - n: 4
    prouve: true
    preuve: "ezk-retro-capture-contract vert : etape 1 lit mesure show d abord, repli check sans --write ; section 6 a 6 lignes ; retirer, ajuster ou outiller en attente"
  - n: 5
    prouve: true
    preuve: "bout en bout jetable : promesse-ratee 1 pour un maximum de 0 ; silence le jour du verdict ; ezk now close ; sans releve non_mesure ; schema_version 1 ; board:contract a jour"
  - n: 6
    prouve: true
    preuve: "ezkNowSource 9/9 ; aucun fichier web hors tests ; cloche avant vide, apres avec la ligne promesse-ratee"
created: "2026-12-13"
---

# Review — 20261212140709314

## Résumé

GO apres une passe NO-GO corrigee : les 2 P1 du helper et 3 P2 corriges avec leurs tests. Reste 1 P2 non bloquant : le refus des doublons compare les chemins tels qu ecrits (docs/./a.md, docs//a.md passent) ; aucun appelant ne les ecrit ainsi.

## Rendus

N.A.

## Matrice de validation

gate locale : lint, typecheck, vitest 3109/3109, test:scripts 52 suites ; app cop1 755/755 ; before/after cloche docs/pr-evidence/20261212140709314

## À tester

rien de bloquant ; P2 doublons de chemins non normalises a porter en petite fiche

## Qualité

N.A.

## Provisioning / preview

worktree sprint-1-fin-afadc2 : pnpm install, pnpm build ; projet jetable essai pour le bout en bout et la cloche

## Trouvailles

N.A.
