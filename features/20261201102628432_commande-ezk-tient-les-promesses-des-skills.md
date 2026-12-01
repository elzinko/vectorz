---
id: "20261201102628432"
title: "La commande ezk fait ce que ses skills promettent : un test relie chaque verbe cité à la commande"
type: feature
priority: P1
product: mega-city
milestone: qualite
version:
labels: [dette]
status: ready
blocked:
depends: []
pr:
created: 2026-12-01
---

# 20261201102628432 — La commande ezk fait ce que ses skills promettent

**En clair.** Les skills décrivent des commandes `ezk` qui n'existent pas. Au run samplerz du
2026-11-30, `ezk backlog next --lot N` a répondu « unknown verb », et l'agent a dû refaire le tirage
du lot à la main. Cette fiche ajoute un test qui vérifie que chaque verbe cité dans un skill existe
dans la commande, puis corrige les écarts qu'il trouve.

**Si tu arrives frais.** Les skills `ezk-*` (des fichiers `SKILL.md`) disent à l'agent quelles
commandes lancer. La commande `ezk` est le guichet qui les exécute. Quand les deux divergent,
l'agent improvise.

## Contexte / Problème

Au run autonome samplerz du 2026-11-30 :

- `ezk backlog next --lot N`, cité par `ezk-product-build` et `ezk-backlog`, n'existe pas. L'agent a
  contourné avec `ezk backlog plan-head`, un grep des fiches prêtes et `ezk run eligibility`.
- `ezk run report` refuse un champ « raison » vide : il faut écrire « - », ce que le skill ne dit pas.

Rien ne garde l'accord entre le texte des skills et la commande : un verbe renommé ou jamais
construit ne se voit qu'au moment où un run tombe dessus.

## Valeur

Un agent qui tombe sur un verbe inexistant improvise, et un run autonome dérive en silence. Le test rend l'accord entre skills et commande vérifiable à chaque gate, au lieu de le découvrir en plein run.

## Proposition

1. Un test parcourt les `SKILL.md` et relève chaque `ezk <domaine> <verbe>` cité. Il échoue si le
   verbe n'existe pas dans la commande.
2. Les écarts trouvés se corrigent un par un : on construit le verbe (le tirage d'un lot), ou on le
   retire du skill.
3. `ezk run report` accepte une raison vide, ou le skill dit d'écrire « - ».

## Critères d'acceptation

- [ ] Un test échoue quand un skill cite un verbe `ezk` inexistant ; un cas d'essai le prouve.
- [ ] `ezk backlog next --lot N` existe, ou plus aucun skill ne le cite.
- [ ] `ezk run report` et son skill sont d'accord sur le champ « raison ».

## Comment vérifier

```bash
pnpm --dir products/mega-city gate
```

La gate passe. Ajouter à un `SKILL.md` un verbe inventé (`ezk backlog nimporte`) la fait échouer
avec le nom du skill et du verbe.

## Notes

- Origine : rétro légère samplerz du 2026-12-01, capture
  `docs/captures/2026-12-01-retro-run-autonome-3-sprints.md` du dépôt samplerz (proposition 4).
  Retenue par le PO le 2026-12-01, priorité P1.
- Voisine : la règle `documentation-guidelines/next-step-affordance` a déjà un test qui vérifie
  les commandes de ses tables « Et maintenant ? ». Ce test-ci couvre tout le texte des skills.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Trois critères, deux surfaces (la commande, le texte des skills) : tient dans un sprint. Attention au grain : `/ezk-backlog next --lot` est une sous-commande de skill, `ezk backlog plan-lot` est le verbe de la commande ; le test ne vise que les appels `ezk <domaine> <verbe>`.
