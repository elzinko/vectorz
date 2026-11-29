> 🗎 Rendu de la fiche [features/20261129163317180_dor-son-socle-et-ses-ajouts.md](../done/20261129163317180_dor-son-socle-et-ses-ajouts.md)

# 20261129163317180 — La page DoR montre le socle de la méthode et les ajouts du projet

**En clair.** La page DoR dit ce qu'une fiche doit avoir pour être « prête ». Sur la maquette, elle montre les
quatre critères du socle. Dans l'app, ce tableau dit « non publié ». La méthode sait pourtant le dire. On
branche la page dessus.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un bouton n'existe que si une commande de la
méthode aboutit. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

La commande `ezk dor show` rend le socle de la « Definition of Ready » et les critères qu'un projet ajoute
dans `.vectorz/dor.yml`. Le serveur local ne la relaie pas. La page DoR garde donc « non publié » sur « Le
socle de la méthode », « Critères ajoutés » et « Seuil de lot ». Il lui manque aussi la ligne d'en-tête qui
compte les critères.

## Proposition

1. **Volet méthode.** Constat du 29 novembre : `ezk dor show` n'a PAS de sortie `--json` et ne liste pas le socle
   (il dit seulement « socle 3+1 »). La story lui fait publier, avec son contrat rangé sous `contracts/` : les
   critères du socle (texte), les critères ajoutés par `.vectorz/dor.yml`, et le seuil de lot (aujourd'hui dans
   `dor health`, « non déclaré » sans manifeste).
2. Le serveur local relaie cette lecture, gardée quelques minutes.
3. La page DoR montre le tableau du socle, les critères ajoutés par le projet, et la ligne d'en-tête « N
   critères du socle · M ajoutés par ‹projet› », comptée sur ces deux listes.
4. Pas de bouton « Modifier » : aucune commande n'écrit `.vectorz/dor.yml`. L'écran nomme le fichier.

## Critères d'acceptation

- [x] `ezk dor show --json` publie le socle, les ajouts et le seuil de lot ; schéma et exemple rangés et rejoués
  (`pnpm --dir products/mega-city board:contract` code 0).
- [x] La page DoR montre le socle publié par la méthode.
- [x] Les critères ajoutés par le projet s'affichent ; sans ajout, la page le dit.
- [x] La ligne d'en-tête compte les mêmes listes que celles affichées.
- [x] Méthode plus ancienne ou commande en échec : « non publié » avec la raison.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue DoR : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Configuration → DoR
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : [avant](../../docs/pr-evidence/20261129163317180/dor-avant.png) · [après](../../docs/pr-evidence/20261129163317180/dor-apres.png) · [après, avec un ajout](../../docs/pr-evidence/20261129163317180/dor-apres-avec-ajouts.png)

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO après correction. Deux volets (méthode, puis serveur local et écran) dans une story, comme `config-show` v2 ; si le volet méthode déborde, le livrer seul d'abord. Prise en charge ici de la ligne d'en-tête des critères, retirée de la fiche des liens manquants.

- 2026-11-29 — Fiche née du contrôle final.
2026-11-29 — Livrée. Le socle n'existait qu'en prose dans la compétence de grooming : il est posé une fois, dans `core/dor-show.ts`, et la sortie texte comme le JSON le lisent. Aucun bouton « Modifier » : aucune commande n'écrit `.vectorz/dor.yml`, la page nomme le fichier. QUESTION POUR LE PO, relevée par la revue : la page montre quatre critères de socle, comme la maquette et l'ADR-0016, mais le texte de grooming en cite un cinquième, la preuve d'écran ; il faut choisir lequel dit vrai, puis poser un test qui garde les deux alignés. Dettes notées : « Vérifié par : script » pour les critères d'acceptation dit un peu plus que ce que `dor check` fait (il compte, il ne refuse pas) ; la ligne DoR de la page Configuration dit encore en dur « sans champ ajouté par le projet » ; « Qui la remplit » et « Étape du process » restent « non publié ». La capture « avec un ajout » rejoue la réponse du vrai serveur, modifiée pour porter un ajout et un seuil.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran 922 tests · serveur local 678 tests · gate complète de la méthode : 2758 tests, 52 suites de scripts, code 0 |
| Revue adverse | ✅ ezk-reviewer GO (contrat, relais et écran attaqués ; aucun bloquant) |
| Before / after (UI) | [avant](../../docs/pr-evidence/20261129163317180/dor-avant.png) · [après](../../docs/pr-evidence/20261129163317180/dor-apres.png) · [après, avec un ajout](../../docs/pr-evidence/20261129163317180/dor-apres-avec-ajouts.png) |
