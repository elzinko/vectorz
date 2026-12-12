---
schema: method-review@0.2
fiche: "20261212144333111"
branch: "feat/20261212144333111-jetons-comptes-une-fois"
product: "mega-city"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-12"
criteres:
  - n: 1
    prouve: true
    preuve: "transcriptSource.test.ts : deux lignes du même message.id comptent une fois ; ligne sans identifiant comptée → [10, 20, 5]"
  - n: 2
    prouve: true
    preuve: "transcriptSource.test.ts : transcript de sous-agent sous <session>/subagents/ lu → [40, 100]"
  - n: 3
    prouve: true
    preuve: "transcriptSource.test.ts : mode fichier unique → [100]"
  - n: 4
    prouve: true
    preuve: "compte rendu du sprint 110 : 18 752 946 jetons, égal au décompte indépendant (59 réponses distinctes, sous-agents compris)"
  - n: 5
    prouve: true
    preuve: "pnpm gate : lint, typecheck, 2911 tests, 52 suites de scripts verts"
created: "2026-12-12"
---

# Review — 20261212144333111

## Résumé

Le lecteur de transcripts compte chaque réponse du modèle une seule fois et lit aussi les transcripts des sous-agents.

## Rendus

N.A.

## Matrice de validation

Tests unitaires : verts. Gate locale : verte (2911 tests). Preuve réelle : sprint 110 passe de 38,5 M (par ligne) à 18,75 M (par réponse). Écran : N.A., pas d'interface touchée.

## À tester

Fermer un sprint qui appelle un sous-agent et comparer tokens.totalTokens au décompte par message.id.

## Qualité

Remarque non bloquante : le dédoublonnage garde la première occurrence d'un message.id ; un même identifiant recopié dans deux fichiers, de part et d'autre de la borne de fenêtre, pourrait être sous-compté. Non observé sur les 449 réponses du dossier.

## Provisioning / preview

Aucun.

## Trouvailles

N.A.
