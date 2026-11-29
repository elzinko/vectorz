---
id: "20261129163317180"
title: "La page DoR montre le socle de la méthode et les ajouts du projet"
type: feature
priority: P3
product: cop1
milestone: board
version:
labels: [theme:mission-control, configuration]
status: idea
blocked:
depends: ["20261128093846669"]
pr:
evidence: before-after
created: 2026-11-29
---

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

1. Vérifier ce que `ezk dor show` publie en JSON. S'il ne publie pas en JSON, la story le lui fait publier,
   avec son contrat, comme les autres commandes lues par mission control.
2. Le serveur local relaie cette lecture, gardée quelques minutes.
3. La page DoR montre le tableau du socle, les critères ajoutés par le projet, et la ligne d'en-tête « N
   critères du socle · M ajoutés par ‹projet› », comptée sur ces deux listes.
4. Pas de bouton « Modifier » : aucune commande n'écrit `.vectorz/dor.yml`. L'écran nomme le fichier.

## Critères d'acceptation

- [ ] La page DoR montre le socle publié par la méthode.
- [ ] Les critères ajoutés par le projet s'affichent ; sans ajout, la page le dit.
- [ ] La ligne d'en-tête compte les mêmes listes que celles affichées.
- [ ] Méthode plus ancienne ou commande en échec : « non publié » avec la raison.
- [ ] Capture avant / après jointe.

## Comment vérifier

- vue DoR : http://localhost:5274 → Configuration → DoR
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final.
