> 🗎 Rendu de la fiche [features/20261129144920465_annuaire-onglet-glossaire-publie.md](../done/20261129144920465_annuaire-onglet-glossaire-publie.md)

# 20261129144920465 — L'onglet Glossaire de l'Annuaire montre le glossaire publié par la méthode

**En clair.** Dans l'Annuaire, l'onglet « Glossaire » dit « non publié ». Depuis le 29 novembre, la méthode
publie son glossaire par une commande : 77 termes, chacun avec sa définition. On branche l'onglet dessus.

**Si tu arrives frais.** L'Annuaire est la page qui liste tout ce que la méthode contient : compétences,
agents, règles, profils, commandes, glossaire. Mission control n'invente rien (ADR-086) : il lit ce que la
méthode publie, à travers son serveur local. La maquette est la référence d'écran du PO : page
« Annuaire », onglet « Glossaire ».

## Contexte / Problème

La commande `ezk glossaire show --json` rend chaque terme avec sa définition en clair, où il joue, son
verdict et son mot Scrum. Le serveur local ne la relaie pas. L'onglet affiche donc « non publié », et son
titre n'a pas de compte. La maquette montre « Glossaire · 16 » et une liste « terme · définition ».

## Proposition

1. **Relais** : le serveur local relaie `ezk glossaire show --json`, comme il relaie la loi et l'aide. La
   réponse est gardée quelques minutes : un glossaire change rarement.
2. **Onglet** : la liste « terme · définition », à la forme de la maquette. Le titre de l'onglet porte le
   compte publié. Une recherche réduit la liste sur le terme et la définition.
3. **Verdict** : un terme que la méthode dit « à supprimer » ou « à remplacer » le montre par une pastille,
   avec son conseil. Le mot Scrum s'affiche quand il existe.
4. Méthode plus ancienne, commande en échec ou contrat inconnu : l'onglet dit « non publié » et pourquoi.

## Critères d'acceptation

- [x] L'onglet liste les termes publiés, avec leur définition ; son titre porte leur nombre.
- [x] La recherche réduit la liste sur le terme et la définition ; le compte affiché suit la liste.
- [x] Un terme au verdict autre que « garder » porte une pastille et son conseil.
- [x] Méthode plus ancienne ou commande en échec : « non publié » avec la raison, jamais une liste vide.
- [x] Aucun texte de définition n'est écrit dans l'écran : tout vient de la commande. Un test le vérifie.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Annuaire : http://localhost:5274 → Annuaire de la méthode → onglet Glossaire
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuves d'écran : `docs/pr-evidence/20261129144920465/glossaire-before.jpg` → `glossaire-after.jpg`

## Notes / décisions

- 2026-11-29 — Suite de « `ezk glossaire show --json` », livrée côté méthode le 29 novembre. Les boutons
  « i » des autres pages gardent leur texte d'écran : les brancher sur le glossaire est une autre fiche.
- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. Les six critères se cochent dans la PR ; les deux dépendances sont livrées.
- 2026-11-29 — Livrée : 77 termes, tous venus de `ezk glossaire show --json`. La maquette en montrait 16, écrits à la main. Les mots français des verdicts (« à dire autrement », « à éviter ») sont un choix d'écran, borné par le schéma du contrat. Dans le même lot : le test instable « protection EMFILE » du serveur local ne dépend plus d'une attente de 600 ms ; il compte les surveillances ouvertes. L'échec d'origine n'a jamais été reproduit : le correctif repose sur une analyse. Un second test fragile sous charge est repéré (`ezkPlanSource`, attente d'une seconde) : à traiter à part.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 814 tests ; serveur local : build 0 + 588 tests (après fusion du main) |
| Revue adverse | ✅ ezk-reviewer GO |
| Before / after (UI) | ✅ [avant](../../docs/pr-evidence/20261129144920465/glossaire-before.jpg) → [après, avec une recherche](../../docs/pr-evidence/20261129144920465/glossaire-after.jpg) |
