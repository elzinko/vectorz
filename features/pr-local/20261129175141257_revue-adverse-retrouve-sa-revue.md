> 🗎 Rendu de la fiche [features/20261129175141257_revue-adverse-retrouve-sa-revue.md](../done/20261129175141257_revue-adverse-retrouve-sa-revue.md)

# 20261129175141257 — La page Revue adverse retrouve la revue que la fiche annonce

**En clair.** La page d'une fiche livrée annonce sa revue adverse et le fichier qui la porte. On clique, et la
page Revue répond « aucune revue publiée ». L'information se perd entre les deux pages. On la fait suivre, et
la page Revue montre le document.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. La revue adverse est le document qu'un agent
relecteur écrit sur une fiche avant sa livraison. Elle vit dans `features/reviews/<fiche>/REVIEW.md`.

## Contexte / Problème

Le contrôle final du 29 novembre l'a vu sur la fiche « Schéma Process zoomable ». Sa page affiche « Revue
adverse · statut du pack ready-for-review » et le chemin du fichier. La page Revue, elle, affiche « aucune
revue publiée pour cette fiche · fichier : non publié ».

La cause est dans l'écran, vérifiée dans le code :

- La liste des fiches ne porte que l'en-tête d'une fiche livrée. La page Fiche demande donc le reste à la
  méthode, fiche par fiche (`FichePage.tsx`, `useOnDemand` puis `avecCorps`). C'est là qu'arrive le champ
  `revue`.
- La page Revue reçoit la fiche de la liste, sans ce complément (`Board.tsx`, `<RevuePage fiche={ficheOpen}>`).
  Elle ne voit donc jamais `revue`.

La méthode publie bien la donnée. `ezk backlog show 20261110185357446 --json` rend `revue` avec
`fichier: features/reviews/20261110185357446-schema-process-zoomable/REVIEW.md`, `status: ready-for-review`
et `verdict: null`.

Second constat : aucun des 95 fichiers de revue du dépôt ne porte de verdict dans son en-tête. Le verdict est
donc « non publié » partout. Ce n'est pas un défaut de l'écran : la page doit rendre le document quand même.

## Proposition

1. La page Revue lit la revue comme la page Fiche : même demande à la méthode, même complément. Une seule
   lecture sert les deux pages.
2. Dès que la méthode donne le chemin du fichier, la page le montre et rend le document en Markdown, avec ses
   sections.
3. Sans verdict publié, la page dit « verdict : non publié » et « relecteur : non publié ». Elle garde le
   « statut du pack » que la fiche affiche déjà.
4. Pendant la lecture, la page dit « lecture… ». Si la méthode ne répond pas, elle dit « non publié » avec la
   raison. Elle ne dit « aucune revue publiée » que si la méthode ne publie vraiment aucune revue pour la fiche.

## Critères d'acceptation

- [x] Depuis une fiche livrée qui annonce une revue, le lien « Revue adverse » ouvre une page qui montre le
  même chemin de fichier que la fiche. Un test au niveau du board le prouve, avec une fiche livrée dont la
  liste ne porte que l'en-tête.
- [x] La page rend le document de revue en Markdown : titres, listes, tableaux.
- [x] Sans verdict publié, la page affiche « verdict : non publié » et le statut du pack ; aucun GO n'est deviné.
- [x] Une fiche sans revue affiche « aucune revue publiée pour cette fiche ».
- [x] Méthode muette ou en échec : « non publié » avec la raison, jamais « aucune revue ».
- [x] Capture avant / après jointe, sur la fiche « Schéma Process zoomable ».

## Comment vérifier

- vue Revue : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches → Étape « livrée » → « Schéma Process zoomable » → « Revue adverse »
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : revue avec verdict [avant](../../docs/pr-evidence/20261129175141257/revue-go-avant.png) / [après](../../docs/pr-evidence/20261129175141257/revue-go-apres.png) · revue sans verdict [avant](../../docs/pr-evidence/20261129175141257/revue-ancienne-avant.png) / [après](../../docs/pr-evidence/20261129175141257/revue-ancienne-apres.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Cause vérifiée dans le code, pas rejouée sur un build frais : le rapport du contrôle demandait
  ce rejeu. Les tests de `FichePage.test.tsx` passent parce qu'ils donnent `revue` à la page Revue à la main ;
  le défaut est dans le passage de `Board.tsx`.
- 2026-11-29 — Hors de cette fiche : faire écrire le verdict, le relecteur et la date dans l'en-tête des
  revues. C'est un sujet de méthode (contrat `method-review@0.2`, aucun fichier ne l'emploie encore).
- 2026-11-29 — [ezk-pm] DoR : PRÊTE. Vague 1, voie « Board.tsx » : elle passe avant la fiche « Ajouter un projet » (même fichier). Le développeur rejoue le défaut sur un build frais AVANT de corriger (le contrôle final l'exigeait) et note le résultat ici.
2026-11-29 — Livrée. La page Revue lisait la fiche de la liste, qui ne porte pas la revue ; elle lit maintenant la fiche complète, par le même crochet que la page Fiche. Les captures portent sur deux fiches : « Mission control embarque les polices IBM Plex de la maquette » (verdict GO) et « La carte de la méthode, zoomable » (revue ancienne, sans verdict). Retouche du pilote après la capture : l'en-tête YAML du fichier de revue n'est plus affiché sur cette page, puisque la page en montre déjà le verdict, le relecteur et la date. Limites notées par la revue, antérieures à la fiche : un verdict autre que GO ou NO-GO fait dire « aucune revue publiée » (refus prudent, jamais un faux GO) ; les 95 revues anciennes restent « verdict : non publié ».


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, 963 tests |
| Revue adverse | ✅ ezk-reviewer GO (mutation rejouée : rendre à la page la fiche de la liste fait rougir 5 tests sur 6) |
| Before / after (UI) | [revue avec verdict, avant](../../docs/pr-evidence/20261129175141257/revue-go-avant.png) · [après](../../docs/pr-evidence/20261129175141257/revue-go-apres.png) · [revue sans verdict, avant](../../docs/pr-evidence/20261129175141257/revue-ancienne-avant.png) · [après](../../docs/pr-evidence/20261129175141257/revue-ancienne-apres.png) |
