> 🗎 Rendu de la fiche [features/20261129134050138_page-fiche-livree-montre-son-corps.md](../done/20261129134050138_page-fiche-livree-montre-son-corps.md)

# 20261129134050138 — La page d'une fiche livrée montre son corps et ouvre son fichier

**En clair.** La page d'une fiche en cours montre tout : « En clair », contexte, critères, fichier. La page
d'une fiche déjà livrée dit « non publié » sur ces cartes, et « Ouvrir le fichier » reste inactif. La
méthode sait pourtant rendre une fiche livrée, une par une. On va la chercher à l'ouverture de la page.

**Si tu arrives frais.** Une fiche décrit un travail. Livrée, elle est rangée dans `features/done/`.
Mission control n'invente rien (ADR-086) : il lit ce que la méthode publie. La liste publiée par
`ezk backlog show --json` ne porte que les fiches en cours. La maquette est la référence d'écran du PO :
page « Une fiche ».

## Contexte / Problème

`ezk backlog show --json` rend les fiches hors `done/`. La commande `ezk backlog show <id> --json` rend
une fiche, livrée ou non, avec son « En clair », ses critères et son fichier. Le serveur local n'appelle
que la première. Sur 150 fiches livrées, la page ne montre donc que l'en-tête.

## Proposition

1. **Relais à la demande** : une route de lecture du serveur local rend UNE fiche par
   `ezk backlog show <id> --json`. L'identifiant est validé avant d'être passé à la commande.
2. **Page d'une fiche** : quand la liste ne porte pas le corps, la page le demande à cette route. Elle
   affiche les mêmes cartes que pour une fiche en cours. « Ouvrir le fichier » devient actif.
3. Pendant la lecture, les cartes disent « lecture… ». En cas d'échec, elles disent « non publié » et
   pourquoi.

## Critères d'acceptation

- [x] La page d'une fiche livrée montre les mêmes cartes qu'une fiche en cours : « En clair », contexte,
  critères avec leurs cases, « Comment vérifier ».
- [x] « Ouvrir le fichier » ouvre le fichier de la fiche livrée dans le lecteur gardé.
- [x] Un identifiant mal formé rend un refus clair, sans lancer de commande.
- [x] Une fiche en cours ne déclenche aucun appel de plus.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Fiche : http://localhost:5274 → Fiches → filtre « livrée » → une fiche
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuve d'écran : `docs/pr-evidence/20261129134050138/fiche-livree-before.jpg` → `fiche-livree-after.jpg`

## Notes / décisions

- 2026-11-29 — Fiche née de la revue de « La fiche s'ouvre en page » : le relecteur a relevé que les cartes
  d'une fiche livrée restent vides.
- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. Même validation de l'identifiant que pour les objets de la loi, une seule fonction. « Une fiche en cours ne déclenche aucun appel de plus » se prouve par un test.
- 2026-11-29 — Livrée. La page ne demande le corps que pour une fiche livrée dont la liste ne le porte pas ; un test prouve qu'une fiche en cours ne lance aucun appel. Restent « non publié » : « Proposition » et « Notes / décisions » (la méthode ne publie pas ces sections). Le corps vient d'un cache de 5 minutes. Sur une machine chargée, la commande a mis jusqu'à 27 secondes ; au-delà de 30, la carte dit « non publié » et pourquoi.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 727 tests ; serveur local : build 0 + 557 tests (rejouée sur le main à jour) |
| Revue adverse | ✅ ezk-reviewer GO |
| Before / after (UI) | ✅ [avant](../../docs/pr-evidence/20261129134050138/fiche-livree-before.jpg) → [après](../../docs/pr-evidence/20261129134050138/fiche-livree-after.jpg) |
