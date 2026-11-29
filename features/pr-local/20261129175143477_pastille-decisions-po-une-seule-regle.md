> 🗎 Rendu de la fiche [features/20261129175143477_pastille-decisions-po-une-seule-regle.md](../done/20261129175143477_pastille-decisions-po-une-seule-regle.md)

# 20261129175143477 — La pastille « décisions PO » dit la même chose partout

**En clair.** La pastille orange « N décisions PO » veut dire : le PO a encore des propositions de rétro à
trancher. Sur la liste des rétros, elle compte l'inverse : les propositions déjà tranchées. On pose une seule
règle, la même sur tous les écrans.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Une rétro laisse une capture, avec ses
propositions. Chaque proposition est adoptée, écartée ou en attente du PO.

## Contexte / Problème

Le contrôle final du 29 novembre a vu la pastille sur 36 rétros toutes tranchées, et pas sur les rétros qui
attendent le PO. Faits vérifiés dans le code :

- La liste Rétros compte les propositions déjà tranchées (`RetrosView.tsx`, `decidedCount`).
- La page d'une rétro compte les propositions en attente (`RetrosView.tsx`, statut `⏳`). C'est le bon sens.
- La carte « Dernière rétro » compte aussi les propositions en attente (`ProjectCard.tsx`,
  `retroFromCapture`). Cette carte sert la page Projets et la Vue d'ensemble.

Trois calculs, deux règles. La donnée, elle, est une : `ezk retro captures --json` publie le statut de chaque
proposition. Aujourd'hui : 64 captures, 28 avec au moins une proposition en attente, 36 toutes tranchées.

## Proposition

1. **Une règle.** La pastille s'affiche quand la rétro a au moins une proposition en attente. Elle dit
   combien : « 1 décision PO », « 5 décisions PO ».
2. **Un seul calcul.** La liste Rétros, la page d'une rétro et la carte « Dernière rétro » appellent la même
   fonction, rangée avec le lecteur des captures (`retroCaptures.ts`).
3. Une rétro toute tranchée n'a pas de pastille. Sa ligne garde la phrase « 3 propositions · 2 adoptées · 1
   écartée par le PO ».
4. L'infobulle de la pastille dit la règle en une phrase.
5. L'ancien compte des propositions tranchées disparaît s'il ne sert plus.

## Critères d'acceptation

- [x] Sur la liste Rétros, une rétro avec des propositions en attente porte la pastille ; une rétro toute
  tranchée ne la porte pas. Un test couvre les deux cas.
- [x] Pour une même rétro, la liste, sa page et la carte « Dernière rétro » affichent le même nombre. Un test
  le vérifie sur une capture d'exemple.
- [x] La carte « Dernière rétro » se comporte de même sur la page Projets et sur la Vue d'ensemble.
- [x] Le compte vient d'une seule fonction ; aucun écran ne recompte de son côté.
- [x] Capture avant / après jointe de la liste Rétros.

## Comment vérifier

- vue Rétros : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Rétros, puis Projets et Vue d'ensemble
- `ezk retro captures --json` donne les statuts à comparer
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : liste Rétros [avant](../../docs/pr-evidence/20261129175143477/retros-avant.png) / [après](../../docs/pr-evidence/20261129175143477/retros-apres.png) · page d'une rétro [avant](../../docs/pr-evidence/20261129175143477/retro-avant.png) / [après](../../docs/pr-evidence/20261129175143477/retro-apres.png) · [carte, page Projets](../../docs/pr-evidence/20261129175143477/projets-apres.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — La maquette met la pastille aussi sur les rétros tranchées. Le tri du contrôle retient une
  règle plus simple : la pastille appelle une décision, elle ne s'affiche que s'il en reste une.
- 2026-11-29 — Recouvrement à lever : la fiche
  [Les liens de la maquette qui manquent entre les pages](../done/20261129163317024_liens-manquants-entre-les-pages.md)
  cite « la carte Dernière rétro n'a pas sa pastille » sur la Vue d'ensemble. Le code la pose déjà quand la
  dernière rétro attend le PO. La présente fiche prend ce point ; à retirer de l'autre au grooming.
- 2026-11-29 — La carte ne regarde que la dernière rétro, toute tranchée aujourd'hui. 28 rétros plus anciennes
  attendent encore le PO sans que la carte le dise. Les signaler relève de la cloche d'alertes, pas de cette carte.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE. Vague 1, voie « Rétros » (elle passe avant la fiche « La page d'une rétro se lit sans effort », même fichier).
- 2026-11-29 — [ezk-pm] Recouvrement : le pilote retire la ligne « la carte Dernière rétro n'a pas sa pastille » de la fiche « Les liens de la maquette qui manquent entre les pages » ; la présente fiche la prend.
2026-11-29 — Livrée. Un seul calcul, `decisionsChip`, pour la liste, la page d'une rétro et la carte « Dernière rétro ». Sur l'instance du pilote : 38 pastilles avant, dont 36 sur des rétros toutes tranchées ; 28 après, exactement les rétros qui attendent le PO. Écart assumé avec la maquette, à confirmer par le PO : la maquette dessine la pastille aussi sur des rétros tranchées ; la fiche et l'écran ne la montrent que s'il reste une décision à prendre. La cloche d'alertes n'annoncera que les propositions des 14 derniers jours : son total sera plus petit que la somme des pastilles de la liste.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts après fusion de main (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (mutation rejouée : recompter les tranchées dans la liste fait rougir le test des trois écrans) |
| Before / after (UI) | [liste Rétros, avant](../../docs/pr-evidence/20261129175143477/retros-avant.png) · [après](../../docs/pr-evidence/20261129175143477/retros-apres.png) · [page d'une rétro, avant](../../docs/pr-evidence/20261129175143477/retro-avant.png) · [après](../../docs/pr-evidence/20261129175143477/retro-apres.png) · [carte, Projets](../../docs/pr-evidence/20261129175143477/projets-apres.png) |
